import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compactIdText,
  compactSearchText,
  computeSearchMatchScore,
  computeStringSimilarity,
  getMatchedTags,
  matchesSearchQuery,
  normalizeSearchText,
} from './search';

test('normalizeSearchText strips Vietnamese diacritics and converts đ to d', () => {
  assert.equal(normalizeSearchText('Đua Vịt Lớp Học'), 'dua vit lop hoc');
  assert.equal(normalizeSearchText('  Vòng   Quay  đã chọn  '), 'vong quay da chon');
});

test('compactSearchText removes all spaces after normalization', () => {
  assert.equal(compactSearchText('Đua Vịt Lớp Học'), 'duavitlophoc');
  assert.equal(compactSearchText('flash card'), 'flashcard');
});

test('compactIdText strips hyphens and spaces for ID matching', () => {
  assert.equal(compactIdText('vn-02-xit-rua-heo-bun'), 'vn02xitruaheobun');
  assert.equal(compactIdText('m007'), 'm007');
});

test('matchesSearchQuery handles empty queries, accents, missing spaces, IDs, and tags', () => {
  const fields = ['Đua Vịt Lớp Học', 'Trò chơi đua vịt kịch tính', 'Cho lớp học'];
  assert.equal(matchesSearchQuery('', fields), true);
  assert.equal(matchesSearchQuery('   ', fields), true);
  assert.equal(matchesSearchQuery('dua vit', fields), true);
  assert.equal(matchesSearchQuery('duavit', fields), true);
  assert.equal(matchesSearchQuery('ĐUA VỊT', fields), true);
  assert.equal(matchesSearchQuery('lophoc', fields), true);
  assert.equal(matchesSearchQuery('kich tinh', fields), true);
  assert.equal(matchesSearchQuery('duavitlophoc', fields), true);
  assert.equal(matchesSearchQuery('dua rua', fields), false);

  assert.equal(matchesSearchQuery('flash card', ['Thẻ Ghi Nhớ (Flashcard)']), true);
  assert.equal(matchesSearchQuery('theghinho', ['Thẻ Ghi Nhớ (Flashcard)']), true);
  assert.equal(matchesSearchQuery('vongquay', ['Vòng Quay Tên Lớp Học']), true);
  assert.equal(matchesSearchQuery('ca ca', ['Câu Cá Chọn Tên']), false);
  assert.equal(matchesSearchQuery('cauca', ['Câu Cá Chọn Tên']), true);

  // Game ID matching (field[0] is the game ID)
  assert.equal(
    matchesSearchQuery('vn02', ['vn-02-xit-rua-heo-bun', 'Xịt Rửa Heo Bùn', 'Tắm heo', 'Heo', 'Vệ sinh']),
    true,
  );
  assert.equal(
    matchesSearchQuery('m044', ['m-044', 'Mê Cung 3D', 'Giải mê cung']),
    true,
  );
  assert.equal(
    matchesSearchQuery('clsfishing', ['cls-fishing-game', 'Câu Cá Chọn Tên']),
    true,
  );
  assert.equal(
    matchesSearchQuery('lua va nuoc', ['ext-y8-fireboy', 'Fireboy and Watergirl', 'Co-op', 'Lửa và nước']),
    true,
  );
});

test('matchesSearchQuery supports >= 80% similarity typos (missing, extra, or swapped characters/words)', () => {
  assert.ok(computeStringSimilarity('convert', 'convet') >= 0.8);
  assert.ok(computeStringSimilarity('remove', 'reomve') >= 0.8);

  // Single-word and compact typos
  assert.equal(matchesSearchQuery('convet', ['tool-convert-file', 'Convert File', 'Chuyển đổi tệp']), true);
  assert.equal(matchesSearchQuery('reomve background', ['tool-remove-bg', 'Remove Background', 'Xóa nền ảnh']), true);
  assert.equal(matchesSearchQuery('snkae', ['ran-san-moi', 'Snake Classic']), true);
  assert.equal(matchesSearchQuery('pik color', ['tool-pick-color', 'Pick Color']), true);

  // Multi-word typos (missing/swapped chars & extra/reordered words)
  assert.equal(matchesSearchQuery('bam nut vo ti', ['bam-nut-vo-tri', 'Bấm Nút Vô Tri 3D']), true);
  assert.equal(matchesSearchQuery('vong qauy vo tri', ['vong-quay', 'Vòng Quay Vô Tri']), true);
  assert.equal(matchesSearchQuery('khng long chorme', ['khung-long-chrome', 'Khủng Long Chrome']), true);
  assert.equal(matchesSearchQuery('3d ran san moi', ['ran-san-moi', 'Rắn Săn Mồi', 'Đồ họa 3D']), true);

  // Unrelated words stay below 80% similarity
  assert.equal(matchesSearchQuery('nau an', ['ban-sung', 'Bắn Súng']), false);
  assert.equal(matchesSearchQuery('ca ca', ['Câu Cá Chọn Tên']), false);
  assert.equal(matchesSearchQuery('co vau', ['co-vua', 'Cờ Vua']), true);
  assert.equal(matchesSearchQuery('co vau', ['doi-mau-xoay', 'Vòng Xoay Đổi Màu', 'chọn có màu khớp']), false);
});

test('matchesSearchQuery accepts semantic synonyms (từ nghĩa tương đồng)', () => {
  // Vehicle & racing synonyms (must not match substring "vo toan" inside "o to")
  assert.equal(
    matchesSearchQuery('o to', ['ext-drift', 'Drift Hunters', 'Game đua xe 3D', 'Đua xe']),
    true,
  );
  assert.equal(
    matchesSearchQuery('o to', ['m-043', 'Brick Break', 'Đập vỡ toàn bộ hàng gạch']),
    false,
  );
  // Air conditioner synonym (must not match "bo lanh" + "choi tren may tinh" split across fields)
  assert.equal(
    matchesSearchQuery('may lanh', ['dieu-hoa-3d', 'Điều Hòa 3D', 'Bật điều hòa ảo 16°C–30°C']),
    true,
  );
  assert.equal(
    matchesSearchQuery('may lanh', ['butter-slice-asmr', 'Cắt Bơ Tan Chảy ASMR', 'Chế độ bơ lạnh giòn', 'Chơi trên máy tính']),
    false,
  );
  // Tools Vô Tri 3 standalone games synonyms
  assert.equal(
    matchesSearchQuery('tach phong', ['tool-remove-bg', 'Remove Background', 'Xóa nền ảnh trong suốt']),
    true,
  );
  assert.equal(
    matchesSearchQuery('hut mau anh', ['tool-pick-color', 'Pick Color', 'Chấm mã màu từ ảnh']),
    true,
  );
  assert.equal(
    matchesSearchQuery('doi dinh dang', ['tool-convert-file', 'Convert File', 'Chuyển đổi tệp']),
    true,
  );
  // Animal & sport synonyms
  assert.equal(
    matchesSearchQuery('tam lon', ['vn-02', 'Xịt Rửa Heo Bùn', 'Tắm heo sạch sẽ']),
    true,
  );
  assert.equal(
    matchesSearchQuery('da banh', ['ext-soccer', 'Head Soccer', 'Đá bóng đá vào khung thành']),
    true,
  );
  // Exact match outranks fuzzy/synonym match
  assert.ok(
    computeSearchMatchScore('Điều Hòa 3D', ['dieu-hoa-3d', 'Điều Hòa 3D']) >
      computeSearchMatchScore('may lanh', ['dieu-hoa-3d', 'Điều Hòa 3D']),
  );
});

test('getMatchedTags returns accent-insensitive, synonym, and >= 80% fuzzy matched tags', () => {
  const tags = ['Một người chơi', 'Máy tính', 'Vệ sinh', 'ASMR', 'Heo', '3D'];
  assert.deepEqual(getMatchedTags('ve sinh', tags), ['Vệ sinh']);
  assert.deepEqual(getMatchedTags('ve sinhh', tags), ['Vệ sinh']);
  assert.deepEqual(getMatchedTags('don dep', tags), ['Vệ sinh']);
  assert.deepEqual(getMatchedTags('heo', tags), ['Heo']);
  assert.deepEqual(getMatchedTags('asmr', tags), ['ASMR']);
  assert.deepEqual(getMatchedTags('', tags), []);
});
