// Chạy ở thư mục gốc: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../app/parse.js';
import { blank, clean, runRecs, firstDue, load, debtCandidates } from '../app/store.js';
import { STR } from '../app/i18n.js';
const today = new Date(2026, 11, 22), book = blank();
const CASES = [
  ['ăn tối 65k với Linh', 65000, 'an/anngoai', 'Ăn tối với Linh'], ['phở 45', 45000, 'an/anngoai'], ['lương 18tr', 18000000, 'luong/'], ['lương 18tr5', 18500000, 'luong/'],
  ['siêu thị 412k', 412000, 'an/cho'], ['sieu thi 412k', 412000, 'an/cho'], ['đi chợ 205.000', 205000, 'an/cho'], ['WinMart 286k', 286000, 'an/cho'], ['cà phê 35k', 35000, 'an/caphe'], ['Highlands 59k', 59000, 'an/caphe'],
  ['đổ xăng 80k', 80000, 'di/xang'], ['do xang 80k', 80000, 'di/xang'], ['grab 42k', 42000, 'di/grab'], ['grab food 90k', 90000, 'an/anngoai'], ['gửi xe 5k', 5000, 'di/guixe'], ['vé tàu 1tr2', 1200000, 'di/'],
  ['tiền nhà 4tr', 4000000, 'nha/tiennha'], ['tien nha 4tr', 4000000, 'nha/tiennha'], ['tiền điện 640k', 640000, 'nha/diennuoc'], ['tiền điện nước 640k', 640000, 'nha/diennuoc'], ['wifi 220k', 220000, 'nha/internet'], ['ga 350k', 350000, 'nha/'],
  ['áo khoác 520k', 520000, 'mua/quanao'], ['cắt tóc 80k', 80000, 'mua/lamdep'], ['dầu gội 120k', 120000, 'mua/canhan'], ['sách 145k', 145000, 'mua/'], ['mua rau 30k', 30000, 'an/cho'],
  ['netflix 260k', 260000, 'giaitri/dichvu'], ['xem phim 110k', 110000, 'giaitri/vuichoi'], ['thuốc 90k', 90000, 'suckhoe/'], ['mua thuốc 90k', 90000, 'suckhoe/'], ['học phí 3tr', 3000000, 'giaoduc/'],
  ['mẹ cho 500k', 500000, 'duoccho/'], ['cho mẹ 1tr', 1000000, 'khac/'], ['trả lương 2tr', 2000000, 'khac/'], ['tra no 2tr', 2000000, 'trano/nocanhan'],
  ['trả nợ Bình 1tr', 1000000, 'trano/nocanhan'], ['trả nợ anh Nam 2tr', 2000000, 'trano/nocanhan'],
  ['trả tín dụng 5tr5', 5500000, 'trano/nothe'], ['tra no the 5tr', 5000000, 'trano/nothe'],
  ['trả góp điện thoại 1tr', 1000000, 'trano/tragop'], ['trả lãi vay 500k', 500000, 'trano/laivay'],
  ['được trả nợ 500k', 500000, 'thukhac/'], ['credit card payment 1m', 1000000, 'trano/nothe'],
  ['quẹt thẻ tín dụng 30k', 30000, 'khac/'], ['thưởng tết 5tr', 5000000, 'thuong/'], ['hoàn tiền 50k', 50000, 'thukhac/'],
  ['lunch 65k yesterday', 65000, 'an/anngoai'], ['salary 18m', 18000000, 'luong/'], ['abc 10k', 10000, 'khac/'],
];
for (const [t, amount, where, note] of CASES) test('đọc câu: ' + t, () => {
  const p = parse(t, book, [], today);
  assert.equal(p.amount, amount); assert.equal(p.cat + '/' + p.sub, where); if (note) assert.equal(p.note, note);
});
test('ngày', () => {
  assert.equal(parse('phở 45k hôm qua', book, [], today).date, '2026-12-21');
  assert.equal(parse('phở 45k 15/12', book, [], today).date, '2026-12-15');
  assert.equal(parse('phở 45k 30/12', book, [], today).date, '2025-12-30');
});
test('nhớ nhóm đã chọn cho cùng ghi chú', () => assert.equal(parse('abc 10k', book, [{ note: 'Abc', cat: 'mua', sub: 'lamdep' }], today).sub, 'lamdep'));
test('nhóm nhỏ chuyển nhà hoặc bị xoá', () => {
  const b = blank(); b.subs.find(x => x.id === 'caphe').cat = 'giaitri';
  assert.equal(parse('cà phê 35k', b, [], today).cat, 'giaitri');
  b.subs = b.subs.filter(x => x.id !== 'caphe'); assert.equal(parse('cà phê 35k', b, [], today).hit, false);
});
test('nhóm tự thêm được đoán theo tên', () => { const b = blank(); b.cats.push({ id: 'x1', type: 'out', name: 'Thú cưng' }); assert.equal(parse('thú cưng 90k', b, [], today).cat, 'x1'); });
test('chuyển dữ liệu bản cũ', () => {
  const s = load({ getItem: k => k === 'sochi' ? JSON.stringify({ v: 1, skin: 'hu', budgets: {}, expenses: [{ id: 'a', amount: 45000, cat: 'an', note: 'Phở', date: '2026-12-01', at: 1 }] }) : null });
  assert.equal(s.skin, 'hu'); assert.equal(s.items.length, 1); assert.equal(s.items[0].cat, 'an'); assert.equal(s.asked, false);
});
test('dữ liệu hỏng', () => {
  assert.equal(clean({ a: 1 }), null);
  const s = clean({ v: 2, items: [{ amount: -1, date: '2026-01-01' }, { amount: 5, date: '2026-02-31' }, { id: 'a"><b', amount: 5, date: '2026-01-01', cat: 'zzz', sub: 'caphe' }], cats: [{ id: 'an', type: 'out', color: 'red;x' }], subs: [] });
  assert.equal(s.items.length, 1); assert.equal(s.items[0].cat, 'khac'); assert.equal(s.items[0].id, 'ab'); assert.ok(s.cats.some(c => c.id === 'khac') && s.cats.some(c => c.id === 'thukhac')); assert.match(s.cats[0].color, /^#/);
});
test('lưu rồi đọc lại giữ nguyên', () => { const s = blank(); s.items.push({ id: 'a', amount: 5, cat: 'an', sub: 'cho', note: 'x', date: '2026-01-01', at: 1, rec: 'r' }); assert.deepEqual(clean(JSON.parse(JSON.stringify(s))), s); });
test('khoản lặp lại ghi bù đúng ngày', () => {
  const s = blank(); s.recs.push({ id: 'r', amount: 5, cat: 'nha', sub: 'internet', note: 'Net', day: 31, next: '2026-10-31' });
  assert.equal(runRecs(s, '2026-12-22'), 2); assert.deepEqual(s.items.map(e => e.date), ['2026-10-31', '2026-11-30']); assert.equal(s.recs[0].next, '2026-12-31'); assert.equal(runRecs(s, '2026-12-22'), 0);
  assert.equal(firstDue(22, '2026-12-22'), '2026-12-22'); assert.equal(firstDue(5, '2026-12-22'), '2027-01-05');
});
test('hai ngôn ngữ đủ chữ như nhau', () => {
  assert.deepEqual(Object.keys(STR.vi).sort(), Object.keys(STR.en).sort());
  for (const c of [...blank().cats, ...blank().subs]) assert.ok(STR.vi[c.id] && STR.en[c.id], c.id);
});
test('sổ v2 cũ thêm nhóm trả nợ một lần, giữ nhóm riêng và các khoản đã ghi', () => {
  const b = blank();
  delete b.debtGroups;
  b.cats = b.cats.filter(c => c.id !== 'trano');
  b.subs = b.subs.filter(s => s.cat !== 'trano');
  b.cats[0].name = 'Đi ăn';
  b.items = [{ id: 'old', note: 'Trả nợ Bình', date: '2026-12-31', at: 1, cat: 'khac', sub: '', amount: 1000000 }];
  const next = clean(b);
  assert.deepEqual(next.items, b.items);
  assert.equal(next.cats[0].name, 'Đi ăn');
  assert.equal(next.subs.filter(x => x.cat === 'trano').length, 4);
  assert.deepEqual(clean(next), next);
  next.cats = next.cats.filter(c => c.id !== 'trano');
  next.subs = next.subs.filter(s => s.cat !== 'trano');
  assert.deepEqual(clean(next), next);
  assert.deepEqual(debtCandidates(next), []);
});
test('chỉ gợi ý chuyển các khoản Khác có ghi chú trả nợ rõ ràng', () => {
  const b = blank();
  b.items = [
    { note: 'Trả tín dụng', cat: 'khac' }, { note: 'Trả nợ Bình', cat: 'khac' },
    { note: 'Trả nợ Bình', cat: 'khac', sub: 'custom' }, { note: 'Trả nợ Bình', cat: 'mua' },
    { note: 'Trả lương', cat: 'khac' }, { note: 'Trả nợ', cat: 'thukhac' },
    { note: 'Được trả nợ', cat: 'khac' }, { note: 'Thanh toán thẻ tín dụng tại WinMart', cat: 'khac' },
  ];
  assert.deepEqual(debtCandidates(b).map(x => x.target.sub), ['nothe', 'nocanhan']);
  assert.equal(parse('trả nợ Bình 1tr', b, [b.items[1]], today).sub, 'nocanhan');
  assert.equal(parse('trả nợ Bình 1tr', b, b.items, today).cat, 'mua');
  assert.equal(parse('+trả nợ Bình 1tr', b, [], today).type, 'in');
});
test('xoá nhóm nhỏ trả nợ vẫn ghi được vào nhóm lớn', () => {
  const b = blank();
  b.subs = b.subs.filter(x => x.id !== 'nothe');
  const p = parse('trả tín dụng 5tr5', b, [], today);
  assert.deepEqual([p.cat, p.sub], ['trano', '']);
});
