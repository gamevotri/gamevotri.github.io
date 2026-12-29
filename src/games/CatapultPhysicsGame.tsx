import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, Grid, RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
import {playBubblePop, playWoodblock} from '../lib/asmrAudio';
import {
  HitstopController,
  ParticlePool,
  roundRectPath,
  setupHiDpiCanvas,
  ShakeController,
} from '../lib/gameFx';
import type {MiniGameProps} from '../types';
import {
  CATAPULT_CH,
  CATAPULT_CW,
  CATAPULT_GROUND_Y,
  getCatapultLevelSpec,
  TOTAL_CATAPULT_LEVELS,
  type Block,
} from './catapultLevels';

const CW = CATAPULT_CW;
const CH = CATAPULT_CH;
const GROUND_Y = CATAPULT_GROUND_Y;
const SLING_X = 96;
const SLING_Y = 206;
const BALL_R = 13;
const MAX_PULL = 78;
const POWER = 0.175;
const GRAVITY = 0.34;
const PROGRESS_STORAGE_KEY = 'ban_phao_thun_levels_v1';

interface SavedProgress {
  currentLevel: number;
  stars: Record<number, number>;
}

function loadSavedProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {currentLevel: 0, stars: {}};
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const currentLevel =
      typeof parsed.currentLevel === 'number' &&
      parsed.currentLevel >= 0 &&
      parsed.currentLevel < TOTAL_CATAPULT_LEVELS
        ? Math.floor(parsed.currentLevel)
        : 0;
    const stars = parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {};
    return {currentLevel, stars};
  } catch {
    return {currentLevel: 0, stars: {}};
  }
}

function persistSavedProgress(next: SavedProgress): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function computeStarsForLevel(remainingAmmo: number, startingAmmo: number): number {
  if (remainingAmmo >= Math.max(2, Math.floor(startingAmmo * 0.45))) return 3;
  if (remainingAmmo >= 1) return 2;
  return 1;
}

export function CatapultPhysicsGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const initialProgress = useMemo(() => loadSavedProgress(), []);
  const initialSpec = useMemo(
    () => getCatapultLevelSpec(initialProgress.currentLevel),
    [initialProgress.currentLevel],
  );

  const [score, setScore] = useState(0);
  const [ammo, setAmmo] = useState(initialSpec.ammo);
  const [level, setLevel] = useState(initialSpec.level);
  const [targetsLeft, setTargetsLeft] = useState(
    () => initialSpec.blocks.filter((b) => b.kind === 'target').length,
  );
  const [phase, setPhase] = useState<'aiming' | 'flying' | 'cleared' | 'gameover'>('aiming');
  const [starsByLevel, setStarsByLevel] = useState<Record<number, number>>(initialProgress.stars);
  const [showLevelPicker, setShowLevelPicker] = useState(false);

  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const startedRef = useRef(false);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const fxRef = useRef({
    particles: new ParticlePool(180),
    shake: new ShakeController(7.5, 3.6),
    hitstop: new HitstopController(),
  });

  const stateRef = useRef({
    level: initialProgress.currentLevel,
    spec: initialSpec,
    score: 0,
    ammo: initialSpec.ammo,
    startingAmmo: initialSpec.ammo,
    phase: 'aiming' as 'aiming' | 'flying' | 'cleared' | 'gameover',
    flightTime: 0,
    settledFrames: 0,
    elapsed: 0,
    ball: {x: SLING_X, y: SLING_Y, vx: 0, vy: 0, active: false},
    drag: {x: SLING_X, y: SLING_Y, dragging: false},
    blocks: initialSpec.blocks.map((b) => ({...b})),
    curTrail: [] as Array<{x: number; y: number}>,
    lastTrail: [] as Array<{x: number; y: number}>,
  });

  const levelSpec = useMemo(() => getCatapultLevelSpec(level - 1), [level]);
  const completedCount = useMemo(
    () => Object.keys(starsByLevel).filter((k) => Number(starsByLevel[Number(k)]) > 0).length,
    [starsByLevel],
  );
  const totalStars = useMemo(
    () => Object.values(starsByLevel).reduce((sum, v) => sum + (Number(v) || 0), 0),
    [starsByLevel],
  );

  const loadLevel = useCallback((lvlIdx: number, resetScore: boolean) => {
    const safeIdx = ((lvlIdx % TOTAL_CATAPULT_LEVELS) + TOTAL_CATAPULT_LEVELS) % TOTAL_CATAPULT_LEVELS;
    const spec = getCatapultLevelSpec(safeIdx);
    const s = stateRef.current;
    fxRef.current.particles.clear();
    fxRef.current.shake.reset();
    fxRef.current.hitstop.reset();
    s.level = safeIdx;
    s.spec = spec;
    if (resetScore) s.score = 0;
    s.ammo = spec.ammo;
    s.startingAmmo = spec.ammo;
    s.phase = 'aiming';
    s.flightTime = 0;
    s.settledFrames = 0;
    s.ball = {x: SLING_X, y: SLING_Y, vx: 0, vy: 0, active: false};
    s.drag = {x: SLING_X, y: SLING_Y, dragging: false};
    s.blocks = spec.blocks.map((b) => ({...b}));
    s.curTrail = [];
    s.lastTrail = [];
    setLevel(spec.level);
    setAmmo(spec.ammo);
    setTargetsLeft(spec.blocks.filter((b) => b.kind === 'target').length);
    setPhase('aiming');
    if (resetScore) setScore(0);

    setStarsByLevel((prev) => {
      persistSavedProgress({currentLevel: safeIdx, stars: prev});
      return prev;
    });
  }, []);

  const recordLevelCleared = useCallback((lvlOneBased: number, earnedStars: number) => {
    setStarsByLevel((prev) => {
      const nextStars = {
        ...prev,
        [lvlOneBased]: Math.max(prev[lvlOneBased] ?? 0, earnedStars),
      };
      persistSavedProgress({
        currentLevel: Math.min(TOTAL_CATAPULT_LEVELS - 1, lvlOneBased - 1),
        stars: nextStars,
      });
      return nextStars;
    });
  }, []);

  const recordLevelClearedRef = useRef(recordLevelCleared);
  recordLevelClearedRef.current = recordLevelCleared;

  const finishShotRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, CW, CH);
    if (!ctx) return;

    const addPoints = (pts: number, x?: number, y?: number, color = '#1a1917') => {
      const s = stateRef.current;
      s.score += pts;
      setScore(s.score);
      onScoreRef.current(s.score, 'higher');
      if (x !== undefined && y !== undefined) {
        fxRef.current.particles.spawnText(x, y - 10, `+${pts}`, color, 14, 0.72);
      }
    };

    const detonateTnt = (tntBlock: Block, depth = 0) => {
      if (!tntBlock.active) return;
      tntBlock.active = false;
      const fx = fxRef.current;
      const s = stateRef.current;
      const cx = tntBlock.x + tntBlock.w / 2;
      const cy = tntBlock.y + tntBlock.h / 2;

      fx.hitstop.trigger(0.055);
      fx.shake.add(Math.min(1.0, 0.65 + depth * 0.15));
      fx.particles.spawnRing(cx, cy, '#f97316', 92, 0.42);
      fx.particles.burst(cx, cy, ['#ef4444', '#f97316', '#fde047', '#1a1917'], {
        count: 22,
        speed: 230,
        size: 5.5,
        life: 0.56,
        gravity: 260,
        kind: 'star',
      });
      addPoints(150, cx, cy, '#dc2626');
      playSound('shatter', mutedRef.current, 0.72);

      const blastRadius = 92;
      for (const other of s.blocks) {
        if (!other.active || other === tntBlock || other.isStatic) continue;
        const ox = other.x + other.w / 2;
        const oy = other.y + other.h / 2;
        const dx = ox - cx;
        const dy = oy - cy;
        const d = Math.hypot(dx, dy);
        if (d <= blastRadius) {
          const force = Math.max(0.25, 1 - d / blastRadius);
          const nx = d > 0.01 ? dx / d : 0;
          const ny = d > 0.01 ? dy / d : -1;
          other.vx += nx * 9.5 * force;
          other.vy += ny * 7.5 * force - 3.5 * force;

          if (other.kind === 'tnt') {
            detonateTnt(other, depth + 1);
          } else {
            other.hp -= other.kind === 'stone' && d > 58 ? 2 : 3;
            if (other.hp <= 0) {
              other.active = false;
              fx.particles.spawnRing(ox, oy, other.color, 34, 0.3);
              fx.particles.burst(
                ox,
                oy,
                other.kind === 'target'
                  ? ['#2d6a54', '#67b799', '#fff4b8']
                  : [other.color, '#faf8f3', '#5c4632'],
                {count: 9, speed: 150, size: 4, life: 0.42, gravity: 280},
              );
              addPoints(other.kind === 'target' ? 220 : 80, ox, oy, other.kind === 'target' ? '#2d6a54' : '#b45309');
              if (other.kind === 'target') {
                playBubblePop(mutedRef.current, true);
              }
            }
          }
        }
      }
      setTargetsLeft(s.blocks.filter((b) => b.active && b.kind === 'target').length);
    };

    const finishShot = () => {
      const s = stateRef.current;
      s.ball.active = false;
      s.flightTime = 0;
      s.settledFrames = 0;
      if (s.curTrail.length > 2) s.lastTrail = [...s.curTrail];
      s.curTrail = [];

      const remainingTargets = s.blocks.filter((b) => b.active && b.kind === 'target').length;
      setTargetsLeft(remainingTargets);
      if (remainingTargets === 0) {
        const bonus = s.ammo * 100;
        if (bonus > 0) addPoints(bonus);
        const stars = computeStarsForLevel(s.ammo, s.startingAmmo);
        recordLevelClearedRef.current(s.spec.level, stars);
        s.phase = 'cleared';
        setPhase('cleared');
        playSound('levelup', mutedRef.current);
        return;
      }

      if (s.ammo <= 0) {
        s.phase = 'gameover';
        setPhase('gameover');
        playSound('error', mutedRef.current);
      } else {
        s.ball = {x: SLING_X, y: SLING_Y, vx: 0, vy: 0, active: false};
        s.phase = 'aiming';
        setPhase('aiming');
      }
    };

    finishShotRef.current = finishShot;

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - last) / 1000));
      last = now;
      const s = stateRef.current;
      const fx = fxRef.current;
      s.elapsed += dt;

      fx.shake.update(dt, s.elapsed);
      fx.particles.update(dt);
      const simActive = fx.hitstop.tick(dt);

      if (simActive && s.ball.active) {
        s.flightTime += 1;
        if (s.flightTime % 3 === 0) {
          s.curTrail.push({x: s.ball.x, y: s.ball.y});
          if (s.curTrail.length > 42) s.curTrail.shift();
        }
        const sub = 3;
        for (let step = 0; step < sub; step++) {
          s.ball.x += s.ball.vx / sub;
          s.ball.y += s.ball.vy / sub;
          s.ball.vy += GRAVITY / sub;

          if (s.ball.y >= GROUND_Y - BALL_R) {
            s.ball.y = GROUND_Y - BALL_R;
            if (Math.abs(s.ball.vy) > 2.4) {
              fx.shake.add(Math.min(0.28, Math.abs(s.ball.vy) * 0.03));
              fx.particles.burst(s.ball.x, GROUND_Y, [s.spec.biome.soilTop, s.spec.biome.grassColor], {
                count: 5,
                speed: 85,
                size: 3,
                life: 0.3,
                gravity: 300,
              });
            }
            s.ball.vx *= 0.8;
            s.ball.vy = -s.ball.vy * 0.35;
            if (Math.abs(s.ball.vy) < 0.7) s.ball.vy = 0;
          }

          for (const b of s.blocks) {
            if (!b.active) continue;
            const nearX = Math.max(b.x, Math.min(s.ball.x, b.x + b.w));
            const nearY = Math.max(b.y, Math.min(s.ball.y, b.y + b.h));
            const dx = s.ball.x - nearX;
            const dy = s.ball.y - nearY;
            const distSq = dx * dx + dy * dy;
            if (distSq <= BALL_R * BALL_R) {
              const dist = Math.sqrt(distSq) || 0.001;
              const nx = dx / dist;
              const ny = dy / dist;
              const impact = Math.hypot(s.ball.vx, s.ball.vy);
              s.ball.x += nx * (BALL_R - dist + 0.5);
              s.ball.y += ny * (BALL_R - dist + 0.5);

              if (b.kind === 'tnt') {
                detonateTnt(b);
                s.ball.vx *= 0.7;
                s.ball.vy *= 0.7;
                continue;
              }

              if (b.isStatic || b.kind === 'steel') {
                const dot = s.ball.vx * nx + s.ball.vy * ny;
                if (dot < 0) {
                  s.ball.vx -= 1.65 * dot * nx;
                  s.ball.vy -= 1.65 * dot * ny;
                }
                s.ball.vx *= 0.86;
                s.ball.vy *= 0.86;
                if (impact > 2.2) {
                  fx.shake.add(Math.min(0.25, impact * 0.02));
                  fx.particles.burst(nearX, nearY, ['#94a3b8', '#f8fafc'], {
                    count: 5,
                    speed: 110,
                    size: 2.8,
                    life: 0.25,
                    gravity: 240,
                  });
                  playWoodblock(mutedRef.current, 1.55);
                }
                continue;
              }

              b.vx += (s.ball.vx * 0.48) / Math.max(1, b.maxHp * 0.8);
              b.vy += s.ball.vy * 0.25 - 1.2;
              const dmg =
                b.kind === 'glass'
                  ? b.hp
                  : b.kind === 'target'
                    ? impact > 7.2
                      ? 2
                      : 1
                    : impact > 7.0
                      ? 2
                      : 1;
              b.hp -= dmg;

              fx.shake.add(Math.min(0.45, impact * 0.036));
              if (b.kind === 'glass' && b.hp <= 0) {
                s.ball.vx *= 0.9;
                s.ball.vy *= 0.9;
              } else if (b.kind === 'target' || b.hp <= 0) {
                s.ball.vx *= 0.78;
                s.ball.vy *= 0.78;
              } else {
                const dot = s.ball.vx * nx + s.ball.vy * ny;
                if (dot < 0) {
                  s.ball.vx -= 1.45 * dot * nx;
                  s.ball.vy -= 1.45 * dot * ny;
                }
              }

              if (b.hp <= 0) {
                b.active = false;
                const cx = b.x + b.w / 2;
                const cy = b.y + b.h / 2;
                fx.hitstop.trigger(b.kind === 'target' ? 0.045 : 0.025);
                fx.particles.spawnRing(cx, cy, b.kind === 'target' ? '#f5e8c7' : b.color, 36, 0.34);
                fx.particles.burst(
                  cx,
                  cy,
                  b.kind === 'target'
                    ? ['#2d6a54', '#67b799', '#fff4b8']
                    : b.kind === 'glass'
                      ? ['#7dd3fc', '#e0f2fe', '#ffffff']
                      : [b.color, '#faf8f3', '#5c4632'],
                  {
                    count: 10,
                    speed: 155,
                    size: 4.5,
                    life: 0.46,
                    gravity: 290,
                    kind: b.kind === 'target' ? 'star' : 'rect',
                  },
                );
                addPoints(
                  b.kind === 'target' ? 200 : b.kind === 'glass' ? 60 : 80,
                  cx,
                  cy,
                  b.kind === 'target' ? '#2d6a54' : b.kind === 'glass' ? '#0284c7' : '#b45309',
                );
                if (b.kind === 'target') {
                  setTargetsLeft(s.blocks.filter((blk) => blk.active && blk.kind === 'target').length);
                }
                playBubblePop(mutedRef.current, b.kind === 'target');
              } else {
                playWoodblock(mutedRef.current, b.kind === 'stone' ? 0.85 : 1.18);
              }
            }
          }
        }

        const outOfBounds = s.ball.x > CW + 50 || s.ball.x < -50 || s.ball.y > CH + 60;
        const slowBall =
          Math.abs(s.ball.vx) < 0.32 &&
          Math.abs(s.ball.vy) < 0.32 &&
          s.ball.y >= GROUND_Y - BALL_R - 3;
        if (slowBall) {
          s.settledFrames += 1;
        } else {
          s.settledFrames = 0;
        }
        if (outOfBounds || s.settledFrames >= 10 || s.flightTime > 240) {
          finishShot();
        }
      }

      if (simActive) {
        for (const b of s.blocks) {
          if (!b.active || b.isStatic) continue;
          b.vy += 0.3;
          b.x += b.vx;
          b.y += b.vy;
          b.vx *= 0.86;
          if (b.x < -40 || b.x > CW + 40) {
            b.active = false;
            if (b.kind === 'target') {
              addPoints(200);
              setTargetsLeft(s.blocks.filter((blk) => blk.active && blk.kind === 'target').length);
            }
            continue;
          }
          if (b.y + b.h > GROUND_Y) {
            b.y = GROUND_Y - b.h;
            if (Math.abs(b.vy) > 4.0 && (b.kind === 'target' || b.kind === 'glass')) {
              b.hp = 0;
              b.active = false;
              const cx = b.x + b.w / 2;
              const cy = b.y + b.h / 2;
              fx.particles.burst(
                cx,
                cy,
                b.kind === 'target' ? ['#2d6a54', '#fff4b8'] : ['#7dd3fc', '#ffffff'],
                {count: 10, speed: 150, size: 4, life: 0.42, kind: b.kind === 'target' ? 'star' : 'rect'},
              );
              addPoints(b.kind === 'target' ? 200 : 60, cx, cy, b.kind === 'target' ? '#2d6a54' : '#0284c7');
              if (b.kind === 'target') {
                setTargetsLeft(s.blocks.filter((blk) => blk.active && blk.kind === 'target').length);
                playBubblePop(mutedRef.current, true);
              }
            } else if (Math.abs(b.vy) > 5.0 && b.kind === 'tnt') {
              detonateTnt(b);
            }
            b.vy = 0;
          }
          for (const other of s.blocks) {
            if (other === b || !other.active) continue;
            const overlapX = b.x + b.w > other.x + 2 && b.x < other.x + other.w - 2;
            if (overlapX && b.vy >= 0 && b.y + b.h >= other.y && b.y + b.h <= other.y + 14) {
              // Heavy falling block crushes fragile targets or glass underneath
              if (b.vy > 3.2 && (other.kind === 'target' || other.kind === 'glass')) {
                other.hp -= 1;
                if (other.hp <= 0) {
                  other.active = false;
                  const ocx = other.x + other.w / 2;
                  const ocy = other.y + other.h / 2;
                  fx.particles.burst(ocx, ocy, ['#2d6a54', '#fff4b8'], {
                    count: 9,
                    speed: 140,
                    size: 4,
                    life: 0.38,
                    kind: 'star',
                  });
                  addPoints(other.kind === 'target' ? 200 : 60, ocx, ocy, '#2d6a54');
                  if (other.kind === 'target') {
                    setTargetsLeft(s.blocks.filter((blk) => blk.active && blk.kind === 'target').length);
                    playBubblePop(mutedRef.current, true);
                  }
                  continue;
                }
              }
              b.y = other.y - b.h;
              b.vy = 0;
            }
          }
        }
      }

      if (s.phase === 'aiming' && !s.blocks.some((b) => b.active && b.kind === 'target')) {
        const bonus = s.ammo * 100;
        if (bonus > 0) addPoints(bonus);
        const stars = computeStarsForLevel(s.ammo, s.startingAmmo);
        recordLevelClearedRef.current(s.spec.level, stars);
        setTargetsLeft(0);
        s.phase = 'cleared';
        setPhase('cleared');
        playSound('levelup', mutedRef.current);
      }

      // Sky & parallax hills using level biome
      const biome = s.spec.biome;
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, biome.skyTop);
      sky.addColorStop(1, biome.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CW, GROUND_Y);

      // Sun & drifting clouds
      ctx.fillStyle = 'rgba(255, 246, 204, 0.85)';
      ctx.beginPath();
      ctx.arc(438, 52, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      for (let i = 0; i < 3; i++) {
        const cx = ((i * 195 + s.elapsed * (8 + i * 2)) % (CW + 110)) - 55;
        const cy = 48 + i * 26;
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 6, 14, 0, Math.PI * 2);
        ctx.arc(cx + 34, cy + 1, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = biome.hillColor;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.quadraticCurveTo(130, 178, 280, GROUND_Y);
      ctx.quadraticCurveTo(410, 168, CW, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(fx.shake.offsetX, fx.shake.offsetY);

      // Ground grass & soil strata
      ctx.fillStyle = biome.grassColor;
      ctx.fillRect(0, GROUND_Y, CW, 11);
      ctx.fillStyle = biome.soilTop;
      ctx.fillRect(0, GROUND_Y + 11, CW, CH - GROUND_Y);
      ctx.fillStyle = biome.soilBottom;
      ctx.fillRect(0, GROUND_Y + 26, CW, CH - GROUND_Y);

      // Previous shot ghost trail
      for (let i = 0; i < s.lastTrail.length; i++) {
        const pt = s.lastTrail[i];
        ctx.fillStyle = 'rgba(26,25,23,0.16)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Current shot trail
      for (let i = 0; i < s.curTrail.length; i++) {
        const pt = s.curTrail[i];
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Spare ammo queue resting next to slingshot
      const spareCount = s.phase === 'flying' ? s.ammo : Math.max(0, s.ammo - 1);
      for (let i = 0; i < Math.min(6, spareCount); i++) {
        const ax = SLING_X - 24 - i * 16;
        const ay = GROUND_Y - 7;
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.arc(ax, ay, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Slingshot back fork
      ctx.strokeStyle = '#3d2c1d';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(SLING_X, GROUND_Y);
      ctx.lineTo(SLING_X, SLING_Y + 8);
      ctx.lineTo(SLING_X - 13, SLING_Y - 14);
      ctx.stroke();

      // Aim trajectory preview
      if (s.drag.dragging && s.phase === 'aiming') {
        const dx = SLING_X - s.drag.x;
        const dy = SLING_Y - s.drag.y;
        let simX = s.drag.x;
        let simY = s.drag.y;
        let simVx = dx * POWER;
        let simVy = dy * POWER;
        for (let step = 0; step < 38; step++) {
          simX += simVx;
          simY += simVy;
          simVy += GRAVITY;
          if (simY >= GROUND_Y - BALL_R || simX > CW) break;
          if (step % 2 === 0) {
            ctx.fillStyle = `rgba(224,70,38,${(0.75 - step / 55).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(simX, simY, 3.2 - step * 0.03, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.strokeStyle = '#2b1b12';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(SLING_X - 13, SLING_Y - 14);
        ctx.lineTo(s.drag.x, s.drag.y);
        ctx.stroke();
      }

      // Blocks & expressive target critters
      for (const b of s.blocks) {
        if (!b.active) continue;
        if (b.kind === 'target') {
          const cx = b.x + b.w / 2;
          const cy = b.y + b.h / 2;
          const bob = Math.sin(s.elapsed * 3.5 + b.x) * 1.1;
          ctx.fillStyle = '#2d6a54';
          ctx.strokeStyle = '#1a1917';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(cx, cy + bob, b.w / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Armored helmet on 2-HP boss critters
          if (b.hp > 1) {
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(cx, cy - 2 + bob, b.w / 2 + 1, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(cx - 4.5, cy - 1 + bob, 3.2, 0, Math.PI * 2);
          ctx.arc(cx + 4.5, cy - 1 + bob, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1a1917';
          ctx.beginPath();
          ctx.arc(cx - 4.5, cy - 1 + bob, 1.5, 0, Math.PI * 2);
          ctx.arc(cx + 4.5, cy - 1 + bob, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8ad4b8';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 5 + bob, 5, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.kind === 'tnt') {
          ctx.fillStyle = '#e11d48';
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(b.x + 2, b.y + 8, b.w - 4, 10);
          ctx.strokeStyle = '#1a1917';
          ctx.lineWidth = 2;
          ctx.strokeRect(b.x, b.y, b.w, b.h);
          ctx.fillStyle = '#1a1917';
          ctx.textAlign = 'center';
          ctx.font = '800 8px "JetBrains Mono", monospace';
          ctx.fillText('TNT', b.x + b.w / 2, b.y + 16);
        } else {
          ctx.fillStyle = b.color;
          ctx.fillRect(b.x, b.y, b.w, b.h);
          if (b.kind === 'wood') {
            ctx.strokeStyle = 'rgba(72,40,18,0.28)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            if (b.h > b.w) {
              ctx.moveTo(b.x + 5, b.y + 4);
              ctx.lineTo(b.x + 5, b.y + b.h - 4);
              ctx.moveTo(b.x + b.w - 6, b.y + 6);
              ctx.lineTo(b.x + b.w - 6, b.y + b.h - 6);
            } else {
              ctx.moveTo(b.x + 4, b.y + 5);
              ctx.lineTo(b.x + b.w - 4, b.y + 5);
              ctx.moveTo(b.x + 8, b.y + b.h - 5);
              ctx.lineTo(b.x + b.w - 8, b.y + b.h - 5);
            }
            ctx.stroke();
          } else if (b.kind === 'glass') {
            ctx.strokeStyle = 'rgba(255,255,255,0.8)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(b.x + 3, b.y + b.h - 4);
            ctx.lineTo(b.x + b.w - 4, b.y + 4);
            ctx.stroke();
          } else if (b.kind === 'steel') {
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 3);
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(b.x + 5, b.y + b.h / 2, 1.5, 0, Math.PI * 2);
            ctx.arc(b.x + b.w - 5, b.y + b.h / 2, 1.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 4);
          }
          ctx.strokeStyle = '#1a1917';
          ctx.lineWidth = 2;
          ctx.strokeRect(b.x, b.y, b.w, b.h);
          if (b.hp < b.maxHp && !b.isStatic) {
            ctx.strokeStyle = 'rgba(26,25,23,0.72)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(b.x + 3, b.y + 3);
            ctx.lineTo(b.x + b.w * 0.55, b.y + b.h * 0.5);
            ctx.lineTo(b.x + b.w - 4, b.y + b.h - 5);
            ctx.stroke();
          }
        }
      }

      // Projectile ball
      if (s.ammo > 0 || s.ball.active) {
        const bx = s.ball.active ? s.ball.x : s.drag.dragging ? s.drag.x : SLING_X;
        const by = s.ball.active ? s.ball.y : s.drag.dragging ? s.drag.y : SLING_Y;
        const bg = ctx.createRadialGradient(bx - 4, by - 4, 2, bx, by, BALL_R);
        bg.addColorStop(0, '#ff8d70');
        bg.addColorStop(0.6, '#e04626');
        bg.addColorStop(1, '#9c2812');
        ctx.fillStyle = bg;
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(bx, by, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Front band & fork
      if (s.drag.dragging && s.phase === 'aiming') {
        ctx.strokeStyle = '#2b1b12';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(SLING_X + 13, SLING_Y - 14);
        ctx.lineTo(s.drag.x, s.drag.y);
        ctx.stroke();
      }
      ctx.strokeStyle = '#4a3522';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(SLING_X, SLING_Y + 8);
      ctx.lineTo(SLING_X + 13, SLING_Y - 14);
      ctx.stroke();

      fx.particles.draw(ctx);
      ctx.restore();

      if (s.phase === 'cleared' || s.phase === 'gameover') {
        const isFinalWin = s.phase === 'cleared' && s.spec.level === TOTAL_CATAPULT_LEVELS;
        ctx.fillStyle = 'rgba(247, 241, 227, 0.78)';
        ctx.fillRect(0, 0, CW, CH);
        roundRectPath(ctx, (CW - 306) / 2, (CH - 134) / 2, 306, 134, 18);
        ctx.fillStyle = '#fffdf8';
        ctx.fill();
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#1a1917';
        ctx.textAlign = 'center';
        ctx.font = '700 21px "Bricolage Grotesque", sans-serif';
        ctx.fillText(
          isFinalWin
            ? `Phá đảo cả ${TOTAL_CATAPULT_LEVELS} màn!`
            : s.phase === 'cleared'
              ? `Qua màn ${s.spec.level}/${TOTAL_CATAPULT_LEVELS}!`
              : 'Hết đạn rồi!',
          CW / 2,
          CH / 2 - 22,
        );
        if (s.phase === 'cleared') {
          const stars = computeStarsForLevel(s.ammo, s.startingAmmo);
          ctx.font = '24px sans-serif';
          ctx.fillStyle = '#d99b26';
          ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), CW / 2, CH / 2 + 12);
        }
        ctx.fillStyle = '#5c5850';
        ctx.font = '13px "Be Vietnam Pro", sans-serif';
        ctx.fillText(
          isFinalWin
            ? 'Tuyệt vời! Bạn có thể chọn lại bất kỳ màn nào'
            : s.phase === 'cleared'
              ? 'Nhấn "Màn tiếp theo" để chinh phục tiếp'
              : 'Nhấn "Thử lại màn này" để bắn lại',
          CW / 2,
          CH / 2 + 40,
        );
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CW,
      y: ((e.clientY - rect.top) / rect.height) * CH,
    };
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-3 py-2" data-game-state={phase}>
      {/* Compact HUD strip */}
      <div className="w-full flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 font-mono text-xs text-ink-muted tabular-nums">
        <span className="truncate">
          Màn <strong className="text-ink font-bold">{level}/{TOTAL_CATAPULT_LEVELS}</strong> · {levelSpec.title}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <span>
            Đạn: <strong className="text-ink">{ammo}</strong>
          </span>
          <span>
            Mục tiêu: <strong className="text-ink">{targetsLeft}</strong>
          </span>
          <span>
            Điểm: <strong className="text-ink font-bold">{score}</strong>
          </span>
          {highScore !== undefined && <span>Kỷ lục: {highScore}</span>}
        </div>
      </div>

      {/* Chapter + progress bar line */}
      <div className="w-full flex items-center justify-between gap-2 px-2 text-[11px] text-ink-muted tabular-nums">
        <span>{levelSpec.chapter}</span>
        <span>
          Đã qua {completedCount}/{TOTAL_CATAPULT_LEVELS} màn · {totalStars}/{TOTAL_CATAPULT_LEVELS * 3} ★
        </span>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          const s = stateRef.current;
          if (s.phase !== 'aiming') return;
          if (!startedRef.current) {
            startedRef.current = true;
            onPlayStartRef.current();
          }
          const p = toCanvas(e);
          if (Math.hypot(p.x - SLING_X, p.y - SLING_Y) < 95) {
            e.currentTarget.setPointerCapture(e.pointerId);
            s.drag = {x: p.x, y: p.y, dragging: true};
          }
        }}
        onPointerMove={(e) => {
          const s = stateRef.current;
          if (!s.drag.dragging) return;
          const p = toCanvas(e);
          const dx = p.x - SLING_X;
          const dy = p.y - SLING_Y;
          const dist = Math.min(MAX_PULL, Math.hypot(dx, dy));
          const ang = Math.atan2(dy, dx);
          s.drag.x = SLING_X + Math.cos(ang) * dist;
          s.drag.y = Math.min(GROUND_Y - BALL_R, SLING_Y + Math.sin(ang) * dist);
        }}
        onPointerUp={() => {
          const s = stateRef.current;
          if (!s.drag.dragging) return;
          const dx = SLING_X - s.drag.x;
          const dy = SLING_Y - s.drag.y;
          s.drag.dragging = false;
          if (Math.hypot(dx, dy) > 10) {
            s.ball = {
              x: s.drag.x,
              y: s.drag.y,
              vx: dx * POWER,
              vy: dy * POWER,
              active: true,
            };
            s.ammo = Math.max(0, s.ammo - 1);
            setAmmo(s.ammo);
            s.phase = 'flying';
            s.flightTime = 0;
            s.settledFrames = 0;
            s.curTrail = [];
            setPhase('flying');
            playSound('whoosh', mutedRef.current, 1.0);
          }
        }}
        onPointerCancel={() => {
          stateRef.current.drag.dragging = false;
        }}
        className="w-full aspect-[52/31.2] rounded-2xl border-2 border-ink touch-none select-none cursor-crosshair shadow-sm bg-[#f7f1e3]"
      />

      {/* Primary controls & level navigation */}
      <div className="w-full flex flex-wrap items-center justify-center gap-2">
        {phase === 'cleared' ? (
          level < TOTAL_CATAPULT_LEVELS ? (
            <button
              type="button"
              data-start="true"
              onClick={() => loadLevel(stateRef.current.level + 1, false)}
              className="min-h-[40px] px-5 py-2 rounded-lg bg-sage hover:opacity-90 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Màn tiếp theo
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={() => loadLevel(0, true)}
              className="min-h-[40px] px-5 py-2 rounded-lg bg-sage hover:opacity-90 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Chơi lại từ màn 1
            </button>
          )
        ) : phase === 'gameover' ? (
          <button
            type="button"
            data-start="true"
            onClick={() => loadLevel(stateRef.current.level, false)}
            className="min-h-[40px] px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            Thử lại màn này
          </button>
        ) : phase === 'flying' ? (
          <button
            type="button"
            onClick={() => finishShotRef.current()}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-ink cursor-pointer whitespace-nowrap"
          >
            Bắn lượt tiếp theo
          </button>
        ) : null}

        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            disabled={level <= 1}
            onClick={() => loadLevel(level - 2, false)}
            aria-label="Màn trước"
            className="min-h-[40px] px-2.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-ink disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowLevelPicker((v) => !v)}
            aria-expanded={showLevelPicker}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              showLevelPicker
                ? 'bg-ink text-paper border-ink'
                : 'bg-surface border-hairline text-ink hover:bg-surface-muted'
            }`}
          >
            <Grid className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Chọn màn (1–{TOTAL_CATAPULT_LEVELS})</span>
          </button>

          <button
            type="button"
            disabled={level >= TOTAL_CATAPULT_LEVELS}
            onClick={() => loadLevel(level, false)}
            aria-label="Màn sau"
            className="min-h-[40px] px-2.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-ink disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => loadLevel(level - 1, false)}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-xs font-semibold text-ink cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Bắn lại màn này</span>
        </button>
      </div>

      {phase === 'aiming' && (
        <p className="text-xs text-ink-muted text-center">
          Kéo ngược dây thun để ngắm bắn hạ mục tiêu xanh · Bắn trúng thùng TNT đỏ để tạo vụ nổ lan
        </p>
      )}

      {/* Collapsible 60-Level Selector Panel */}
      {showLevelPicker && (
        <div
          aria-label="Danh sách 60 màn chơi"
          className="w-full mt-1 p-4 rounded-xl border border-hairline bg-surface space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-hairline text-xs">
            <span className="font-semibold text-ink">
              Tất cả {TOTAL_CATAPULT_LEVELS} màn chơi (6 chương địa hình)
            </span>
            <span className="text-ink-muted tabular-nums">
              Đã hoàn thành: {completedCount}/{TOTAL_CATAPULT_LEVELS}
            </span>
          </div>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
            {Array.from({length: Math.ceil(TOTAL_CATAPULT_LEVELS / 10)}, (_, chIdx) => {
              const startLvl = chIdx * 10;
              const chSpec = getCatapultLevelSpec(startLvl);
              return (
                <div key={chIdx} className="space-y-1.5">
                  <p className="text-xs font-semibold text-ink-muted">{chSpec.chapter}</p>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                    {Array.from({length: 10}, (_, offset) => {
                      const idx = startLvl + offset;
                      if (idx >= TOTAL_CATAPULT_LEVELS) return null;
                      const num = idx + 1;
                      const spec = getCatapultLevelSpec(idx);
                      const earned = starsByLevel[num] ?? 0;
                      const isCurrent = num === level;
                      return (
                        <button
                          key={num}
                          type="button"
                          title={`Màn ${num}: ${spec.title}`}
                          onClick={() => {
                            loadLevel(idx, false);
                            setShowLevelPicker(false);
                          }}
                          className={`min-h-[42px] px-1.5 py-1 rounded-lg border text-center transition-colors cursor-pointer flex flex-col items-center justify-center leading-tight ${
                            isCurrent
                              ? 'border-accent bg-accent text-white font-bold'
                              : earned > 0
                                ? 'border-sage/50 bg-paper text-ink hover:border-accent'
                                : 'border-hairline bg-paper text-ink-muted hover:text-ink hover:border-ink/30'
                          }`}
                        >
                          <span className="font-mono text-xs font-semibold tabular-nums">{num}</span>
                          <span
                            className={`text-[9px] leading-none mt-0.5 ${
                              isCurrent ? 'text-white/90' : earned > 0 ? 'text-[#d99b26]' : 'text-ink-muted/50'
                            }`}
                          >
                            {earned > 0 ? '★'.repeat(earned) : '·'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
