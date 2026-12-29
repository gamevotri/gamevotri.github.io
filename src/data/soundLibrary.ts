import {ASMR_SAMPLE_URLS, type SampleKey} from '../lib/asmrAudio';
import type {BgmThemeId} from '../lib/bgm';
import type {SoundEffect} from '../lib/sound';

export type SoundCategoryKey =
  | 'all'
  | 'keyboard'
  | 'bubble-squish'
  | 'slice-crush'
  | 'material'
  | 'water'
  | 'paper'
  | 'chime-animal'
  | 'ambient'
  | 'game-sfx'
  | 'bgm';

export type SoundCreditId = 'rezsfx' | 'free-sfx' | 'mechvibes' | 'moodist' | 'internal';

export interface SoundCreditInfo {
  id: SoundCreditId;
  label: string;
  url?: string;
  license: string;
}

export const SOUND_CREDITS: Record<SoundCreditId, SoundCreditInfo> = {
  rezsfx: {
    id: 'rezsfx',
    label: 'Rez SFX',
    url: 'https://github.com/RezAIT00/rezsfx',
    license: 'CC0',
  },
  'free-sfx': {
    id: 'free-sfx',
    label: 'free-sfx-library',
    url: 'https://github.com/Robj1925/free-sfx-library',
    license: 'CC0 / CC BY 4.0',
  },
  mechvibes: {
    id: 'mechvibes',
    label: 'Mechvibes',
    url: 'https://github.com/hainguyents13/mechvibes',
    license: 'MIT / CC0',
  },
  moodist: {
    id: 'moodist',
    label: 'Moodist',
    url: 'https://github.com/remvze/moodist',
    license: 'MIT / CC0',
  },
  internal: {
    id: 'internal',
    label: 'Game Vô Tri · Web Audio',
    license: 'Nội bộ',
  },
};

export const SOUND_CATEGORIES: ReadonlyArray<{key: SoundCategoryKey; label: string}> = [
  {key: 'all', label: 'Tất cả'},
  {key: 'keyboard', label: 'Phím cơ'},
  {key: 'bubble-squish', label: 'Bóp & Xốp'},
  {key: 'slice-crush', label: 'Cắt & Nghiền'},
  {key: 'material', label: 'Chất liệu'},
  {key: 'water', label: 'Nước & Sóng'},
  {key: 'paper', label: 'Giấy & Hộp'},
  {key: 'chime-animal', label: 'Chuông & Thú'},
  {key: 'ambient', label: 'Môi trường (Loop)'},
  {key: 'game-sfx', label: 'Hiệu ứng Game'},
  {key: 'bgm', label: 'Nhạc nền Game'},
];

export type SoundEntry =
  | {
      id: string;
      kind: 'asmr' | 'ambient';
      sampleKey: SampleKey;
      name: string;
      codeLabel: string;
      category: Exclude<SoundCategoryKey, 'all' | 'game-sfx' | 'bgm'>;
      categoryLabel: string;
      creditId: SoundCreditId;
    }
  | {
      id: string;
      kind: 'sfx';
      sfxEffect: SoundEffect | 'combo-note';
      name: string;
      codeLabel: string;
      category: 'game-sfx';
      categoryLabel: string;
      creditId: 'internal';
    }
  | {
      id: string;
      kind: 'bgm';
      bgmTheme: BgmThemeId;
      name: string;
      codeLabel: string;
      category: 'bgm';
      categoryLabel: string;
      creditId: 'internal';
    };

const ASMR_METADATA: Record<
  SampleKey,
  {
    name: string;
    category: Exclude<SoundCategoryKey, 'all' | 'game-sfx' | 'bgm'>;
    creditId: SoundCreditId;
  }
> = {
  // Bóp & Xốp
  bubble1: {name: 'Bong bóng xốp #1', category: 'bubble-squish', creditId: 'rezsfx'},
  bubble2: {name: 'Bong bóng xốp #2', category: 'bubble-squish', creditId: 'rezsfx'},
  bubble3: {name: 'Bong bóng xốp #3', category: 'bubble-squish', creditId: 'rezsfx'},
  popitA: {name: 'Pop It Silicon (Mặt A)', category: 'bubble-squish', creditId: 'rezsfx'},
  popitB: {name: 'Pop It Silicon (Mặt B)', category: 'bubble-squish', creditId: 'rezsfx'},
  puff1: {name: 'Bọt xốp mềm #1', category: 'bubble-squish', creditId: 'free-sfx'},
  puff2: {name: 'Bọt xốp mềm #2', category: 'bubble-squish', creditId: 'free-sfx'},
  puff3: {name: 'Bọt xốp mềm #3', category: 'bubble-squish', creditId: 'free-sfx'},
  squish1: {name: 'Slime nhão đàn hồi #1', category: 'bubble-squish', creditId: 'free-sfx'},
  squish2: {name: 'Slime nhão đàn hồi #2', category: 'bubble-squish', creditId: 'free-sfx'},
  squish3: {name: 'Slime nhão đàn hồi #3', category: 'bubble-squish', creditId: 'free-sfx'},
  squishSoft: {name: 'Bóp Squishy êm', category: 'bubble-squish', creditId: 'free-sfx'},

  // Cắt & Nghiền
  slice1: {name: 'Cắt lát xà phòng #1', category: 'slice-crush', creditId: 'free-sfx'},
  slice2: {name: 'Cắt lát xà phòng #2', category: 'slice-crush', creditId: 'free-sfx'},
  fruitSlice: {name: 'Chém trái cây mọng nước', category: 'slice-crush', creditId: 'free-sfx'},
  sandSlice1: {name: 'Cắt cát động lực học #1', category: 'slice-crush', creditId: 'free-sfx'},
  sandSlice2: {name: 'Cắt cát động lực học #2', category: 'slice-crush', creditId: 'free-sfx'},
  chalkCut1: {name: 'Cắt khối phấn giòn #1', category: 'slice-crush', creditId: 'free-sfx'},
  chalkCut2: {name: 'Cắt khối phấn giòn #2', category: 'slice-crush', creditId: 'free-sfx'},
  foamCut: {name: 'Cắt xốp cắm hoa', category: 'slice-crush', creditId: 'free-sfx'},
  crush1: {name: 'Nghiền giòn tan #1', category: 'slice-crush', creditId: 'free-sfx'},
  crush2: {name: 'Nghiền giòn tan #2', category: 'slice-crush', creditId: 'free-sfx'},
  crush3: {name: 'Nghiền giòn tan #3', category: 'slice-crush', creditId: 'free-sfx'},
  butter: {name: 'Dao lướt bơ mịn', category: 'slice-crush', creditId: 'free-sfx'},

  // Phím cơ & Công tắc
  keyThock: {name: 'Phím cơ Thock #1', category: 'keyboard', creditId: 'mechvibes'},
  keyThock2: {name: 'Phím cơ Thock #2', category: 'keyboard', creditId: 'mechvibes'},
  keyThockSpace: {name: 'Phím Spacebar Thock', category: 'keyboard', creditId: 'mechvibes'},
  keyCreamy: {name: 'Phím cơ Creamy #1', category: 'keyboard', creditId: 'mechvibes'},
  keyCreamy2: {name: 'Phím cơ Creamy #2', category: 'keyboard', creditId: 'mechvibes'},
  keyCreamySpace: {name: 'Phím Spacebar Creamy', category: 'keyboard', creditId: 'mechvibes'},
  keyBlue: {name: 'Switch Blue Clicky #1', category: 'keyboard', creditId: 'mechvibes'},
  keyBlue2: {name: 'Switch Blue Clicky #2', category: 'keyboard', creditId: 'mechvibes'},
  keyBrown: {name: 'Switch Brown Tactile #1', category: 'keyboard', creditId: 'mechvibes'},
  keyBrown2: {name: 'Switch Brown Tactile #2', category: 'keyboard', creditId: 'mechvibes'},
  keyPanda: {name: 'Switch Holy Panda', category: 'keyboard', creditId: 'mechvibes'},
  switchClick: {name: 'Bật công tắc đèn tường', category: 'keyboard', creditId: 'rezsfx'},

  // Chất liệu tự nhiên
  wood1: {name: 'Gõ mõ gỗ #1', category: 'material', creditId: 'free-sfx'},
  wood2: {name: 'Gõ mõ gỗ #2', category: 'material', creditId: 'free-sfx'},
  wood3: {name: 'Gõ mõ gỗ #3', category: 'material', creditId: 'free-sfx'},
  cork1: {name: 'Gõ nút bần rỗng #1', category: 'material', creditId: 'free-sfx'},
  cork2: {name: 'Gõ nút bần rỗng #2', category: 'material', creditId: 'free-sfx'},
  stone1: {name: 'Chạm đá cuội #1', category: 'material', creditId: 'free-sfx'},
  stone2: {name: 'Chạm đá cuội #2', category: 'material', creditId: 'free-sfx'},
  stone3: {name: 'Chạm đá cuội #3', category: 'material', creditId: 'free-sfx'},
  gravel1: {name: 'Cào sỏi giòn #1', category: 'material', creditId: 'free-sfx'},
  gravel2: {name: 'Cào sỏi giòn #2', category: 'material', creditId: 'free-sfx'},
  ceramic1: {name: 'Gõ gốm men rạn #1', category: 'material', creditId: 'free-sfx'},
  ceramic2: {name: 'Gõ gốm men rạn #2', category: 'material', creditId: 'free-sfx'},
  glass1: {name: 'Chạm ly thủy tinh #1', category: 'material', creditId: 'rezsfx'},
  glass2: {name: 'Chạm ly thủy tinh #2', category: 'material', creditId: 'rezsfx'},
  glassSqueak: {name: 'Gạt kính cửa sổ', category: 'material', creditId: 'rezsfx'},
  glassShatter: {name: 'Vỡ mặt kính giòn', category: 'material', creditId: 'rezsfx'},
  crystal1: {name: 'Pha lê vang nhẹ #1', category: 'material', creditId: 'rezsfx'},
  crystal2: {name: 'Pha lê vang nhẹ #2', category: 'material', creditId: 'rezsfx'},
  velvet1: {name: 'Vuốt vải nhung #1', category: 'material', creditId: 'free-sfx'},
  velvet2: {name: 'Vuốt vải nhung #2', category: 'material', creditId: 'free-sfx'},
  sand1: {name: 'Cào cát Zen', category: 'material', creditId: 'free-sfx'},
  grassCut1: {name: 'Cắt cỏ tươi #1', category: 'material', creditId: 'free-sfx'},
  grassCut2: {name: 'Cắt cỏ tươi #2', category: 'material', creditId: 'free-sfx'},
  pencil1: {name: 'Viết bút chì trên giấy', category: 'material', creditId: 'free-sfx'},
  zipper1: {name: 'Kéo khóa áo', category: 'material', creditId: 'free-sfx'},

  // Nước & Sóng
  water1: {name: 'Giọt nước rơi #1', category: 'water', creditId: 'free-sfx'},
  water2: {name: 'Giọt nước rơi #2', category: 'water', creditId: 'free-sfx'},
  liquidPour: {name: 'Rót nước vào ly', category: 'water', creditId: 'free-sfx'},
  waterSpray: {name: 'Xịt vòi phun sương', category: 'water', creditId: 'free-sfx'},
  soapScrub: {name: 'Chà bọt xà phòng', category: 'water', creditId: 'free-sfx'},
  waveWash: {name: 'Sóng biển vỗ bờ', category: 'water', creditId: 'free-sfx'},

  // Chuông, Nhạc cụ & Thú / Đồ chơi
  bowl: {name: 'Chuông bát đồng Tây Tạng', category: 'chime-animal', creditId: 'rezsfx'},
  chime1: {name: 'Chuông gió #1', category: 'chime-animal', creditId: 'rezsfx'},
  chime2: {name: 'Chuông gió #2', category: 'chime-animal', creditId: 'rezsfx'},
  chime3: {name: 'Chuông gió #3', category: 'chime-animal', creditId: 'rezsfx'},
  pianoC4: {name: 'Phím Piano C4', category: 'chime-animal', creditId: 'rezsfx'},
  revealRare: {name: 'Cồng mở hộp hiếm (Secret)', category: 'chime-animal', creditId: 'rezsfx'},
  cricket1: {name: 'Tiếng dế kêu #1', category: 'chime-animal', creditId: 'free-sfx'},
  cricket2: {name: 'Tiếng dế kêu #2', category: 'chime-animal', creditId: 'free-sfx'},
  catPurr: {name: 'Mèo rừ rừ thư giãn', category: 'chime-animal', creditId: 'free-sfx'},
  catHiss: {name: 'Mèo khè cảnh báo', category: 'chime-animal', creditId: 'free-sfx'},
  duckQuack: {name: 'Vịt kêu quạc quạc', category: 'chime-animal', creditId: 'free-sfx'},
  rubberChicken: {name: 'Gà cao su hét éc', category: 'chime-animal', creditId: 'free-sfx'},
  spinnerWhir: {name: 'Con quay Fidget Spinner', category: 'chime-animal', creditId: 'rezsfx'},
  coinFlip: {name: 'Búng đồng xu đồng', category: 'chime-animal', creditId: 'rezsfx'},
  diceRoll: {name: 'Tung xúc xắc gỗ', category: 'chime-animal', creditId: 'rezsfx'},

  // Giấy & Đóng gói
  paperTear: {name: 'Xé giấy giòn', category: 'paper', creditId: 'free-sfx'},
  paperRustle: {name: 'Sột soạt giấy kraft', category: 'paper', creditId: 'free-sfx'},
  paperFold: {name: 'Gấp nếp giấy Origami', category: 'paper', creditId: 'free-sfx'},
  paperCrinkle1: {name: 'Vò nhàu giấy #1', category: 'paper', creditId: 'free-sfx'},
  paperCrinkle2: {name: 'Vò nhàu giấy #2', category: 'paper', creditId: 'free-sfx'},
  paperRoll: {name: 'Kéo cuộn giấy vệ sinh', category: 'paper', creditId: 'free-sfx'},
  paperFlick: {name: 'Búng tờ tiền polymer', category: 'paper', creditId: 'free-sfx'},
  tapePeel: {name: 'Bóc băng dính hộp quà', category: 'paper', creditId: 'free-sfx'},
  boxShake: {name: 'Lắc hộp mù Blind Box', category: 'paper', creditId: 'free-sfx'},

  // Môi trường (Loop)
  ambRain: {name: 'Mưa rơi đều trên mái (Loop)', category: 'ambient', creditId: 'moodist'},
  ambFire: {name: 'Lửa trại tí tách ấm áp (Loop)', category: 'ambient', creditId: 'moodist'},
  ambWaves: {name: 'Sóng biển đêm rì rào (Loop)', category: 'ambient', creditId: 'moodist'},
  ambNight: {name: 'Đêm yên tĩnh dế kêu (Loop)', category: 'ambient', creditId: 'moodist'},
  ambChimes: {name: 'Chuông gió thổi nhẹ (Loop)', category: 'ambient', creditId: 'moodist'},
};

const GAME_SFX_ENTRIES: ReadonlyArray<{effect: SoundEffect | 'combo-note'; name: string}> = [
  {effect: 'click', name: 'Nhấn nút (Click)'},
  {effect: 'pop', name: 'Nổ bong bóng (Pop)'},
  {effect: 'combo', name: 'Chuỗi điểm (Combo)'},
  {effect: 'combo-note', name: 'Nốt ngũ cung thăng bậc'},
  {effect: 'error', name: 'Báo lỗi / Va chạm nhẹ'},
  {effect: 'win', name: 'Chiến thắng màn chơi'},
  {effect: 'tick', name: 'Đồng hồ đếm nhịp'},
  {effect: 'merge', name: 'Ghép ô 2048'},
  {effect: 'eat', name: 'Ăn mồi / Thu thập'},
  {effect: 'jump', name: 'Nhảy lên'},
  {effect: 'land', name: 'Tiếp đất'},
  {effect: 'coin', name: 'Nhận xu thưởng'},
  {effect: 'impact', name: 'Va chạm vật lý mạnh'},
  {effect: 'shatter', name: 'Vỡ khối / Nổ gạch'},
  {effect: 'levelup', name: 'Lên cấp độ mới'},
  {effect: 'whoosh', name: 'Lướt gió nhanh'},
  {effect: 'bonk', name: 'Cốc nhẹ hài hước (Bonk)'},
  {effect: 'sparkle', name: 'Tia sáng lấp lánh'},
];

const BGM_THEME_ENTRIES: ReadonlyArray<{theme: BgmThemeId; name: string}> = [
  {theme: 'vo-tri', name: 'Nhạc nền Vô Tri (Đô trưởng vui nhộn)'},
  {theme: 'arcade', name: 'Nhạc nền Phản Xạ (126 BPM sôi động)'},
  {theme: 'puzzle', name: 'Nhạc nền Trí Tuệ (Rhodes thư giãn)'},
  {theme: 'lucky', name: 'Nhạc nền May Rủi (Carnival tung tăng)'},
  {theme: 'versus', name: 'Nhạc nền Đối Kháng 2–4P (128 BPM)'},
  {theme: 'classroom', name: 'Nhạc nền Lớp Học (Marimba tươi sáng)'},
  {theme: 'asmr', name: 'Nhạc nền ASMR (Ambient dịu nhẹ)'},
  {theme: 'studio', name: 'Nhạc nền Tools Vô Tri (Lo-fi chill)'},
];

const CATEGORY_LABEL_MAP = new Map(SOUND_CATEGORIES.map((c) => [c.key, c.label]));

export const SOUND_LIBRARY_ENTRIES: SoundEntry[] = [
  ...(Object.keys(ASMR_SAMPLE_URLS) as SampleKey[]).map((sampleKey): SoundEntry => {
    const meta = ASMR_METADATA[sampleKey];
    const kind = meta.category === 'ambient' ? 'ambient' : 'asmr';
    return {
      id: `mp3-${sampleKey}`,
      kind,
      sampleKey,
      name: meta.name,
      codeLabel: ASMR_SAMPLE_URLS[sampleKey],
      category: meta.category,
      categoryLabel: CATEGORY_LABEL_MAP.get(meta.category) ?? meta.category,
      creditId: meta.creditId,
    };
  }),
  ...GAME_SFX_ENTRIES.map(
    ({effect, name}): SoundEntry => ({
      id: `sfx-${effect}`,
      kind: 'sfx',
      sfxEffect: effect,
      name,
      codeLabel: `synth:${effect}`,
      category: 'game-sfx',
      categoryLabel: CATEGORY_LABEL_MAP.get('game-sfx') ?? 'Hiệu ứng Game',
      creditId: 'internal',
    }),
  ),
  ...BGM_THEME_ENTRIES.map(
    ({theme, name}): SoundEntry => ({
      id: `bgm-${theme}`,
      kind: 'bgm',
      bgmTheme: theme,
      name,
      codeLabel: `bgm:${theme}`,
      category: 'bgm',
      categoryLabel: CATEGORY_LABEL_MAP.get('bgm') ?? 'Nhạc nền Game',
      creditId: 'internal',
    }),
  ),
];
