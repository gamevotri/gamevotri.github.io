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

const SYNONYM_MAP = new Map<string, string[]>();
const ALL_SYNONYM_KEYS: string[] = [];

for (const group of SYNONYM_GROUPS) {
  const unique = Array.from(new Set(group.map((item) => normalizeSearchText(item)).filter(Boolean)));
  for (const term of unique) {
    const existing = SYNONYM_MAP.get(term) ?? [];
    for (const peer of unique) {
      if (peer !== term && !existing.includes(peer)) {
        existing.push(peer);
      }
    }
    if (!SYNONYM_MAP.has(term)) {
      ALL_SYNONYM_KEYS.push(term);
    }
    SYNONYM_MAP.set(term, existing);
  }
}

function tokenizeWords(normText: string): string[] {
  return normText.match(/[a-z0-9]+/g) ?? [];
}

function sortedChars(word: string): string {
  return word.split('').sort().join('');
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

  const dp: number[][] = Array.from({length: m + 1}, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    let rowMin = Infinity;
    const ai = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const bj = b.charCodeAt(j - 1);
      const cost = ai === bj ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
      if (
        i > 1 &&
        j > 1 &&
        ai === b.charCodeAt(j - 2) &&
        a.charCodeAt(i - 2) === bj
      ) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) {
      return maxDist + 1;
    }
  }
  return dp[m][n];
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
  const dist = damerauLevenshteinBounded(a, b, maxDist);
  if (dist > maxDist) return 0;
  return 1 - dist / maxLen;
}

function similarityNormalized(a: string, b: string): number {
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const maxDist = Math.floor(maxLen * (1 - SEARCH_SIMILARITY_THRESHOLD) + 1e-9);
  if (maxDist <= 0) return 0;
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

function isValidFuzzyPhraseMatch(a: string, b: string): boolean {
  if (similarityNormalized(a, b) < SEARCH_SIMILARITY_THRESHOLD) return false;
  const aTokens = tokenizeWords(a);
  const bTokens = tokenizeWords(b);
  const compactA = a.replace(/\s+/g, '');
  if (aTokens.length === 2 && bTokens.length === 2 && compactA.length <= 6) {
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

function getFuzzySynonymTargets(normQuery: string): string[] {
  const direct = SYNONYM_MAP.get(normQuery);
  if (direct) return direct;

  if (normQuery.length < 5) return [];
  const collected: string[] = [];
  for (const key of ALL_SYNONYM_KEYS) {
    if (key.length < 5) continue;
    if (isValidFuzzyPhraseMatch(normQuery, key)) {
      const peers = SYNONYM_MAP.get(key);
      if (peers) {
        for (const p of peers) {
          if (!collected.includes(p)) collected.push(p);
        }
      }
      if (!collected.includes(key)) collected.push(key);
    }
  }
  return collected;
}

function scoreTokensInField(
  qTokens: string[],
  normField: string,
  allowSingleTokenFuzzy: boolean,
): number {
  const fTokens = tokenizeWords(normField);
  if (fTokens.length === 0) return 0;
  const k = qTokens.length;
  const usedIdx = new Set<number>();
  let totalScore = 0;

  for (let qi = 0; qi < k; qi++) {
    const qt = qTokens[qi];
    let bestTokScore = 0;
    let bestTokIdx = -1;

    for (let ti = 0; ti < fTokens.length; ti++) {
      if (usedIdx.has(ti)) continue;
      const ft = fTokens[ti];
      if (ft === qt) {
        bestTokScore = 1;
        bestTokIdx = ti;
        break;
      }
      if (qt.length === 3 && ft.length === 3 && sortedChars(qt) === sortedChars(ft)) {
        bestTokScore = 0.86;
        bestTokIdx = ti;
        continue;
      }
      if (allowSingleTokenFuzzy && qt.length >= 5 && ft.length >= 5) {
        const sim = similarityNormalized(qt, ft);
        if (sim >= SEARCH_SIMILARITY_THRESHOLD && sim > bestTokScore) {
          bestTokScore = sim;
          bestTokIdx = ti;
        }
      }
    }

    if (bestTokIdx !== -1) {
      usedIdx.add(bestTokIdx);
    }
    totalScore += bestTokScore;
  }

  return totalScore / k;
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
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return 1;
  const compactQuery = normQuery.replace(/\s+/g, '');
  const idQuery = compactIdText(query);

  const normFields: string[] = [];
  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    if (!field) continue;
    const nf = normalizeSearchText(field);
    if (!nf) continue;

    // Require whole-phrase boundaries for multi-word or very short queries so substrings
    // like "o to" inside "vo toan" or "ca ca" inside "ca can" never produce false positives.
    const exactMatch =
      normQuery.includes(' ') || normQuery.length <= 3
        ? containsWholePhrase(nf, normQuery)
        : nf.includes(normQuery);
    if (exactMatch) return 1;
    normFields.push(nf);
  }
  if (normFields.length === 0) return 0;

  let bestScore = 0;

  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    if (!field) continue;
    const nf = normalizeSearchText(field);
    if (compactQuery.length >= 5 && nf.replace(/\s+/g, '').includes(compactQuery)) {
      bestScore = Math.max(bestScore, 0.99);
    }
    if (idQuery && i === 0) {
      const idCompact = compactIdText(field);
      const idLooksLikeCode = /\d/.test(idQuery) || idQuery.length >= 5;
      const segmentStartsWith =
        !/\s/.test(normQuery) &&
        nf.split(/[\s\-_.:/]+/).some((seg) => seg.length > 0 && seg.startsWith(idQuery));
      if ((idLooksLikeCode && idCompact.includes(idQuery)) || segmentStartsWith) {
        bestScore = Math.max(bestScore, 0.99);
      }
    }
  }
  if (bestScore >= 0.99) return bestScore;

  const joinedCorpus = normFields.join(' ');

  // 1) Whole-phrase synonym matching (including 80% typo in a synonym phrase)
  const phraseSynonyms = getFuzzySynonymTargets(normQuery);
  for (const syn of phraseSynonyms) {
    if (containsWholePhrase(joinedCorpus, syn)) {
      bestScore = Math.max(bestScore, 0.92);
    } else if (syn.replace(/\s+/g, '').length >= 6 && joinedCorpus.replace(/\s+/g, '').includes(syn.replace(/\s+/g, ''))) {
      bestScore = Math.max(bestScore, 0.9);
    }
  }

  // 2) Sliding word-window, compact 80% fuzzy, and same-field token matching
  const qTokens = tokenizeWords(normQuery);
  const k = qTokens.length;

  for (const nf of normFields) {
    const fTokens = tokenizeWords(nf);
    if (fTokens.length === 0) continue;

    if (k === 1) {
      if (compactQuery.length >= 5) {
        const nfCompact = nf.replace(/\s+/g, '');
        if (nfCompact.length >= 5) {
          const compactSim = similarityNormalized(compactQuery, nfCompact);
          if (compactSim >= SEARCH_SIMILARITY_THRESHOLD) {
            bestScore = Math.max(bestScore, compactSim * 0.96);
          }
        }
        for (const ft of fTokens) {
          if (ft.length < 4) continue;
          const sim = similarityNormalized(compactQuery, ft);
          if (sim >= SEARCH_SIMILARITY_THRESHOLD) {
            bestScore = Math.max(bestScore, sim * 0.95);
          }
        }
      }
    } else {
      const windowSizes = k >= 3 ? [k, k - 1, k + 1] : [k, k + 1];
      for (const winSize of windowSizes) {
        if (winSize < 1 || fTokens.length < winSize) continue;
        for (let start = 0; start <= fTokens.length - winSize; start++) {
          const slice = fTokens.slice(start, start + winSize);
          const windowPhrase = slice.join(' ');
          const phraseSim = similarityNormalized(normQuery, windowPhrase);
          if (phraseSim >= SEARCH_SIMILARITY_THRESHOLD && isValidFuzzyPhraseMatch(normQuery, windowPhrase)) {
            bestScore = Math.max(bestScore, phraseSim * 0.97);
          }
          if (compactQuery.length >= 6) {
            const windowCompact = slice.join('');
            const compactSim = similarityNormalized(compactQuery, windowCompact);
            if (compactSim >= SEARCH_SIMILARITY_THRESHOLD) {
              bestScore = Math.max(bestScore, compactSim * 0.95);
            }
          }
        }
      }

      // Same-field bag-of-words + transposition/fuzzy match (prevents cross-field generic tag leakage)
      const sameFieldScore = scoreTokensInField(qTokens, nf, true);
      if (sameFieldScore >= SEARCH_SIMILARITY_THRESHOLD) {
        bestScore = Math.max(bestScore, Math.min(0.95, sameFieldScore));
      }
    }
  }

  // 3) Cross-field compound synonym & exact token matching for >= 3-word queries
  // (e.g. "3d ran san moi", "hut mau anh"), keeping 2-word Vietnamese compounds within one field.
  if (k >= 3) {
    const corpusTokens = tokenizeWords(joinedCorpus);
    const usedTokenIdx = new Set<number>();
    const matchedQueryToken = new Array<boolean>(k).fill(false);
    const tokenScores = new Array<number>(k).fill(0);

    // Prefer exact or >=2-word synonym sub-phrases within single fields first, then corpus
    for (let len = Math.min(3, k); len >= 2; len--) {
      for (let start = 0; start <= k - len; start++) {
        let alreadyCovered = false;
        for (let p = start; p < start + len; p++) {
          if (matchedQueryToken[p]) {
            alreadyCovered = true;
            break;
          }
        }
        if (alreadyCovered) continue;

        const subPhrase = qTokens.slice(start, start + len).join(' ');
        const subSyns = getFuzzySynonymTargets(subPhrase);
        const isExactSub = normFields.some((nf) => containsWholePhrase(nf, subPhrase));
        const isSynSub = !isExactSub && subSyns.some((cand) => containsWholePhrase(joinedCorpus, cand));
        if (isExactSub || isSynSub) {
          for (let p = start; p < start + len; p++) {
            matchedQueryToken[p] = true;
            tokenScores[p] = isExactSub ? 1 : 0.92;
          }
        }
      }
    }

    for (let qi = 0; qi < k; qi++) {
      if (matchedQueryToken[qi]) continue;
      const qt = qTokens[qi];

      let bestTokScore = 0;
      let bestTokIdx = -1;

      for (let ti = 0; ti < corpusTokens.length; ti++) {
        if (usedTokenIdx.has(ti)) continue;
        const ct = corpusTokens[ti];
        if (ct === qt) {
          bestTokScore = 1;
          bestTokIdx = ti;
          break;
        }
        if (qt.length >= 5 && ct.length >= 5) {
          const sim = similarityNormalized(qt, ct);
          if (sim >= SEARCH_SIMILARITY_THRESHOLD && sim > bestTokScore) {
            bestTokScore = sim;
            bestTokIdx = ti;
          }
        }
      }

      if (bestTokIdx !== -1) {
        usedTokenIdx.add(bestTokIdx);
      }
      tokenScores[qi] = bestTokScore;
    }

    const avgTokenScore = tokenScores.reduce((sum, s) => sum + s, 0) / k;
    if (avgTokenScore >= SEARCH_SIMILARITY_THRESHOLD) {
      bestScore = Math.max(bestScore, Math.min(0.95, avgTokenScore));
    }
  }

  return bestScore >= SEARCH_SIMILARITY_THRESHOLD ? bestScore : 0;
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
export function getMatchedTags(query: string, tags?: readonly string[]): string[] {
  if (!tags || tags.length === 0) return [];
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return [];
  const compactQuery = normQuery.replace(/\s+/g, '');

  const exactMatches: string[] = [];
  const fuzzyOrSynMatches: string[] = [];

  for (const tag of tags) {
    const normTag = normalizeSearchText(tag);
    if (
      normTag.includes(normQuery) ||
      (compactQuery.length > 0 && normTag.replace(/\s+/g, '').includes(compactQuery))
    ) {
      exactMatches.push(tag);
    } else if (computeSearchMatchScore(query, [tag]) >= SEARCH_SIMILARITY_THRESHOLD) {
      fuzzyOrSynMatches.push(tag);
    }
  }

  return [...exactMatches, ...fuzzyOrSynMatches];
}
