import type {GameMeta} from '../types';

export const SEARCH_SIMILARITY_THRESHOLD = 0.8;

/**
 * Vietnamese-friendly search normalization:
 * - Lowercases text
 * - Strips combining diacritics (accent-insensitive)
 * - Maps đ/Đ to d
 * - Collapses whitespace
 */
export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips all spaces after accent normalization so queries like "duavit" or "vongquay"
 * match "Đua Vịt" and "Vòng Quay", and "flash card" matches "Flashcard".
 */
export function compactSearchText(input: string): string {
  return normalizeSearchText(input).replace(/\s+/g, '');
}

/**
 * Strips spaces and ID separators (- _ . : /) so queries like "vn02", "vn 02",
 * "m044", or "clsfishing" match game IDs cleanly.
 */
export function compactIdText(input: string): string {
  return normalizeSearchText(input).replace(/[\s\-_.:/]+/g, '');
}

function tokenizeWords(normText: string): string[] {
  return normText.match(/[a-z0-9]+/g) ?? [];
}

function sortedChars(word: string): string {
  return word.split('').sort().join('');
}

const SPACE_MASK_BIT = 1 << 26;

function computeCharMask(str: string): [number, number] {
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c >= 97 && c <= 122) {
      lo |= 1 << (c - 97);
    } else if (c >= 48 && c <= 57) {
      hi |= 1 << (c - 48);
    } else if (c === 32) {
      lo |= SPACE_MASK_BIT;
    } else {
      hi |= 1 << (10 + (c % 21));
    }
  }
  return [lo, hi];
}

function popcount32(x: number): number {
  let v = x - ((x >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

function exceedsCharMaskBound(
  aLo: number,
  aHi: number,
  bLo: number,
  bHi: number,
  maxDist: number,
): boolean {
  const missA = popcount32(aLo & ~bLo) + popcount32(aHi & ~bHi);
  if (missA > maxDist) return true;
  const missB = popcount32(bLo & ~aLo) + popcount32(bHi & ~aHi);
  return missB > maxDist;
}

export interface PreparedField {
  raw: string;
  norm: string;
  compact: string;
  compactLo: number;
  compactHi: number;
  normLo: number;
  normHi: number;
  tokens: string[];
  tokenLo: Uint32Array;
  tokenHi: Uint32Array;
  tokenLen: Uint16Array;
  tokenSorted3: Array<string | undefined>;
  idCompact: string;
  idSegments: string[];
}

const PREPARED_TEXT_CACHE = new Map<string, PreparedField>();
const MAX_TEXT_CACHE_SIZE = 16000;

const EMPTY_U32 = new Uint32Array(0);
const EMPTY_U16 = new Uint16Array(0);

const EMPTY_PREPARED_FIELD: PreparedField = {
  raw: '',
  norm: '',
  compact: '',
  compactLo: 0,
  compactHi: 0,
  normLo: 0,
  normHi: 0,
  tokens: [],
  tokenLo: EMPTY_U32,
  tokenHi: EMPTY_U32,
  tokenLen: EMPTY_U16,
  tokenSorted3: [],
  idCompact: '',
  idSegments: [],
};

export function prepareSearchField(raw: string, includeIdInfo = false): PreparedField {
  if (!raw) return EMPTY_PREPARED_FIELD;
  let cached = PREPARED_TEXT_CACHE.get(raw);
  if (cached) {
    if (includeIdInfo && !cached.idCompact && cached.norm) {
      cached.idCompact = cached.norm.replace(/[\s\-_.:/]+/g, '');
      cached.idSegments = cached.norm.split(/[\s\-_.:/]+/).filter(Boolean);
    }
    return cached;
  }

  const norm = normalizeSearchText(raw);
  if (!norm) {
    if (PREPARED_TEXT_CACHE.size >= MAX_TEXT_CACHE_SIZE) {
      PREPARED_TEXT_CACHE.clear();
    }
    PREPARED_TEXT_CACHE.set(raw, EMPTY_PREPARED_FIELD);
    return EMPTY_PREPARED_FIELD;
  }

  const compact = norm.replace(/\s+/g, '');
  const [normLo, normHi] = computeCharMask(norm);
  const [compactLo, compactHi] = computeCharMask(compact);
  const tokens = tokenizeWords(norm);
  const tokenCount = tokens.length;
  const tokenLo = new Uint32Array(tokenCount);
  const tokenHi = new Uint32Array(tokenCount);
  const tokenLen = new Uint16Array(tokenCount);
  const tokenSorted3 = new Array<string | undefined>(tokenCount);

  for (let i = 0; i < tokenCount; i++) {
    const t = tokens[i];
    const [tLo, tHi] = computeCharMask(t);
    tokenLo[i] = tLo;
    tokenHi[i] = tHi;
    tokenLen[i] = t.length;
    if (t.length === 3) {
      tokenSorted3[i] = sortedChars(t);
    }
  }

  cached = {
    raw,
    norm,
    compact,
    compactLo,
    compactHi,
    normLo,
    normHi,
    tokens,
    tokenLo,
    tokenHi,
    tokenLen,
    tokenSorted3,
    idCompact: includeIdInfo ? norm.replace(/[\s\-_.:/]+/g, '') : '',
    idSegments: includeIdInfo ? norm.split(/[\s\-_.:/]+/).filter(Boolean) : [],
  };

  if (PREPARED_TEXT_CACHE.size >= MAX_TEXT_CACHE_SIZE) {
    PREPARED_TEXT_CACHE.clear();
  }
  PREPARED_TEXT_CACHE.set(raw, cached);
  return cached;
}

/**
 * Semantic synonym groups (already normalized: lowercase, unaccented, đ -> d).
 * Searching any term in a group also matches games described with any equivalent term.
 */
const SYNONYM_GROUPS: ReadonlyArray<ReadonlyArray<string>> = [
  ['tro choi', 'game', 'mini game', 'minigame'],
  ['o to', 'xe hoi', 'xe dua', 'dua xe', 'lai xe', 'xe tai', 'racing', 'drift', 'driving', 'kart'],
  ['xe may', 'mo to', 'motorbike'],
  ['may bay', 'phi co', 'phi thuyen', 'tau vu tru', 'lai may bay', 'airplane', 'flight', 'spaceship'],
  ['ban sung', 'ban tia', 'dau sung', 'khau sung', 'shooter', 'shooting', 'sniper', 'fps'],
  ['thay ma', 'xac song', 'zombie'],
  ['ma quai', 'kinh di', 'rung ron', 'ngoi nha ma', 'ghost', 'horror', 'scary'],
  ['xep hinh', 'tri tue', 'giai do', 'do vui', 'tu duy', 'logic', 'puzzle', 'brain'],
  ['xep gach', 'xep khoi', 'tetris', 'block'],
  ['ghi nho', 'tri nho', 'lat the', 'lat hinh', 'memory', 'flashcard', 'the nho'],
  ['tu vung', 'doan tu', 'doan chu', 'tim tu', 'ghep chu', 'ghep tu', 'wordle', 'anagram'],
  ['toan hoc', 'so hoc', 'tinh toan', 'con so', 'math'],
  ['phan xa', 'nhanh tay', 'toc do', 'reaction', 'reflex'],
  ['bam nut', 'an nut', 'nhan lien tuc', 'bam nhanh', 'clicker'],
  ['xa stress', 'giam cang thang', 'thu gian', 'asmr', 'giai toa', 'relax', 'chill', 'zen'],
  ['cat xien', 'got bo', 'thai lat', 'slice'],
  ['don dep', 've sinh', 'lau chui', 'rua sach', 'tam rua', 'xit rua', 'clean', 'wash'],
  ['xa phong', 'xa bong', 'soap'],
  ['bop mem', 'slime', 'squishy', 'pop it', 'bong bong', 'fidget'],
  ['am nhac', 'nhac cu', 'giai dieu', 'piano', 'guitar', 'music', 'rhythm'],
  ['ve tranh', 'tap ve', 'to mau', 'mau sac', 'paint', 'drawing', 'color'],
  ['lam dep', 'trang diem', 'thoi trang', 'phoi do', 'mac do', 'makeup', 'fashion', 'salon'],
  ['nau an', 'lam banh', 'nha bep', 'mon an', 'do an', 'quan an', 'nha hang', 'cooking', 'kitchen', 'chef'],
  ['nong trai', 'trong trot', 'trong cay', 'vuon cay', 'farm', 'garden'],
  ['xay dung', 'thanh pho', 'minecraft', 'khoi vuong', 'voxel', 'build', 'city', 'craft'],
  ['chien dau', 'danh nhau', 'doi khang', 'dau truong', 'vo thuat', 'boxing', 'fight', 'battle', 'arena', 'duel'],
  ['phong thu', 'thu thanh', 'bao ve', 'defense', 'tower defense'],
  ['vuot chuong ngai', 'chay nhay', 'parkour', 'runner'],
  ['bong da', 'da banh', 'da bong', 'soccer', 'football'],
  ['bong ro', 'nem ro', 'basketball'],
  ['bong ban', 'ping pong', 'table tennis'],
  ['bi a', 'bida', 'billiard'],
  ['co vua', 'chess'],
  ['co caro', 'caro', 'tic tac toe', 'gomoku'],
  ['co dam', 'checkers'],
  ['mat chuoc', 'mahjong'],
  ['xep bai', 'danh bai', 'bo bai', 'solitaire'],
  ['ban bong', 'ban bi', 'bubble shooter'],
  ['cau ca', 'vot ca', 'fishing'],
  ['may rui', 'ngau nhien', 'hen xui', 'do den', 'lucky', 'random'],
  ['vong quay', 'quay so', 'chiec non', 'wheel'],
  ['xuc xac', 'xi ngau', 'tung xuc xac', 'do xuc xac', 'dice'],
  ['boc tham', 'rut tham', 'chon ten', 'chia nhom', 'chia doi', 'picker'],
  ['hop mu', 'blind box', 'hop bi an', 'qua bi an', 'mo hop'],
  ['2 nguoi', 'hai nguoi', 'choi chung', '2p', 'co-op', 'hop tac'],
  ['4 nguoi', 'bon nguoi', '4p', 'party', 'nhom ban'],
  ['lop hoc', 'giao vien', 'hoc sinh', 'bai tap', 'on tap', 'kiem tra', 'classroom', 'student', 'teacher', 'quiz'],
  ['con meo', 'meo con', 'hoang thuong', 'kitten', 'kitty'],
  ['con cho', 'chu cho', 'cun con', 'corgi', 'puppy'],
  ['con vit', 'vit con', 'duck'],
  ['con heo', 'con lon', 'tam heo', 'tam lon', 'heo bun', 'lon bun', 'pig'],
  ['con ran', 'ran san moi', 'snake'],
  ['khung long', 'dino', 'dinosaur'],
  ['con chim', 'chim bay', 'bird', 'flappy'],
  ['lua va nuoc', 'fireboy', 'watergirl', 'fire and water'],
  ['van phong', 'cong so', 'di lam', 'deadline', 'office'],
  ['dem tien', 'tien bac', 'tien te', 'money', 'cash'],
  ['quat may', 'quat ban', 'quat dien', 'quat mat', 'electric fan'],
  ['dieu hoa', 'may lanh', 'air conditioner'],
  ['3d', 'do hoa 3d', 'khong gian 3d'],
  ['chuyen doi', 'doi duoi', 'doi dinh dang', 'chuyen file', 'chuyen tep', 'convert', 'converter'],
  ['cham mau', 'lay mau', 'hut mau', 'ma mau', 'bang mau', 'phoi mau', 'pick color', 'color picker', 'eyedropper', 'palette'],
  ['xoa nen', 'tach nen', 'xoa phong', 'tach phong', 'trong suot', 'remove background', 'remove bg', 'removebg'],
  ['cong cu', 'tien ich', 'bo cong cu', 'tool', 'tools'],
];

export interface SynonymTarget {
  phrase: string;
  compact: string;
}

interface PreparedSynonymKey {
  key: string;
  len: number;
  lo: number;
  hi: number;
  tokens: string[];
  peers: SynonymTarget[];
}

const SYNONYM_MAP = new Map<string, SynonymTarget[]>();
const PREPARED_SYNONYM_KEYS: PreparedSynonymKey[] = [];

const SYNONYM_TARGET_CACHE = new Map<string, SynonymTarget>();
function getSynonymTarget(phrase: string): SynonymTarget {
  let cached = SYNONYM_TARGET_CACHE.get(phrase);
  if (!cached) {
    cached = {phrase, compact: phrase.replace(/\s+/g, '')};
    SYNONYM_TARGET_CACHE.set(phrase, cached);
  }
  return cached;
}

for (const group of SYNONYM_GROUPS) {
  const unique = Array.from(new Set(group.map((item) => normalizeSearchText(item)).filter(Boolean)));
  for (const term of unique) {
    const existing = SYNONYM_MAP.get(term) ?? [];
    for (const peer of unique) {
      if (peer !== term && !existing.some((t) => t.phrase === peer)) {
        existing.push(getSynonymTarget(peer));
      }
    }
    const isNew = !SYNONYM_MAP.has(term);
    SYNONYM_MAP.set(term, existing);
    if (isNew && term.length >= 5) {
      const [lo, hi] = computeCharMask(term);
      PREPARED_SYNONYM_KEYS.push({
        key: term,
        len: term.length,
        lo,
        hi,
        tokens: tokenizeWords(term),
        peers: existing,
      });
    }
  }
}

// Preallocate 3 rolling rows for Damerau-Levenshtein to eliminate per-call heap allocations.
let dpCapacity = 128;
let dpPrev2 = new Int32Array(dpCapacity);
let dpPrev1 = new Int32Array(dpCapacity);
let dpCurr = new Int32Array(dpCapacity);

function ensureDpCapacity(needed: number): void {
  if (needed <= dpCapacity) return;
  while (dpCapacity < needed) dpCapacity *= 2;
  dpPrev2 = new Int32Array(dpCapacity);
  dpPrev1 = new Int32Array(dpCapacity);
  dpCurr = new Int32Array(dpCapacity);
}

/**
 * Computes Optimal String Alignment (Damerau-Levenshtein) distance with an early cutoff
 * when `maxDist` is exceeded so 80% similarity filtering stays fast across large catalogs.
 */
function damerauLevenshteinBounded(a: string, b: string, maxDist: number): number {
  const m = a.length;
  const n = b.length;
  if (a === b) return 0;
  if (Math.abs(m - n) > maxDist) return maxDist + 1;
  if (m === 0) return n;
  if (n === 0) return m;

  ensureDpCapacity(n + 1);

  for (let j = 0; j <= n; j++) {
    dpPrev1[j] = j;
  }

  let prevAi = 0;
  for (let i = 1; i <= m; i++) {
    dpCurr[0] = i;
    let rowMin = i;
    const ai = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const bj = b.charCodeAt(j - 1);
      const cost = ai === bj ? 0 : 1;
      let val = dpPrev1[j] + 1;
      const ins = dpCurr[j - 1] + 1;
      if (ins < val) val = ins;
      const sub = dpPrev1[j - 1] + cost;
      if (sub < val) val = sub;
      if (i > 1 && j > 1 && ai === b.charCodeAt(j - 2) && prevAi === bj) {
        const trans = dpPrev2[j - 2] + 1;
        if (trans < val) val = trans;
      }
      dpCurr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) {
      return maxDist + 1;
    }
    prevAi = ai;
    const tmp = dpPrev2;
    dpPrev2 = dpPrev1;
    dpPrev1 = dpCurr;
    dpCurr = tmp;
  }
  return dpPrev1[n];
}

/**
 * Returns normalized string similarity in [0, 1] using Damerau-Levenshtein distance.
 */
export function computeStringSimilarity(rawA: string, rawB: string): number {
  const a = normalizeSearchText(rawA);
  const b = normalizeSearchText(rawB);
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  if (a === b) return 1;

  const maxLen = Math.max(a.length, b.length);
  const maxDist = Math.floor(maxLen * (1 - SEARCH_SIMILARITY_THRESHOLD) + 1e-9);
  if (maxDist <= 0) {
    return 0;
  }
  if (Math.abs(a.length - b.length) > maxDist) return 0;
  const [aLo, aHi] = computeCharMask(a);
  const [bLo, bHi] = computeCharMask(b);
  if (exceedsCharMaskBound(aLo, aHi, bLo, bHi, maxDist)) return 0;
  const dist = damerauLevenshteinBounded(a, b, maxDist);
  if (dist > maxDist) return 0;
  return 1 - dist / maxLen;
}

function similarityNormalized(
  a: string,
  b: string,
  aLo?: number,
  aHi?: number,
  bLo?: number,
  bHi?: number,
): number {
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const maxDist = Math.floor(maxLen * (1 - SEARCH_SIMILARITY_THRESHOLD) + 1e-9);
  if (maxDist <= 0) return 0;
  if (Math.abs(a.length - b.length) > maxDist) return 0;

  if (aLo !== undefined && aHi !== undefined && bLo !== undefined && bHi !== undefined) {
    if (exceedsCharMaskBound(aLo, aHi, bLo, bHi, maxDist)) return 0;
  } else {
    const [la, ha] = computeCharMask(a);
    const [lb, hb] = computeCharMask(b);
    if (exceedsCharMaskBound(la, ha, lb, hb, maxDist)) return 0;
  }

  const dist = damerauLevenshteinBounded(a, b, maxDist);
  if (dist > maxDist) return 0;
  return 1 - dist / maxLen;
}

function containsWholePhrase(normText: string, normPhrase: string): boolean {
  if (!normPhrase || !normText) return false;
  let idx = normText.indexOf(normPhrase);
  while (idx !== -1) {
    const before = idx === 0 ? ' ' : normText[idx - 1];
    const afterIdx = idx + normPhrase.length;
    const after = afterIdx >= normText.length ? ' ' : normText[afterIdx];
    const beforeOk = !/[a-z0-9]/.test(before);
    const afterOk = !/[a-z0-9]/.test(after);
    if (beforeOk && afterOk) return true;
    idx = normText.indexOf(normPhrase, idx + 1);
  }
  return false;
}

function passesTwoShortWordGuard(
  aTokens: ReadonlyArray<string>,
  bTokens: ReadonlyArray<string>,
  compactALen: number,
): boolean {
  if (aTokens.length === 2 && bTokens.length === 2 && compactALen <= 6) {
    for (let ti = 0; ti < 2; ti++) {
      const qt = aTokens[ti];
      const ft = bTokens[ti];
      if (qt !== ft && qt.length <= 3 && ft.length <= 3 && sortedChars(qt) !== sortedChars(ft)) {
        return false;
      }
    }
  }
  return true;
}

function getFuzzySynonymTargets(
  normQuery: string,
  qLo: number,
  qHi: number,
  qTokens: ReadonlyArray<string>,
  compactQLen: number,
): SynonymTarget[] {
  const direct = SYNONYM_MAP.get(normQuery);
  if (direct) return direct;

  if (normQuery.length < 5) return [];
  const collected: SynonymTarget[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < PREPARED_SYNONYM_KEYS.length; i++) {
    const entry = PREPARED_SYNONYM_KEYS[i];
    const maxLen = Math.max(normQuery.length, entry.len);
    const maxDist = Math.floor(maxLen * (1 - SEARCH_SIMILARITY_THRESHOLD) + 1e-9);
    if (maxDist <= 0 || Math.abs(normQuery.length - entry.len) > maxDist) continue;
    if (exceedsCharMaskBound(qLo, qHi, entry.lo, entry.hi, maxDist)) continue;

    const sim = similarityNormalized(normQuery, entry.key, qLo, qHi, entry.lo, entry.hi);
    if (sim >= SEARCH_SIMILARITY_THRESHOLD && passesTwoShortWordGuard(qTokens, entry.tokens, compactQLen)) {
      for (const peer of entry.peers) {
        if (!seen.has(peer.phrase)) {
          seen.add(peer.phrase);
          collected.push(peer);
        }
      }
      if (!seen.has(entry.key)) {
        seen.add(entry.key);
        collected.push(getSynonymTarget(entry.key));
      }
    }
  }
  return collected;
}

interface PreparedSubPhrase {
  start: number;
  len: number;
  end: number;
  phrase: string;
  synonyms: SynonymTarget[];
}

export interface PreparedQuery {
  raw: string;
  norm: string;
  compact: string;
  idQuery: string;
  hasSpace: boolean;
  idLooksLikeCode: boolean;
  normLo: number;
  normHi: number;
  compactLo: number;
  compactHi: number;
  minPhraseLen: number;
  maxPhraseLen: number;
  minCompactLen: number;
  maxCompactLen: number;
  qTokens: string[];
  tokenLo: Uint32Array;
  tokenHi: Uint32Array;
  tokenSorted3: Array<string | undefined>;
  phraseSynonyms: SynonymTarget[];
  subPhrases: PreparedSubPhrase[];
}

const PREPARED_QUERY_CACHE = new Map<string, PreparedQuery>();

export function prepareSearchQuery(query: string): PreparedQuery {
  const cached = PREPARED_QUERY_CACHE.get(query);
  if (cached) return cached;

  const pf = prepareSearchField(query, true);
  const norm = pf.norm;
  const compact = pf.compact;
  const idQuery = pf.idCompact;
  const qTokens = pf.tokens;
  const k = qTokens.length;

  const minPhraseLen = norm.length - Math.floor(norm.length * (1 - SEARCH_SIMILARITY_THRESHOLD) + 1e-9);
  const maxPhraseLen = Math.floor(norm.length / SEARCH_SIMILARITY_THRESHOLD + 1e-9);
  const minCompactLen = compact.length - Math.floor(compact.length * (1 - SEARCH_SIMILARITY_THRESHOLD) + 1e-9);
  const maxCompactLen = Math.floor(compact.length / SEARCH_SIMILARITY_THRESHOLD + 1e-9);

  const phraseSynonyms = norm
    ? getFuzzySynonymTargets(norm, pf.normLo, pf.normHi, qTokens, compact.length)
    : [];

  const subPhrases: PreparedSubPhrase[] = [];
  if (k >= 3) {
    for (let len = Math.min(3, k); len >= 2; len--) {
      for (let start = 0; start <= k - len; start++) {
        const subTokens = qTokens.slice(start, start + len);
        const subPhrase = subTokens.join(' ');
        const [sLo, sHi] = computeCharMask(subPhrase);
        const subCompactLen = subPhrase.length - (len - 1);
        subPhrases.push({
          start,
          len,
          end: start + len,
          phrase: subPhrase,
          synonyms: getFuzzySynonymTargets(subPhrase, sLo, sHi, subTokens, subCompactLen),
        });
      }
    }
  }

  const prepared: PreparedQuery = {
    raw: query,
    norm,
    compact,
    idQuery,
    hasSpace: norm.includes(' '),
    idLooksLikeCode: idQuery.length > 0 && (/\d/.test(idQuery) || idQuery.length >= 5),
    normLo: pf.normLo,
    normHi: pf.normHi,
    compactLo: pf.compactLo,
    compactHi: pf.compactHi,
    minPhraseLen,
    maxPhraseLen,
    minCompactLen,
    maxCompactLen,
    qTokens,
    tokenLo: pf.tokenLo,
    tokenHi: pf.tokenHi,
    tokenSorted3: pf.tokenSorted3,
    phraseSynonyms,
    subPhrases,
  };

  if (PREPARED_QUERY_CACHE.size >= 128) {
    PREPARED_QUERY_CACHE.clear();
  }
  PREPARED_QUERY_CACHE.set(query, prepared);
  return prepared;
}

function scoreTokensInFieldPrepared(
  pq: PreparedQuery,
  ff: PreparedField,
): number {
  const fTokens = ff.tokens;
  const fCount = fTokens.length;
  if (fCount === 0) return 0;

  const qTokens = pq.qTokens;
  const k = qTokens.length;
  const minRequiredTotal = k * SEARCH_SIMILARITY_THRESHOLD - 1e-9;

  // Reusable small bitmask for up to 31 used indices, fallback Set for longer fields.
  let usedBitmask = 0;
  let usedSet: Set<number> | null = fCount > 31 ? new Set<number>() : null;
  let totalScore = 0;

  for (let qi = 0; qi < k; qi++) {
    const qt = qTokens[qi];
    const qLen = qt.length;
    const qLo = pq.tokenLo[qi];
    const qHi = pq.tokenHi[qi];
    const qSorted3 = pq.tokenSorted3[qi];
    let bestTokScore = 0;
    let bestTokIdx = -1;

    for (let ti = 0; ti < fCount; ti++) {
      if (usedSet ? usedSet.has(ti) : (usedBitmask & (1 << ti)) !== 0) continue;
      const ft = fTokens[ti];
      if (ft === qt) {
        bestTokScore = 1;
        bestTokIdx = ti;
        break;
      }
      if (qLen === 3 && ff.tokenLen[ti] === 3 && qSorted3 === ff.tokenSorted3[ti]) {
        bestTokScore = 0.86;
        bestTokIdx = ti;
        continue;
      }
      if (qLen >= 5 && ff.tokenLen[ti] >= 5) {
        const sim = similarityNormalized(qt, ft, qLo, qHi, ff.tokenLo[ti], ff.tokenHi[ti]);
        if (sim >= SEARCH_SIMILARITY_THRESHOLD && sim > bestTokScore) {
          bestTokScore = sim;
          bestTokIdx = ti;
        }
      }
    }

    if (bestTokIdx !== -1) {
      if (usedSet) usedSet.add(bestTokIdx);
      else usedBitmask |= 1 << bestTokIdx;
    }
    totalScore += bestTokScore;

    // Lossless early bailout: even if all remaining tokens score 1.0, average cannot reach 0.8.
    if (totalScore + (k - 1 - qi) < minRequiredTotal) {
      return 0;
    }
  }

  return totalScore / k;
}

export function computePreparedMatchScore(
  pq: PreparedQuery,
  preparedFields: ReadonlyArray<PreparedField>,
  joinedCorpus?: string,
  joinedCompact?: string,
  firstFieldIsId = true,
): number {
  const normQuery = pq.norm;
  if (!normQuery) return 1;
  const compactQuery = pq.compact;
  const idQuery = pq.idQuery;

  const exactWholeWord = pq.hasSpace || normQuery.length <= 3;

  let hasAnyNonEmpty = false;
  let bestScore = 0;

  // Step 0: Exact phrase, compact, and ID checks (single pass over pre-normalized fields)
  for (let i = 0; i < preparedFields.length; i++) {
    const ff = preparedFields[i];
    const nf = ff.norm;
    if (!nf) continue;
    hasAnyNonEmpty = true;

    const exactMatch = exactWholeWord
      ? containsWholePhrase(nf, normQuery)
      : nf.includes(normQuery);
    if (exactMatch) return 1;

    if (compactQuery.length >= 5 && ff.compact.includes(compactQuery)) {
      bestScore = Math.max(bestScore, 0.99);
    }

    if (firstFieldIsId && idQuery && i === 0) {
      let idCompact = ff.idCompact;
      let idSegments = ff.idSegments;
      if (!idCompact) {
        idCompact = nf.replace(/[\s\-_.:/]+/g, '');
        idSegments = nf.split(/[\s\-_.:/]+/).filter(Boolean);
        ff.idCompact = idCompact;
        ff.idSegments = idSegments;
      }
      const segmentStartsWith =
        !pq.hasSpace &&
        idSegments.some((seg) => seg.startsWith(idQuery));
      if ((pq.idLooksLikeCode && idCompact.includes(idQuery)) || segmentStartsWith) {
        bestScore = Math.max(bestScore, 0.99);
      }
    }
  }

  if (!hasAnyNonEmpty) return 0;
  if (bestScore >= 0.99) return bestScore;

  let corpus = joinedCorpus;
  if (corpus === undefined) {
    const parts: string[] = [];
    for (let i = 0; i < preparedFields.length; i++) {
      if (preparedFields[i].norm) parts.push(preparedFields[i].norm);
    }
    corpus = parts.join(' ');
  }

  let corpusCompact = joinedCompact;
  if (corpusCompact === undefined) {
    corpusCompact = corpus.replace(/\s+/g, '');
  }

  // 1) Whole-phrase synonym matching (precomputed on PreparedQuery)
  const phraseSynonyms = pq.phraseSynonyms;
  for (let i = 0; i < phraseSynonyms.length; i++) {
    const syn = phraseSynonyms[i];
    if (containsWholePhrase(corpus, syn.phrase)) {
      bestScore = Math.max(bestScore, 0.92);
    } else if (syn.compact.length >= 6 && corpusCompact.includes(syn.compact)) {
      bestScore = Math.max(bestScore, 0.9);
    }
  }

  // 2) Sliding word-window, compact 80% fuzzy, and same-field token matching
  const qTokens = pq.qTokens;
  const k = qTokens.length;

  for (let fi = 0; fi < preparedFields.length; fi++) {
    const ff = preparedFields[fi];
    if (!ff.norm) continue;
    const fTokens = ff.tokens;
    const fLen = fTokens.length;
    if (fLen === 0) continue;

    if (k === 1) {
      if (compactQuery.length >= 5) {
        if (ff.compact.length >= 5) {
          const compactSim = similarityNormalized(
            compactQuery,
            ff.compact,
            pq.compactLo,
            pq.compactHi,
            ff.compactLo,
            ff.compactHi,
          );
          if (compactSim >= SEARCH_SIMILARITY_THRESHOLD) {
            bestScore = Math.max(bestScore, compactSim * 0.96);
          }
        }
        for (let ti = 0; ti < fLen; ti++) {
          if (ff.tokenLen[ti] < 4) continue;
          const sim = similarityNormalized(
            compactQuery,
            fTokens[ti],
            pq.compactLo,
            pq.compactHi,
            ff.tokenLo[ti],
            ff.tokenHi[ti],
          );
          if (sim >= SEARCH_SIMILARITY_THRESHOLD) {
            bestScore = Math.max(bestScore, sim * 0.95);
          }
        }
      }
    } else {
      const windowSizes = k >= 3 ? [k, k - 1, k + 1] : [k, k + 1];
      for (let wi = 0; wi < windowSizes.length; wi++) {
        const winSize = windowSizes[wi];
        if (winSize < 1 || fLen < winSize) continue;

        for (let start = 0; start <= fLen - winSize; start++) {
          let wCompactLen = 0;
          let wLo = 0;
          let wHi = 0;
          for (let p = start; p < start + winSize; p++) {
            wCompactLen += ff.tokenLen[p];
            wLo |= ff.tokenLo[p];
            wHi |= ff.tokenHi[p];
          }
          const wPhraseLen = wCompactLen + (winSize - 1);
          const wPhraseLo = winSize > 1 ? (wLo | SPACE_MASK_BIT) : wLo;

          if (wPhraseLen >= pq.minPhraseLen && wPhraseLen <= pq.maxPhraseLen) {
            const maxLen = Math.max(normQuery.length, wPhraseLen);
            const maxDist = Math.floor(maxLen * (1 - SEARCH_SIMILARITY_THRESHOLD) + 1e-9);
            if (
              maxDist > 0 &&
              !exceedsCharMaskBound(pq.normLo, pq.normHi, wPhraseLo, wHi, maxDist)
            ) {
              const slice = fTokens.slice(start, start + winSize);
              if (passesTwoShortWordGuard(qTokens, slice, compactQuery.length)) {
                const windowPhrase = slice.join(' ');
                const phraseSim = similarityNormalized(
                  normQuery,
                  windowPhrase,
                  pq.normLo,
                  pq.normHi,
                  wPhraseLo,
                  wHi,
                );
                if (phraseSim >= SEARCH_SIMILARITY_THRESHOLD) {
                  bestScore = Math.max(bestScore, phraseSim * 0.97);
                }
              }
            }
          }

          if (
            compactQuery.length >= 6 &&
            wCompactLen >= pq.minCompactLen &&
            wCompactLen <= pq.maxCompactLen
          ) {
            const maxLen = Math.max(compactQuery.length, wCompactLen);
            const maxDist = Math.floor(maxLen * (1 - SEARCH_SIMILARITY_THRESHOLD) + 1e-9);
            if (
              maxDist > 0 &&
              !exceedsCharMaskBound(pq.compactLo, pq.compactHi, wLo, wHi, maxDist)
            ) {
              const windowCompact = fTokens.slice(start, start + winSize).join('');
              const compactSim = similarityNormalized(
                compactQuery,
                windowCompact,
                pq.compactLo,
                pq.compactHi,
                wLo,
                wHi,
              );
              if (compactSim >= SEARCH_SIMILARITY_THRESHOLD) {
                bestScore = Math.max(bestScore, compactSim * 0.95);
              }
            }
          }
        }
      }

      // Same-field bag-of-words + transposition/fuzzy match
      const sameFieldScore = scoreTokensInFieldPrepared(pq, ff);
      if (sameFieldScore >= SEARCH_SIMILARITY_THRESHOLD) {
        bestScore = Math.max(bestScore, Math.min(0.95, sameFieldScore));
      }
    }
  }

  // 3) Cross-field compound synonym & exact token matching for >= 3-word queries
  if (k >= 3) {
    const matchedQueryToken = new Array<boolean>(k).fill(false);
    const tokenScores = new Array<number>(k).fill(0);
    let currentSum = 0;

    for (let si = 0; si < pq.subPhrases.length; si++) {
      const sp = pq.subPhrases[si];
      let alreadyCovered = false;
      for (let p = sp.start; p < sp.end; p++) {
        if (matchedQueryToken[p]) {
          alreadyCovered = true;
          break;
        }
      }
      if (alreadyCovered) continue;

      let isExactSub = false;
      for (let fi = 0; fi < preparedFields.length; fi++) {
        const nf = preparedFields[fi].norm;
        if (nf && containsWholePhrase(nf, sp.phrase)) {
          isExactSub = true;
          break;
        }
      }

      let isSynSub = false;
      if (!isExactSub && sp.synonyms.length > 0) {
        for (let yi = 0; yi < sp.synonyms.length; yi++) {
          if (containsWholePhrase(corpus, sp.synonyms[yi].phrase)) {
            isSynSub = true;
            break;
          }
        }
      }

      if (isExactSub || isSynSub) {
        const subScore = isExactSub ? 1 : 0.92;
        for (let p = sp.start; p < sp.end; p++) {
          matchedQueryToken[p] = true;
          tokenScores[p] = subScore;
          currentSum += subScore;
        }
      }
    }

    const minRequiredTotal = k * SEARCH_SIMILARITY_THRESHOLD - 1e-9;

    // Count remaining uncovered query tokens before building corpus token lists
    let unmatchedCount = 0;
    for (let qi = 0; qi < k; qi++) {
      if (!matchedQueryToken[qi]) unmatchedCount++;
    }

    if (unmatchedCount === 0) {
      const avgTokenScore = currentSum / k;
      if (avgTokenScore >= SEARCH_SIMILARITY_THRESHOLD) {
        bestScore = Math.max(bestScore, Math.min(0.95, avgTokenScore));
      }
    } else if (currentSum + unmatchedCount >= minRequiredTotal) {
      // Flat list of field tokens across prepared fields (no re-regexing!)
      const corpusFields: Array<{ff: PreparedField; offset: number}> = [];
      let totalCorpusTokens = 0;
      for (let fi = 0; fi < preparedFields.length; fi++) {
        const ff = preparedFields[fi];
        if (ff.tokens.length > 0) {
          corpusFields.push({ff, offset: totalCorpusTokens});
          totalCorpusTokens += ff.tokens.length;
        }
      }

      const usedTokenIdx = new Set<number>();

      for (let qi = 0; qi < k; qi++) {
        if (matchedQueryToken[qi]) continue;
        const qt = qTokens[qi];
        const qLen = qt.length;
        const qLo = pq.tokenLo[qi];
        const qHi = pq.tokenHi[qi];

        let bestTokScore = 0;
        let bestTokIdx = -1;

        for (let ci = 0; ci < corpusFields.length; ci++) {
          const {ff, offset} = corpusFields[ci];
          const fTokens = ff.tokens;
          const fLen = fTokens.length;
          for (let ti = 0; ti < fLen; ti++) {
            const globalIdx = offset + ti;
            if (usedTokenIdx.has(globalIdx)) continue;
            const ct = fTokens[ti];
            if (ct === qt) {
              bestTokScore = 1;
              bestTokIdx = globalIdx;
              break;
            }
            if (qLen >= 5 && ff.tokenLen[ti] >= 5) {
              const sim = similarityNormalized(
                qt,
                ct,
                qLo,
                qHi,
                ff.tokenLo[ti],
                ff.tokenHi[ti],
              );
              if (sim >= SEARCH_SIMILARITY_THRESHOLD && sim > bestTokScore) {
                bestTokScore = sim;
                bestTokIdx = globalIdx;
              }
            }
          }
          if (bestTokScore === 1) break;
        }

        if (bestTokIdx !== -1) {
          usedTokenIdx.add(bestTokIdx);
        }
        tokenScores[qi] = bestTokScore;
        currentSum += bestTokScore;
        unmatchedCount--;

        if (currentSum + unmatchedCount < minRequiredTotal) {
          break;
        }
      }

      const avgTokenScore = currentSum / k;
      if (avgTokenScore >= SEARCH_SIMILARITY_THRESHOLD) {
        bestScore = Math.max(bestScore, Math.min(0.95, avgTokenScore));
      }
    }
  }

  return bestScore >= SEARCH_SIMILARITY_THRESHOLD ? bestScore : 0;
}

/**
 * Computes search relevance score in [0, 1] across a set of searchable fields.
 * Scores >= SEARCH_SIMILARITY_THRESHOLD (0.8) are considered valid matches:
 * - 1.0: exact phrase match
 * - 0.99: space-insensitive or ID match
 * - 0.90–0.98: whole-phrase synonym or high-similarity window match
 * - 0.80–0.89: >= 80% typo similarity or multi-word / synonym token match
 * - < 0.80 (returned as 0): not a match
 */
export function computeSearchMatchScore(
  query: string,
  fields: ReadonlyArray<string | undefined | null>,
): number {
  const pq = prepareSearchQuery(query);
  if (!pq.norm) return 1;

  let firstIsId = false;
  const preparedFields: PreparedField[] = [];
  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    if (!field) continue;
    if (i === 0) firstIsId = true;
    preparedFields.push(prepareSearchField(field, i === 0));
  }
  return computePreparedMatchScore(
    pq,
    preparedFields,
    undefined,
    undefined,
    firstIsId,
  );
}

/**
 * Returns true if the query matches any provided field (ID, title, description, tags)
 * with exact, accent-insensitive, space-insensitive, semantic synonym, or >= 80% fuzzy similarity.
 */
export function matchesSearchQuery(
  query: string,
  fields: ReadonlyArray<string | undefined | null>,
): boolean {
  return computeSearchMatchScore(query, fields) >= SEARCH_SIMILARITY_THRESHOLD;
}

/**
 * Returns matching tags from a game's tag list for a search query (exact, synonym, or >= 80% fuzzy).
 */
export function getMatchedTags(
  query: string,
  tags?: readonly string[],
  preparedQuery?: PreparedQuery,
): string[] {
  if (!tags || tags.length === 0) return [];
  const pq = preparedQuery ?? prepareSearchQuery(query);
  const normQuery = pq.norm;
  if (!normQuery) return [];
  const compactQuery = pq.compact;

  const exactMatches: string[] = [];
  const fuzzyOrSynMatches: string[] = [];
  const singleFieldArr: [PreparedField] = [EMPTY_PREPARED_FIELD];

  for (let i = 0; i < tags.length; i++) {
    const tag = tags[i];
    const pf = prepareSearchField(tag);
    if (!pf.norm) continue;
    if (
      pf.norm.includes(normQuery) ||
      (compactQuery.length > 0 && pf.compact.includes(compactQuery))
    ) {
      exactMatches.push(tag);
    } else {
      singleFieldArr[0] = pf;
      if (computePreparedMatchScore(pq, singleFieldArr, pf.norm, pf.compact, false) >= SEARCH_SIMILARITY_THRESHOLD) {
        fuzzyOrSynMatches.push(tag);
      }
    }
  }

  return exactMatches.length === 0
    ? fuzzyOrSynMatches
    : fuzzyOrSynMatches.length === 0
      ? exactMatches
      : [...exactMatches, ...fuzzyOrSynMatches];
}

interface PreparedGameRecord {
  game: GameMeta;
  idField: PreparedField;
  titleField: PreparedField;
  descField: PreparedField;
  tagFields: PreparedField[];
  allFields: PreparedField[];
  joinedCorpus: string;
  joinedCompact: string;
}

const PREPARED_GAME_CACHE = new WeakMap<GameMeta, PreparedGameRecord>();

function getPreparedGameRecord(game: GameMeta): PreparedGameRecord {
  const cached = PREPARED_GAME_CACHE.get(game);
  if (cached) return cached;

  const idField = prepareSearchField(game.id, true);
  const titleField = prepareSearchField(game.title);
  const descField = prepareSearchField(game.description);
  const categoryField = prepareSearchField(game.categoryLabel);
  const sourceField = game.sourceLabel ? prepareSearchField(game.sourceLabel) : EMPTY_PREPARED_FIELD;

  const tagFields: PreparedField[] = [];
  if (game.tags) {
    for (let i = 0; i < game.tags.length; i++) {
      const tf = prepareSearchField(game.tags[i]);
      if (tf.norm) tagFields.push(tf);
    }
  }

  const allFields: PreparedField[] = [];
  if (idField.norm) allFields.push(idField);
  if (titleField.norm) allFields.push(titleField);
  if (descField.norm) allFields.push(descField);
  if (categoryField.norm) allFields.push(categoryField);
  if (sourceField.norm) allFields.push(sourceField);
  for (let i = 0; i < tagFields.length; i++) {
    allFields.push(tagFields[i]);
  }

  const parts: string[] = [];
  for (let i = 0; i < allFields.length; i++) {
    parts.push(allFields[i].norm);
  }
  const joinedCorpus = parts.join(' ');
  const joinedCompact = joinedCorpus.replace(/\s+/g, '');

  const record: PreparedGameRecord = {
    game,
    idField,
    titleField,
    descField,
    tagFields,
    allFields,
    joinedCorpus,
    joinedCompact,
  };
  PREPARED_GAME_CACHE.set(game, record);
  return record;
}

export function filterGamesBySearchQuery(games: readonly GameMeta[], query: string): GameMeta[] {
  const pq = prepareSearchQuery(query);
  if (!pq.norm) return games as GameMeta[];
  const out: GameMeta[] = [];
  for (let i = 0; i < games.length; i++) {
    const game = games[i];
    const rec = getPreparedGameRecord(game);
    const score = computePreparedMatchScore(
      pq,
      rec.allFields,
      rec.joinedCorpus,
      rec.joinedCompact,
      true,
    );
    if (score >= SEARCH_SIMILARITY_THRESHOLD) {
      out.push(game);
    }
  }
  return out;
}

export function rankGamesBySearchQuery(games: readonly GameMeta[], query: string): GameMeta[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const pq = prepareSearchQuery(trimmed);
  const normQ = pq.norm;
  if (!normQ) return [];

  const compactQ = pq.compact;
  const idQ = pq.idQuery;
  const idLooksLikeCode = pq.idLooksLikeCode;
  const hasSpace = pq.hasSpace;

  const singleFieldArr: [PreparedField] = [EMPTY_PREPARED_FIELD];
  const scored: Array<{game: GameMeta; rank: number; score: number}> = [];

  for (let i = 0; i < games.length; i++) {
    const game = games[i];
    const rec = getPreparedGameRecord(game);
    const score = computePreparedMatchScore(
      pq,
      rec.allFields,
      rec.joinedCorpus,
      rec.joinedCompact,
      true,
    );
    if (score < SEARCH_SIMILARITY_THRESHOLD) continue;

    const normId = rec.idField.idCompact;
    const normTitle = rec.titleField.norm;

    let rank = 9;
    let relevance = score;

    if (idQ && normId === idQ) rank = 0;
    else if (idQ && normId.startsWith(idQ) && (!hasSpace || idLooksLikeCode)) rank = 1;
    else if (idLooksLikeCode && normId.includes(idQ)) rank = 2;
    else if (normTitle === normQ) rank = 3;
    else if (normTitle.startsWith(normQ)) rank = 4;
    else if (
      normTitle.includes(normQ) ||
      (compactQ.length >= 5 && rec.titleField.compact.includes(compactQ))
    ) {
      rank = 5;
    } else {
      singleFieldArr[0] = rec.titleField;
      const titleScore = rec.titleField.norm
        ? computePreparedMatchScore(
            pq,
            singleFieldArr,
            rec.titleField.norm,
            rec.titleField.compact,
            false,
          )
        : 0;
      if (titleScore > relevance) relevance = titleScore;

      if (titleScore >= SEARCH_SIMILARITY_THRESHOLD) {
        rank = 6;
      } else {
        singleFieldArr[0] = rec.descField;
        const descScore = rec.descField.norm
          ? computePreparedMatchScore(
              pq,
              singleFieldArr,
              rec.descField.norm,
              rec.descField.compact,
              false,
            )
          : 0;
        if (descScore > relevance) relevance = descScore;

        if (descScore >= SEARCH_SIMILARITY_THRESHOLD) {
          rank = 7;
        } else if (rec.tagFields.length > 0) {
          for (let ti = 0; ti < rec.tagFields.length; ti++) {
            const tf = rec.tagFields[ti];
            if (
              tf.norm.includes(normQ) ||
              (compactQ.length > 0 && tf.compact.includes(compactQ))
            ) {
              rank = 8;
              break;
            }
            singleFieldArr[0] = tf;
            if (
              computePreparedMatchScore(pq, singleFieldArr, tf.norm, tf.compact, false) >=
              SEARCH_SIMILARITY_THRESHOLD
            ) {
              rank = 8;
              break;
            }
          }
        }
      }
    }

    scored.push({game, rank, score: relevance});
  }

  scored.sort(
    (a, b) =>
      a.rank - b.rank ||
      b.score - a.score ||
      a.game.title.localeCompare(b.game.title, 'vi'),
  );
  return scored.map((entry) => entry.game);
}

