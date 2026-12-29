export type CatapultBlockKind = 'wood' | 'stone' | 'ice' | 'iron' | 'tnt' | 'target';

export interface CatapultBlock {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  color: string;
  active: boolean;
  kind: CatapultBlockKind;
}

export interface CatapultLevelSpec {
  id: number;
  name: string;
  ammo: number;
  blocks: CatapultBlock[];
}

export const CATAPULT_CW = 520;
export const CATAPULT_CH = 312;
export const CATAPULT_GROUND_Y = 260;

const G = CATAPULT_GROUND_Y;

function mk(
  kind: CatapultBlockKind,
  x: number,
  yBottomOffset: number,
  w: number,
  h: number,
): CatapultBlock {
  const y = G - yBottomOffset - h;
  if (kind === 'target') {
    return {x, y, w, h, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind};
  }
  if (kind === 'ice') {
    return {x, y, w, h, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#8ad4f5', active: true, kind};
  }
  if (kind === 'tnt') {
    return {x, y, w, h, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#d93829', active: true, kind};
  }
  if (kind === 'iron') {
    return {x, y, w, h, vx: 0, vy: 0, hp: 4, maxHp: 4, color: '#475569', active: true, kind};
  }
  if (kind === 'stone') {
    return {x, y, w, h, vx: 0, vy: 0, hp: 3, maxHp: 3, color: '#64748b', active: true, kind};
  }
  // wood
  const beamColor = w > h * 1.6 ? '#d99b26' : '#c4834b';
  const hp = w > h * 1.6 && w < 105 ? 1 : 2;
  return {x, y, w, h, vx: 0, vy: 0, hp, maxHp: hp, color: beamColor, active: true, kind: 'wood'};
}

function pillar(kind: 'wood' | 'stone' | 'ice' | 'iron', x: number, h: number, base = 0, w = 20) {
  return mk(kind, x, base, w, h);
}

function beam(kind: 'wood' | 'stone' | 'ice' | 'iron', x: number, w: number, base: number, h = 16) {
  return mk(kind, x, base, w, h);
}

function target(x: number, base = 0) {
  return mk('target', x, base, 26, 26);
}

function tnt(x: number, base = 0) {
  return mk('tnt', x, base, 26, 26);
}

export const HANDCRAFTED_LEVEL_COUNT = 12;

export function buildCatapultLevel(lvl: number): CatapultLevelSpec {
  const safeIdx = Math.max(0, Math.floor(lvl));
  switch (safeIdx) {
    case 0:
      return {
        id: 1,
        name: 'Cổng Gỗ Đầu Tiên',
        ammo: 4,
        blocks: [
          pillar('wood', 332, 62, 0, 22),
          pillar('wood', 406, 62, 0, 22),
          beam('wood', 326, 108, 62, 18),
          target(367, 0),
          target(367, 80),
        ],
      };

    case 1:
      return {
        id: 2,
        name: 'Tháp Băng Giá',
        ammo: 5,
        blocks: [
          pillar('ice', 312, 58, 0, 20),
          pillar('ice', 372, 58, 0, 20),
          pillar('stone', 436, 82, 0, 22),
          beam('wood', 306, 92, 58, 16),
          target(340, 0),
          target(404, 0),
          target(340, 74),
        ],
      };

    case 2:
      return {
        id: 3,
        name: 'Kho Thuốc Nổ',
        ammo: 4,
        blocks: [
          pillar('stone', 306, 56, 0, 20),
          pillar('wood', 386, 56, 0, 20),
          pillar('wood', 452, 56, 0, 20),
          beam('wood', 300, 178, 56, 16),
          tnt(344, 0),
          target(418, 0),
          target(344, 72),
          target(418, 72),
        ],
      };

    case 3:
      return {
        id: 4,
        name: 'Đôi Tháp Song Sinh',
        ammo: 5,
        blocks: [
          pillar('wood', 298, 64, 0, 20),
          pillar('wood', 356, 64, 0, 20),
          beam('wood', 292, 90, 64, 16),
          target(324, 0),
          target(324, 80),
          pillar('stone', 406, 78, 0, 20),
          pillar('stone', 468, 78, 0, 20),
          beam('ice', 400, 94, 78, 16),
          target(435, 0),
          target(435, 94),
        ],
      };

    case 4:
      return {
        id: 5,
        name: 'Lá Chắn Thép',
        ammo: 5,
        blocks: [
          pillar('iron', 284, 72, 0, 24),
          pillar('wood', 346, 64, 0, 20),
          pillar('wood', 416, 64, 0, 20),
          beam('wood', 340, 102, 64, 16),
          target(378, 0),
          tnt(378, 80),
          pillar('ice', 456, 52, 0, 18),
          target(478, 0),
        ],
      };

    case 5:
      return {
        id: 6,
        name: 'Kim Tự Tháp Băng Đá',
        ammo: 5,
        blocks: [
          pillar('ice', 302, 54, 0, 18),
          pillar('stone', 356, 54, 0, 18),
          pillar('stone', 410, 54, 0, 18),
          pillar('ice', 464, 54, 0, 18),
          beam('wood', 296, 192, 54, 16),
          pillar('ice', 342, 48, 70, 18),
          pillar('ice', 424, 48, 70, 18),
          beam('wood', 336, 112, 118, 16),
          target(326, 0),
          target(434, 0),
          target(380, 70),
          target(380, 134),
        ],
      };

    case 6:
      return {
        id: 7,
        name: 'Pháo Đài Hai Tầng',
        ammo: 6,
        blocks: [
          pillar('stone', 308, 60, 0, 20),
          pillar('stone', 376, 60, 0, 20),
          pillar('stone', 444, 60, 0, 20),
          beam('stone', 302, 86, 60, 16),
          beam('stone', 382, 88, 60, 16),
          pillar('wood', 324, 52, 76, 18),
          pillar('wood', 426, 52, 76, 18),
          beam('wood', 318, 132, 128, 16),
          target(340, 0),
          target(410, 0),
          target(372, 76),
          target(372, 144),
        ],
      };

    case 7:
      return {
        id: 8,
        name: 'Dây Chuyền Thuốc Nổ',
        ammo: 4,
        blocks: [
          pillar('stone', 294, 68, 0, 20),
          pillar('wood', 356, 68, 0, 20),
          pillar('wood', 420, 68, 0, 20),
          pillar('iron', 478, 68, 0, 20),
          beam('wood', 288, 214, 68, 16),
          tnt(322, 0),
          target(386, 0),
          tnt(448, 0),
          target(344, 84),
          target(426, 84),
        ],
      };

    case 8:
      return {
        id: 9,
        name: 'Tháp Chuông Kiên Cố',
        ammo: 6,
        blocks: [
          pillar('iron', 330, 66, 0, 22),
          pillar('iron', 410, 66, 0, 22),
          beam('stone', 324, 114, 66, 16),
          pillar('stone', 340, 56, 82, 18),
          pillar('stone', 402, 56, 82, 18),
          beam('wood', 334, 92, 138, 16),
          target(368, 0),
          target(368, 82),
          target(368, 154),
          pillar('ice', 460, 56, 0, 18),
          target(482, 0),
        ],
      };

    case 9:
      return {
        id: 10,
        name: 'Thành Cổ Băng Thép',
        ammo: 6,
        blocks: [
          pillar('ice', 300, 62, 0, 22),
          pillar('ice', 368, 62, 0, 22),
          pillar('ice', 436, 62, 0, 22),
          beam('iron', 294, 168, 62, 18),
          target(332, 0),
          target(402, 0),
          pillar('wood', 324, 52, 80, 18),
          pillar('wood', 414, 52, 80, 18),
          beam('ice', 318, 120, 132, 14),
          target(368, 80),
          target(368, 146),
        ],
      };

    case 10:
      return {
        id: 11,
        name: 'Đảo Pháo Đài',
        ammo: 6,
        blocks: [
          pillar('stone', 278, 52, 0, 22),
          pillar('ice', 324, 52, 0, 18),
          beam('wood', 274, 72, 52, 14),
          target(298, 0),
          pillar('iron', 372, 74, 0, 22),
          pillar('stone', 454, 74, 0, 22),
          beam('stone', 366, 116, 74, 18),
          tnt(412, 0),
          pillar('wood', 384, 50, 92, 18),
          pillar('wood', 444, 50, 92, 18),
          beam('wood', 378, 90, 142, 16),
          target(412, 92),
          target(412, 158),
        ],
      };

    case 11:
      return {
        id: 12,
        name: 'Tổng Hành Dinh Boss',
        ammo: 7,
        blocks: [
          pillar('iron', 288, 68, 0, 22),
          pillar('stone', 350, 68, 0, 20),
          pillar('stone', 412, 68, 0, 20),
          pillar('iron', 474, 68, 0, 22),
          beam('stone', 284, 214, 68, 16),
          target(316, 0),
          tnt(378, 0),
          target(440, 0),
          pillar('ice', 318, 56, 84, 18),
          pillar('wood', 378, 56, 84, 18),
          pillar('ice', 440, 56, 84, 18),
          beam('wood', 312, 152, 140, 16),
          target(346, 84),
          target(408, 84),
          target(378, 156),
        ],
      };

    default: {
      // Deterministic procedural fortress for Màn 13+
      const seed = safeIdx;
      const bays = 2 + (seed % 2);
      const startX = bays === 3 ? 292 : 316;
      const bayW = bays === 3 ? 62 : 76;
      const h1 = 58 + (seed % 3) * 8;
      const mats: Array<'wood' | 'stone' | 'ice' | 'iron'> = ['stone', 'iron', 'wood', 'ice'];
      const blocks: CatapultBlock[] = [];

      for (let i = 0; i <= bays; i++) {
        const mat = i === 0 && seed % 2 === 0 ? 'iron' : mats[(seed + i) % mats.length];
        blocks.push(pillar(mat, startX + i * bayW, h1, 0, 20));
      }
      blocks.push(beam(seed % 3 === 0 ? 'stone' : 'wood', startX - 6, bays * bayW + 32, h1, 16));

      for (let i = 0; i < bays; i++) {
        const cx = startX + i * bayW + bayW / 2 - 4;
        if (i === 1 && seed % 2 === 1) {
          blocks.push(tnt(cx, 0));
        } else {
          blocks.push(target(cx, 0));
        }
      }

      const upperY = h1 + 16;
      const h2 = 50;
      const uLeft = startX + 20;
      const uRight = startX + bays * bayW - 22;
      blocks.push(pillar(mats[(seed + 1) % mats.length], uLeft, h2, upperY, 18));
      blocks.push(pillar(mats[(seed + 2) % mats.length], uRight, h2, upperY, 18));
      blocks.push(beam('wood', uLeft - 6, uRight - uLeft + 30, upperY + h2, 16));

      const midX = (uLeft + uRight) / 2 - 4;
      blocks.push(target(midX, upperY));
      blocks.push(target(midX, upperY + h2 + 16));

      return {
        id: safeIdx + 1,
        name: `Pháo đài #${safeIdx + 1}`,
        ammo: 5 + (seed % 2) + (bays === 3 ? 1 : 0),
        blocks,
      };
    }
  }
}
