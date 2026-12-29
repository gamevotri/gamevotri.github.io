export type BlockKind = 'wood' | 'glass' | 'stone' | 'tnt' | 'steel' | 'target';

export interface Block {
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
  kind: BlockKind;
  isStatic?: boolean;
}

export interface CatapultBiome {
  name: string;
  skyTop: string;
  skyBottom: string;
  hillColor: string;
  grassColor: string;
  soilTop: string;
  soilBottom: string;
}

export interface CatapultLevelSpec {
  level: number;
  title: string;
  chapter: string;
  biome: CatapultBiome;
  ammo: number;
  blocks: Block[];
}

export const CATAPULT_CW = 520;
export const CATAPULT_CH = 312;
export const CATAPULT_GROUND_Y = 260;

const GY = CATAPULT_GROUND_Y;

const BIOMES: CatapultBiome[] = [
  {
    name: 'Thung lũng Nắng',
    skyTop: '#c8e3f4',
    skyBottom: '#f7f1e3',
    hillColor: '#bcd3b8',
    grassColor: '#628a52',
    soilTop: '#73573d',
    soilBottom: '#5c442f',
  },
  {
    name: 'Đồi Gió Cảng',
    skyTop: '#bae6fd',
    skyBottom: '#eef6f8',
    hillColor: '#9cc3c9',
    grassColor: '#4f826a',
    soilTop: '#6b5540',
    soilBottom: '#524030',
  },
  {
    name: 'Xưởng Gỗ Đỏ',
    skyTop: '#fde6c4',
    skyBottom: '#fbf4e6',
    hillColor: '#d9bc9b',
    grassColor: '#7a8a48',
    soilTop: '#7c5338',
    soilBottom: '#5c3c28',
  },
  {
    name: 'Đỉnh Tuyết Băng',
    skyTop: '#dbeafe',
    skyBottom: '#f8fafc',
    hillColor: '#cbd5e1',
    grassColor: '#94b8c7',
    soilTop: '#64748b',
    soilBottom: '#475569',
  },
  {
    name: 'Pháo Đài Đá',
    skyTop: '#e7dfd3',
    skyBottom: '#f5efe6',
    hillColor: '#b8b0a2',
    grassColor: '#5c7250',
    soilTop: '#5e564c',
    soilBottom: '#433d36',
  },
  {
    name: 'Đấu Trường TNT',
    skyTop: '#f5d0c5',
    skyBottom: '#faf1e4',
    hillColor: '#cfa79c',
    grassColor: '#6a7445',
    soilTop: '#5b443b',
    soilBottom: '#402f29',
  },
];

function mkBlock(
  x: number,
  y: number,
  w: number,
  h: number,
  kind: BlockKind,
  hpOverride?: number,
): Block {
  const defaults: Record<BlockKind, {hp: number; color: string; isStatic?: boolean}> = {
    wood: {hp: 2, color: w > h ? '#d99b26' : '#c4834b'},
    glass: {hp: 1, color: '#7dd3fc'},
    stone: {hp: 3, color: '#64748b'},
    tnt: {hp: 1, color: '#e11d48'},
    steel: {hp: 999, color: '#334155', isStatic: true},
    target: {hp: 1, color: '#2d6a54'},
  };
  const cfg = defaults[kind];
  const hp = hpOverride ?? cfg.hp;
  return {
    x,
    y,
    w,
    h,
    vx: 0,
    vy: 0,
    hp,
    maxHp: hp,
    color: cfg.color,
    active: true,
    kind,
    isStatic: cfg.isStatic,
  };
}

const T = (cx: number, bottomY: number, armored = false) =>
  mkBlock(cx - 13, bottomY - 26, 26, 26, 'target', armored ? 2 : 1);

const W = (x: number, bottomY: number, w: number, h: number, hp = 2) =>
  mkBlock(x, bottomY - h, w, h, 'wood', hp);

const G = (x: number, bottomY: number, w: number, h: number) =>
  mkBlock(x, bottomY - h, w, h, 'glass', 1);

const S = (x: number, bottomY: number, w: number, h: number, hp = 3) =>
  mkBlock(x, bottomY - h, w, h, 'stone', hp);

const TNT = (cx: number, bottomY: number) =>
  mkBlock(cx - 13, bottomY - 26, 26, 26, 'tnt', 1);

const STEEL = (x: number, bottomY: number, w: number, h: number) =>
  mkBlock(x, bottomY - h, w, h, 'steel', 999);

/**
 * Architectural compound helpers for clean, non-overlapping structures
 */
function gateTower(
  x: number,
  baseY: number,
  span: number,
  h: number,
  pillarKind: 'wood' | 'stone' | 'glass',
  roofKind: 'wood' | 'stone' | 'glass',
  pw = 18,
  rh = 14,
): {blocks: Block[]; topY: number} {
  const mk = (bx: number, by: number, bw: number, bh: number, kind: 'wood' | 'stone' | 'glass') =>
    kind === 'stone' ? S(bx, by, bw, bh) : kind === 'glass' ? G(bx, by, bw, bh) : W(bx, by, bw, bh, bh < 22 ? 1 : 2);
  const blocks: Block[] = [
    mk(x, baseY, pw, h, pillarKind),
    mk(x + span - pw, baseY, pw, h, pillarKind),
    mk(x - 4, baseY - h, span + 8, rh, roofKind),
  ];
  return {blocks, topY: baseY - h - rh};
}

function twoBayArcade(
  x: number,
  baseY: number,
  bayW: number,
  h: number,
  pillarKind: 'wood' | 'stone' | 'glass',
  roofKind: 'wood' | 'stone' | 'glass',
): {blocks: Block[]; topY: number} {
  const pw = 16;
  const rh = 14;
  const mk = (bx: number, by: number, bw: number, bh: number, kind: 'wood' | 'stone' | 'glass') =>
    kind === 'stone' ? S(bx, by, bw, bh) : kind === 'glass' ? G(bx, by, bw, bh) : W(bx, by, bw, bh, 2);
  const blocks: Block[] = [
    mk(x, baseY, pw, h, pillarKind),
    mk(x + bayW, baseY, pw, h, pillarKind),
    mk(x + bayW * 2, baseY, pw, h, pillarKind),
    mk(x - 3, baseY - h, bayW + pw / 2 + 2, rh, roofKind),
    mk(x + bayW + pw / 2 + 1, baseY - h, bayW + pw / 2 + 2, rh, roofKind),
  ];
  return {blocks, topY: baseY - h - rh};
}

interface BlueprintDef {
  title: string;
  ammo: number;
  build: () => Block[];
}

const BLUEPRINTS: BlueprintDef[] = [
  // ================= CHAPTER 1: THUNG LŨNG NẮNG (1–10) =================
  {
    title: 'Cổng Gỗ Đầu Tiên',
    ammo: 5,
    build: () => {
      const g = gateTower(340, GY, 96, 62, 'wood', 'wood');
      return [...g.blocks, T(388, GY), T(388, g.topY)];
    },
  },
  {
    title: 'Hai Căn Chòi Nhỏ',
    ammo: 5,
    build: () => {
      const a = gateTower(290, GY, 78, 54, 'wood', 'wood');
      const b = gateTower(400, GY, 78, 54, 'wood', 'wood');
      return [...a.blocks, ...b.blocks, T(329, GY), T(439, GY), T(439, b.topY)];
    },
  },
  {
    title: 'Tháp Kính Mong Manh',
    ammo: 4,
    build: () => {
      const g1 = gateTower(352, GY, 84, 52, 'glass', 'wood');
      const g2 = gateTower(360, g1.topY, 68, 44, 'glass', 'glass');
      return [...g1.blocks, ...g2.blocks, T(394, GY), T(394, g1.topY), T(394, g2.topY)];
    },
  },
  {
    title: 'Bức Tường Chắn Đá',
    ammo: 5,
    build: () => {
      const g = gateTower(365, GY, 92, 66, 'wood', 'wood');
      return [S(302, GY, 22, 56), ...g.blocks, T(411, GY), T(411, g.topY), T(474, GY)];
    },
  },
  {
    title: 'Hành Lang Đôi',
    ammo: 5,
    build: () => {
      const arc = twoBayArcade(304, GY, 72, 60, 'wood', 'wood');
      return [...arc.blocks, T(348, GY), T(420, GY), T(384, arc.topY)];
    },
  },
  {
    title: 'Thùng Thuốc Nổ Đầu Tay',
    ammo: 4,
    build: () => {
      const g = gateTower(324, GY, 130, 66, 'stone', 'wood');
      return [...g.blocks, T(357, GY), TNT(389, GY), T(421, GY), T(389, g.topY)];
    },
  },
  {
    title: 'Bậc Thang Gỗ',
    ammo: 5,
    build: () => [
      W(285, GY, 28, 36),
      T(299, GY - 36),
      W(340, GY, 28, 66),
      T(354, GY - 66),
      W(395, GY, 28, 96),
      T(409, GY - 96),
      W(450, GY, 28, 126),
      T(464, GY - 126),
    ],
  },
  {
    title: 'Nhà Kính Ba Tầng',
    ammo: 5,
    build: () => {
      const f1 = gateTower(345, GY, 96, 46, 'wood', 'glass');
      const f2 = gateTower(354, f1.topY, 78, 42, 'glass', 'wood');
      const f3 = gateTower(364, f2.topY, 58, 36, 'glass', 'glass');
      return [...f1.blocks, ...f2.blocks, ...f3.blocks, T(393, GY), T(393, f1.topY), T(393, f2.topY)];
    },
  },
  {
    title: 'Kho Đá & Kính',
    ammo: 5,
    build: () => {
      const left = gateTower(286, GY, 80, 58, 'stone', 'wood');
      const right = gateTower(394, GY, 84, 58, 'glass', 'stone');
      return [...left.blocks, ...right.blocks, T(326, GY), T(436, GY), TNT(378, GY)];
    },
  },
  {
    title: 'Pháo Đài Thảo Nguyên',
    ammo: 6,
    build: () => {
      const arc = twoBayArcade(296, GY, 78, 64, 'stone', 'wood');
      const top = gateTower(342, arc.topY, 72, 46, 'wood', 'wood');
      return [
        ...arc.blocks,
        ...top.blocks,
        T(343, GY),
        T(421, GY),
        T(378, arc.topY),
        T(378, top.topY, true),
      ];
    },
  },

  // ================= CHAPTER 2: ĐỒI GIÓ CẢNG (11–20) =================
  {
    title: 'Bến Tàu Gỗ',
    ammo: 5,
    build: () => [
      STEEL(270, GY - 76, 86, 12),
      T(313, GY - 88),
      G(278, GY - 88, 14, 42),
      G(334, GY - 88, 14, 42),
      W(274, GY - 130, 78, 12),
      ...gateTower(376, GY, 96, 68, 'wood', 'wood').blocks,
      T(424, GY),
      T(424, GY - 82),
    ],
  },
  {
    title: 'Cầu Treo Thép',
    ammo: 5,
    build: () => [
      STEEL(300, GY - 92, 160, 12),
      T(335, GY - 104),
      TNT(380, GY - 104),
      T(425, GY - 104),
      ...gateTower(326, GY, 108, 58, 'wood', 'stone').blocks,
      T(380, GY),
    ],
  },
  {
    title: 'Cột Hải Đăng',
    ammo: 5,
    build: () => {
      const b1 = gateTower(380, GY, 76, 52, 'stone', 'wood');
      const b2 = gateTower(386, b1.topY, 64, 48, 'wood', 'wood');
      const b3 = gateTower(394, b2.topY, 48, 38, 'glass', 'glass');
      return [
        ...b1.blocks,
        ...b2.blocks,
        ...b3.blocks,
        T(418, GY),
        T(418, b1.topY),
        T(418, b3.topY),
        T(312, GY),
      ];
    },
  },
  {
    title: 'Vách Đá Ngăn Cách',
    ammo: 5,
    build: () => [
      STEEL(316, GY, 18, 92),
      ...gateTower(356, GY, 130, 58, 'glass', 'wood').blocks,
      T(389, GY),
      TNT(421, GY),
      T(453, GY),
      T(421, GY - 72),
    ],
  },
  {
    title: 'Nhà Kho Chứa TNT',
    ammo: 4,
    build: () => {
      const arc = twoBayArcade(290, GY, 84, 60, 'wood', 'stone');
      return [
        ...arc.blocks,
        TNT(340, GY),
        T(424, GY),
        T(490, GY),
        TNT(382, arc.topY),
        T(344, arc.topY),
        T(420, arc.topY),
      ];
    },
  },
  {
    title: 'Kệ Đỡ Hai Tầng',
    ammo: 5,
    build: () => [
      STEEL(286, GY - 64, 78, 12),
      T(325, GY - 76),
      W(294, GY - 76, 16, 44),
      W(340, GY - 76, 16, 44),
      W(290, GY - 120, 70, 12),
      STEEL(396, GY - 110, 86, 12),
      T(439, GY - 122),
      G(404, GY - 122, 14, 42),
      G(460, GY - 122, 14, 42),
      W(400, GY - 164, 78, 12),
      T(325, GY),
      T(439, GY),
    ],
  },
  {
    title: 'Lô Cốt Bờ Biển',
    ammo: 6,
    build: () => {
      const f = gateTower(348, GY, 118, 66, 'stone', 'stone');
      return [
        S(296, GY, 20, 70),
        G(296, GY - 70, 20, 36),
        ...f.blocks,
        T(382, GY),
        T(432, GY),
        T(407, f.topY, true),
        TNT(330, GY),
      ];
    },
  },
  {
    title: 'Cầu Vượt Kính',
    ammo: 5,
    build: () => {
      const g1 = gateTower(286, GY, 84, 54, 'glass', 'wood');
      const g2 = gateTower(386, GY, 84, 54, 'glass', 'wood');
      return [
        ...g1.blocks,
        ...g2.blocks,
        W(322, g1.topY, 126, 14),
        T(328, GY),
        T(428, GY),
        T(385, g1.topY - 14),
      ];
    },
  },
  {
    title: 'Xưởng Gió Đôi',
    ammo: 5,
    build: () => {
      const l = gateTower(276, GY, 80, 76, 'wood', 'wood');
      const r = gateTower(392, GY, 80, 76, 'wood', 'wood');
      return [
        ...l.blocks,
        ...r.blocks,
        T(316, GY),
        T(432, GY),
        T(316, l.topY),
        T(432, r.topY),
        TNT(374, GY),
      ];
    },
  },
  {
    title: 'Trùm Bến Cảng',
    ammo: 6,
    build: () => {
      const arc = twoBayArcade(296, GY, 84, 62, 'stone', 'stone');
      const top = gateTower(344, arc.topY, 86, 52, 'wood', 'stone');
      return [
        ...arc.blocks,
        ...top.blocks,
        T(344, GY),
        T(432, GY),
        TNT(387, arc.topY),
        T(387, top.topY, true),
        STEEL(264, GY - 90, 26, 12),
        T(277, GY - 102),
      ];
    },
  },

  // ================= CHAPTER 3: XƯỞNG GỖ ĐỎ (21–30) =================
  {
    title: 'Xếp Khối Domino',
    ammo: 4,
    build: () => [
      W(264, GY, 16, 86),
      W(318, GY, 16, 86),
      W(372, GY, 16, 86),
      W(426, GY, 16, 86),
      T(299, GY),
      T(353, GY),
      T(407, GY),
      T(464, GY),
    ],
  },
  {
    title: 'Nhà Kính Treo Tường',
    ammo: 5,
    build: () => [
      STEEL(310, GY - 110, 140, 12),
      G(316, GY - 122, 16, 48),
      G(372, GY - 122, 16, 48),
      G(428, GY - 122, 16, 48),
      W(314, GY - 170, 132, 14),
      T(352, GY - 122),
      T(408, GY - 122),
      ...gateTower(334, GY, 96, 62, 'wood', 'wood').blocks,
      T(382, GY),
    ],
  },
  {
    title: 'Tháp Chống Đạn',
    ammo: 5,
    build: () => {
      const base = gateTower(340, GY, 124, 66, 'stone', 'stone');
      return [
        STEEL(330, GY - 126, 144, 14),
        ...base.blocks,
        T(375, GY),
        T(429, GY),
        TNT(402, base.topY),
        T(402, GY - 140),
      ];
    },
  },
  {
    title: 'Hầm Đá Bí Mật',
    ammo: 5,
    build: () => [
      STEEL(300, GY, 16, 80),
      STEEL(300, GY - 80, 160, 14),
      G(442, GY, 18, 80),
      TNT(365, GY),
      T(335, GY),
      T(405, GY),
      T(380, GY - 94),
    ],
  },
  {
    title: 'Chuỗi Phản Ứng TNT',
    ammo: 3,
    build: () => {
      const a = gateTower(266, GY, 88, 60, 'wood', 'wood');
      const b = gateTower(394, GY, 88, 60, 'stone', 'wood');
      return [
        ...a.blocks,
        ...b.blocks,
        TNT(310, GY),
        TNT(374, GY),
        TNT(438, GY),
        T(250, GY),
        T(310, a.topY),
        T(438, b.topY),
        T(496, GY),
      ];
    },
  },
  {
    title: 'Lầu Gỗ Năm Ô',
    ammo: 6,
    build: () => {
      const arc = twoBayArcade(296, GY, 82, 58, 'wood', 'wood');
      const mid = gateTower(338, arc.topY, 92, 50, 'wood', 'wood');
      return [
        ...arc.blocks,
        ...mid.blocks,
        T(344, GY),
        T(426, GY),
        T(384, arc.topY),
        T(384, mid.topY),
        T(492, GY),
      ];
    },
  },
  {
    title: 'Khe Hẹp Thiện Xạ',
    ammo: 5,
    build: () => [
      STEEL(296, GY, 18, 128),
      STEEL(296, GY - 188, 18, 36),
      ...gateTower(356, GY, 112, 62, 'glass', 'wood').blocks,
      T(390, GY),
      T(434, GY),
      T(412, GY - 76),
    ],
  },
  {
    title: 'Khung Giằng Kép',
    ammo: 5,
    build: () => {
      const b1 = gateTower(310, GY, 146, 62, 'wood', 'stone');
      const b2 = gateTower(336, b1.topY, 94, 48, 'glass', 'wood');
      return [
        ...b1.blocks,
        ...b2.blocks,
        T(350, GY),
        T(416, GY),
        T(383, b1.topY),
        T(383, b2.topY),
      ];
    },
  },
  {
    title: 'Sân Bay Tí Hon',
    ammo: 5,
    build: () => [
      STEEL(274, GY - 72, 92, 12),
      STEEL(390, GY - 108, 92, 12),
      T(320, GY - 84),
      T(436, GY - 120),
      G(282, GY - 84, 14, 40),
      G(344, GY - 84, 14, 40),
      W(278, GY - 124, 84, 12),
      ...gateTower(340, GY, 100, 56, 'wood', 'wood').blocks,
      T(390, GY),
    ],
  },
  {
    title: 'Trùm Xưởng Gỗ',
    ammo: 6,
    build: () => {
      const arc = twoBayArcade(296, GY, 84, 62, 'wood', 'stone');
      const top = gateTower(338, arc.topY, 96, 52, 'stone', 'wood');
      return [
        ...arc.blocks,
        ...top.blocks,
        TNT(344, GY),
        T(430, GY),
        T(386, arc.topY),
        T(386, top.topY, true),
        G(272, GY, 18, 86),
        T(272, GY - 86),
      ];
    },
  },

  // ================= CHAPTER 4: ĐỈNH TUYẾT BĂNG (31–40) =================
  {
    title: 'Cung Điện Pha Lê',
    ammo: 5,
    build: () => {
      const arc = twoBayArcade(304, GY, 78, 58, 'glass', 'glass');
      const top = gateTower(342, arc.topY, 84, 48, 'glass', 'wood');
      return [
        ...arc.blocks,
        ...top.blocks,
        T(348, GY),
        T(424, GY),
        T(384, arc.topY),
        T(384, top.topY),
      ];
    },
  },
  {
    title: 'Băng Giá Ba Đỉnh',
    ammo: 5,
    build: () => [
      ...gateTower(268, GY, 66, 56, 'glass', 'stone').blocks,
      T(301, GY),
      ...gateTower(350, GY, 66, 78, 'glass', 'stone').blocks,
      T(383, GY),
      ...gateTower(432, GY, 66, 56, 'glass', 'stone').blocks,
      T(465, GY),
    ],
  },
  {
    title: 'Hầm Băng Thép',
    ammo: 5,
    build: () => [
      STEEL(316, GY - 88, 136, 12),
      G(326, GY, 16, 88),
      G(426, GY, 16, 88),
      T(358, GY),
      T(400, GY),
      ...gateTower(340, GY - 100, 88, 46, 'wood', 'wood').blocks,
      T(384, GY - 100),
    ],
  },
  {
    title: 'Tháp Băng TNT',
    ammo: 4,
    build: () => {
      const f1 = gateTower(332, GY, 130, 56, 'stone', 'glass');
      const f2 = gateTower(356, f1.topY, 82, 46, 'glass', 'wood');
      return [
        ...f1.blocks,
        ...f2.blocks,
        T(365, GY),
        TNT(397, GY),
        T(429, GY),
        T(397, f1.topY),
        T(397, f2.topY),
      ];
    },
  },
  {
    title: 'Lối Mòn Trên Cao',
    ammo: 5,
    build: () => [
      STEEL(268, GY - 120, 88, 12),
      STEEL(382, GY - 120, 92, 12),
      G(274, GY - 132, 14, 42),
      G(336, GY - 132, 14, 42),
      W(270, GY - 174, 84, 12),
      T(312, GY - 132),
      ...gateTower(392, GY - 132, 74, 46, 'wood', 'wood').blocks,
      T(429, GY - 132),
      T(410, GY),
    ],
  },
  {
    title: 'Vườn Băng Khối',
    ammo: 5,
    build: () => [
      G(296, GY, 22, 62),
      G(338, GY, 22, 86),
      G(380, GY, 22, 110),
      G(422, GY, 22, 86),
      G(464, GY, 22, 62),
      T(307, GY - 62),
      T(391, GY - 110),
      T(475, GY - 62),
    ],
  },
  {
    title: 'Đập Vỡ Tường Kính',
    ammo: 5,
    build: () => [
      G(286, GY, 16, 110),
      S(328, GY, 18, 72),
      ...gateTower(374, GY, 98, 60, 'wood', 'stone').blocks,
      T(423, GY),
      TNT(423, GY - 74),
      T(390, GY - 74),
      T(456, GY - 74),
    ],
  },
  {
    title: 'Cổng Tuyết Kép',
    ammo: 6,
    build: () => {
      const l = gateTower(276, GY, 86, 62, 'stone', 'glass');
      const r = gateTower(388, GY, 86, 62, 'stone', 'glass');
      return [
        ...l.blocks,
        ...r.blocks,
        T(319, GY),
        T(431, GY),
        T(319, l.topY),
        T(431, r.topY),
        TNT(374, GY),
      ];
    },
  },
  {
    title: 'Thang Máy Băng',
    ammo: 5,
    build: () => [
      STEEL(284, GY - 56, 68, 12),
      STEEL(378, GY - 102, 74, 12),
      T(318, GY - 68),
      T(415, GY - 114),
      ...gateTower(386, GY, 88, 56, 'glass', 'wood').blocks,
      T(430, GY),
      T(318, GY),
    ],
  },
  {
    title: 'Trùm Đỉnh Tuyết',
    ammo: 6,
    build: () => {
      const arc = twoBayArcade(282, GY, 86, 64, 'stone', 'glass');
      const top = gateTower(326, arc.topY, 92, 52, 'glass', 'stone');
      return [
        ...arc.blocks,
        ...top.blocks,
        T(333, GY),
        T(419, GY),
        TNT(372, arc.topY),
        T(372, top.topY, true),
        STEEL(480, GY, 16, 108),
        T(488, GY - 108),
      ];
    },
  },

  // ================= CHAPTER 5: PHÁO ĐÀI ĐÁ (41–50) =================
  {
    title: 'Thành Trì Đá Tảng',
    ammo: 6,
    build: () => {
      const g = gateTower(346, GY, 114, 72, 'stone', 'stone', 22, 16);
      return [
        S(294, GY, 22, 76),
        ...g.blocks,
        T(403, GY),
        T(403, g.topY, true),
        TNT(330, GY),
      ];
    },
  },
  {
    title: 'Khe Bắn Ngược',
    ammo: 5,
    build: () => [
      STEEL(320, GY, 18, 120),
      STEEL(338, GY - 108, 130, 12),
      W(450, GY, 18, 108),
      TNT(392, GY),
      T(362, GY),
      T(422, GY),
      T(404, GY - 120),
    ],
  },
  {
    title: 'Đảo Đá Lơ Lửng',
    ammo: 5,
    build: () => [
      STEEL(274, GY - 94, 86, 12),
      STEEL(390, GY - 94, 96, 12),
      ...gateTower(280, GY - 106, 74, 46, 'stone', 'wood').blocks,
      ...gateTower(396, GY - 106, 84, 46, 'wood', 'stone').blocks,
      T(317, GY - 106),
      T(438, GY - 106),
      T(376, GY),
    ],
  },
  {
    title: 'Tam Giác Kiên Cố',
    ammo: 6,
    build: () => {
      const arc = twoBayArcade(296, GY, 84, 60, 'stone', 'stone');
      const mid = gateTower(338, arc.topY, 92, 48, 'stone', 'wood');
      return [
        ...arc.blocks,
        ...mid.blocks,
        T(344, GY),
        T(428, GY),
        T(384, arc.topY),
        T(384, mid.topY, true),
      ];
    },
  },
  {
    title: 'Hầm Đạn Dược',
    ammo: 4,
    build: () => {
      const l = gateTower(270, GY, 88, 66, 'stone', 'stone');
      const r = gateTower(400, GY, 96, 66, 'stone', 'stone');
      return [
        ...l.blocks,
        ...r.blocks,
        TNT(314, GY),
        TNT(448, GY),
        T(252, GY),
        T(379, GY),
        T(314, l.topY),
        T(448, r.topY),
      ];
    },
  },
  {
    title: 'Bốn Mục Tiêu Giáp',
    ammo: 6,
    build: () => [
      ...gateTower(276, GY, 78, 56, 'wood', 'stone').blocks,
      ...gateTower(384, GY, 88, 66, 'stone', 'wood').blocks,
      T(315, GY, true),
      T(428, GY, true),
      T(315, GY - 70),
      T(428, GY - 80, true),
    ],
  },
  {
    title: 'Tháp Đôi Cao Tầng',
    ammo: 6,
    build: () => {
      const l1 = gateTower(286, GY, 72, 52, 'stone', 'wood');
      const l2 = gateTower(292, l1.topY, 60, 44, 'wood', 'glass');
      const r1 = gateTower(394, GY, 76, 56, 'stone', 'wood');
      const r2 = gateTower(400, r1.topY, 64, 46, 'wood', 'stone');
      return [
        ...l1.blocks,
        ...l2.blocks,
        ...r1.blocks,
        ...r2.blocks,
        T(322, GY),
        T(322, l1.topY),
        T(432, GY),
        T(432, r1.topY),
      ];
    },
  },
  {
    title: 'Mái Vòm Bảo Vệ',
    ammo: 5,
    build: () => [
      STEEL(318, GY - 120, 148, 12),
      S(328, GY, 18, 64),
      S(438, GY, 18, 64),
      W(322, GY - 64, 140, 14),
      T(362, GY),
      T(410, GY),
      TNT(386, GY - 78),
      T(392, GY - 132),
    ],
  },
  {
    title: 'Cửa Ải Chiến Hào',
    ammo: 6,
    build: () => [
      STEEL(276, GY, 16, 68),
      S(314, GY, 20, 96),
      ...gateTower(364, GY, 108, 66, 'stone', 'wood').blocks,
      TNT(396, GY),
      T(436, GY),
      T(418, GY - 80, true),
      T(486, GY),
    ],
  },
  {
    title: 'Trùm Pháo Đài Đá',
    ammo: 7,
    build: () => {
      const arc = twoBayArcade(296, GY, 84, 64, 'stone', 'stone');
      const mid = gateTower(338, arc.topY, 94, 50, 'stone', 'stone');
      return [
        ...arc.blocks,
        ...mid.blocks,
        TNT(344, GY),
        T(428, GY, true),
        T(385, arc.topY, true),
        T(385, mid.topY, true),
        STEEL(258, GY - 86, 30, 12),
        T(273, GY - 98),
      ];
    },
  },

  // ================= CHAPTER 6: ĐẤU TRƯỜNG TNT (51–60) =================
  {
    title: 'Pháo Hoa Mở Màn',
    ammo: 4,
    build: () => {
      const arc = twoBayArcade(296, GY, 84, 58, 'wood', 'glass');
      return [
        ...arc.blocks,
        TNT(346, GY),
        TNT(430, GY),
        T(278, GY),
        T(494, GY),
        T(386, arc.topY),
        T(348, arc.topY),
      ];
    },
  },
  {
    title: 'Tháp Mìn Kép',
    ammo: 5,
    build: () => {
      const g1 = gateTower(330, GY, 130, 62, 'stone', 'wood');
      const g2 = gateTower(350, g1.topY, 90, 48, 'wood', 'stone');
      return [
        ...g1.blocks,
        ...g2.blocks,
        T(363, GY),
        TNT(395, GY),
        T(427, GY),
        TNT(395, g1.topY),
        T(395, g2.topY, true),
      ];
    },
  },
  {
    title: 'Đảo Thép Tầng Cao',
    ammo: 5,
    build: () => [
      STEEL(272, GY - 116, 84, 12),
      STEEL(386, GY - 144, 94, 12),
      TNT(314, GY - 128),
      T(290, GY - 128),
      T(338, GY - 128),
      ...gateTower(394, GY - 156, 78, 44, 'glass', 'wood').blocks,
      T(433, GY - 156),
      ...gateTower(332, GY, 100, 58, 'stone', 'wood').blocks,
      T(382, GY),
    ],
  },
  {
    title: 'Bức Tường Hai Lớp',
    ammo: 6,
    build: () => [
      S(284, GY, 20, 96),
      G(284, GY - 96, 20, 36),
      S(328, GY, 20, 76),
      ...gateTower(382, GY, 104, 64, 'stone', 'wood').blocks,
      TNT(416, GY),
      T(450, GY),
      T(434, GY - 78, true),
      T(364, GY),
    ],
  },
  {
    title: 'Rừng Kính Rung Chấn',
    ammo: 5,
    build: () => {
      const f1 = gateTower(272, GY, 84, 54, 'glass', 'wood');
      const f2 = gateTower(400, GY, 88, 54, 'glass', 'wood');
      return [
        ...f1.blocks,
        ...f2.blocks,
        TNT(314, GY),
        TNT(444, GY),
        T(254, GY),
        T(378, GY),
        T(314, f1.topY),
        T(444, f2.topY, true),
      ];
    },
  },
  {
    title: 'Kho Vũ Khí Sắt',
    ammo: 6,
    build: () => [
      STEEL(296, GY, 16, 86),
      STEEL(296, GY - 86, 174, 14),
      STEEL(454, GY, 16, 86),
      TNT(344, GY),
      TNT(416, GY),
      T(380, GY, true),
      ...gateTower(334, GY - 100, 98, 48, 'stone', 'wood').blocks,
      T(383, GY - 100, true),
    ],
  },
  {
    title: 'Ba Tầng Địa Ngục',
    ammo: 6,
    build: () => {
      const b1 = gateTower(328, GY, 130, 56, 'stone', 'wood');
      const b2 = gateTower(346, b1.topY, 94, 48, 'wood', 'glass');
      const b3 = gateTower(358, b2.topY, 70, 42, 'glass', 'stone');
      return [
        ...b1.blocks,
        ...b2.blocks,
        ...b3.blocks,
        T(361, GY),
        TNT(393, GY),
        T(425, GY),
        T(393, b1.topY),
        T(393, b2.topY, true),
      ];
    },
  },
  {
    title: 'Cạm Bẫy Khe Sâu',
    ammo: 6,
    build: () => [
      STEEL(308, GY - 134, 124, 12),
      STEEL(308, GY, 16, 76),
      ...gateTower(342, GY, 130, 62, 'stone', 'wood').blocks,
      T(375, GY),
      TNT(407, GY),
      T(439, GY),
      T(370, GY - 146, true),
      T(407, GY - 76),
    ],
  },
  {
    title: 'Bão Lửa Tổng Lực',
    ammo: 6,
    build: () => {
      const arc = twoBayArcade(292, GY, 88, 62, 'stone', 'wood');
      const top = gateTower(334, arc.topY, 100, 50, 'wood', 'stone');
      return [
        ...arc.blocks,
        ...top.blocks,
        TNT(344, GY),
        TNT(432, GY),
        T(274, GY),
        T(496, GY),
        T(384, arc.topY, true),
        T(384, top.topY, true),
      ];
    },
  },
  {
    title: 'Đại Thành Cuối Cùng',
    ammo: 7,
    build: () => {
      const arc = twoBayArcade(286, GY, 88, 64, 'stone', 'stone');
      const top = gateTower(331, arc.topY, 102, 54, 'stone', 'wood');
      return [
        STEEL(250, GY - 104, 30, 12),
        T(265, GY - 116),
        ...arc.blocks,
        ...top.blocks,
        TNT(338, GY),
        TNT(426, GY),
        T(268, GY),
        T(494, GY),
        T(382, arc.topY, true),
        T(382, top.topY, true),
      ];
    },
  },
];

export const TOTAL_CATAPULT_LEVELS = BLUEPRINTS.length;

export function getCatapultLevelSpec(levelIndex: number): CatapultLevelSpec {
  const safeIdx = ((levelIndex % BLUEPRINTS.length) + BLUEPRINTS.length) % BLUEPRINTS.length;
  const chapterIdx = Math.floor(safeIdx / 10);
  const biome = BIOMES[chapterIdx] ?? BIOMES[0];
  const bp = BLUEPRINTS[safeIdx];
  return {
    level: safeIdx + 1,
    title: bp.title,
    chapter: `Chương ${chapterIdx + 1}: ${biome.name}`,
    biome,
    ammo: bp.ammo,
    blocks: bp.build(),
  };
}
