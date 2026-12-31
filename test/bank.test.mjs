// Chạy ở thư mục gốc: node --test. Các mẫu là tự soạn theo dạng phổ biến, không phải thông báo thật.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readBank, split } from '../app/bank.js';
import { blank, clean } from '../app/store.js';
const now = new Date(2026, 11, 22, 20), D = '2026-12-22';
// [tên, thông báo, thu/chi, số tiền, ghi chú, nhóm/nhóm nhỏ, ngày, giờ, bỏ qua]
const CASES = [
  ['bản vẽ', 'TK 12xx89: -286.000 VND luc 10:24 22/12. ND: Thanh toan the tai WINMART HCM', 'out', 286000, 'WinMart', 'an/cho', D, '10:24'],
  ['Vietcombank', 'Số dư TK VCB 1012345678 -50,000 VND lúc 21-12-2026 12:10:05. Số dư 1,234,567 VND. Ref MBVCB.5123456789.tien an trua.CT tu 1012345678 NGUYEN VAN A toi 0123', 'out', 50000, 'Tien an trua', 'an/anngoai', '2026-12-21', '12:10'],
  ['Vietcombank che số', 'SD TK xxxx -286,000VND luc 22-12-2026 10:24:05. SD 5,000,000VND. Ref tien nha', 'out', 286000, 'Tien nha', 'nha/tiennha', D, '10:24'],
  ['Techcombank SMS', 'TK 1903xxx789\nSo tien GD:-65,000\nSo du:5,000,000\nTien an trua', 'out', 65000, 'Tien an trua', 'an/anngoai', D, ''],
  ['Techcombank app', '- VND 286,000\nTài khoản: 1903 xxxx 789\nSố dư: VND 1,234,567\nTien dien nuoc', 'out', 286000, 'Tien dien nuoc', 'nha/diennuoc', D, ''],
  ['MB', 'TK 06xxx|GD: -50,000VND 21/12/26 10:24|SD: 1,000,000VND|ND: do xang', 'out', 50000, 'Do xang', 'di/xang', '2026-12-21', '10:24'],
  ['BIDV', '10:24 22/12/2026 Tài khoản thanh toán: 213xxx. Số tiền GD: -50,000 VND. Số dư cuối: 1,234,567 VND. Nội dung giao dịch: cafe', 'out', 50000, 'Cafe', 'an/caphe', D, '10:24'],
  ['ACB', 'ACB: TK 1234(VND) - 50,000 luc 10:24 22/12/2026. So du 1,000,000. GD: gui xe', 'out', 50000, 'Gui xe', 'di/guixe', D, '10:24'],
  ['VietinBank', 'VietinBank:22/12/2026 10:24|TK:10xxx|GD:+18,000,000VND|SDC:21,234,567VND|ND:CTY ABC tra luong T12', 'in', 18000000, 'CTY ABC tra luong T12', 'luong/', D, '10:24'],
  ['TPBank', '(TPBank): 22/12/26;10:24\nTK: xxxx123\nPS:-50.000VND\nSD: 1.000.000VND\nND: Highlands Coffee', 'out', 50000, 'Highlands Coffee', 'an/caphe', D, '10:24'],
  ['Agribank', 'Agribank: 10h24p 22/12 TK 150xxxx: -50,000VND. SD: 1,000,000VND. ND: tien internet', 'out', 50000, 'Tien internet', 'nha/internet', D, '10:24'],
  ['thẻ tín dụng', 'The VISA xxx1234 chi tieu 59,000 VND tai HIGHLANDS COFFEE 123 HCM luc 08:15 22/12/2026. Han muc con lai 5,000,000 VND', 'out', 59000, 'Highlands Coffee', 'an/caphe', D, '08:15'],
  ['nơi lạ', 'The xxx1234 chi tieu 145,000 VND tai CTY AN PHAT luc 12:40 22/12/2026', 'out', 145000, 'CTY AN PHAT', '/', D, '12:40'],
  ['tên miền không phải cơm', 'Thanh toan 145,000 VND tai WWW.ABCXYZ.COM', 'out', 145000, 'WWW.ABCXYZ.COM', '/', D, ''],
  ['nhận từ người khác', 'Bạn vừa nhận được 500.000 đ từ TRAN THI LUONG', 'in', 500000, 'TRAN THI LUONG', null, D, ''],
  ['tên người không phải nhóm', 'TK 12xx: +500,000VND 22/12/26 10:24. ND: TRAN THI THUONG chuyen tien', 'in', 500000, 'TRAN THI THUONG chuyen tien', '/', D, '10:24'],
  ['tên người kèm nội dung', 'TK 12xx: -65,000VND. ND: NGUYEN VAN SON chuyen tien an trua', 'out', 65000, 'NGUYEN VAN SON chuyen tien an trua', 'an/anngoai', D, ''],
  ['trả nợ thẻ', 'TK 12xx: -2,450,000VND 22/12/26 10:24. ND: Thanh toan du no the tin dung', 'out', 2450000, null, null, D, '10:24', 'card'],
  ['quẹt thẻ tín dụng không phải trả nợ', 'TK 12xx: -286,000VND. ND: Thanh toan the tin dung tai WINMART', 'out', 286000, 'WinMart', 'an/cho', D, '', ''],
  ['rút tiền', 'TK 12xx: -2,000,000VND 22/12/26 10:24. ND: Rut tien tai ATM 123', 'out', 2000000, null, null, D, '10:24', 'atm'],
  ['chuyển cho mình', 'TK 12xx: -2,000,000VND. ND: chuyen tien sang tk cua minh', 'out', 2000000, null, null, D, '', 'own'],
  ['tháng này năm trước', 'TK 12xx: -65,000VND luc 10:24 30/12. ND: cafe', 'out', 65000, 'Cafe', 'an/caphe', '2025-12-30', '10:24'],
];
for (const [name, text, type, amount, note, where, date, time, skip] of CASES) test('thông báo: ' + name, () => {
  const { list } = readBank(text, blank(), now);
  assert.equal(list.length, 1); const e = list[0];
  assert.deepEqual([e.type, e.amount, e.date, e.time], [type, amount, date, time]);
  if (note !== null) assert.equal(e.note, note);
  if (where !== null) assert.equal(e.cat + '/' + e.sub, where);
  assert.equal(e.skip, skip || '');
});
test('không phải giao dịch', () => {
  for (const t of ['', 'xin chào', 'Ma OTP la 123456 cho giao dich 286,000 VND tai WINMART', 'Giao dich 286,000 VND tai WINMART khong thanh cong', 'So du: 5,000,000 VND', 'USD 9.99 tai NETFLIX'])
    assert.equal(readBank(t, blank(), now).list.length, 0, t);
});
test('dán nhiều thông báo', () => {
  const one = CASES.map(c => c[1]);
  assert.equal(split(one.slice(0, 12).join('\n\n')).length, 12);
  assert.equal(split(one.slice(0, 12).join('\n')).length, 12);
  const { list } = readBank([one[0], one[12], one[0]].join('\n'), blank(), now);
  assert.deepEqual(list.map(e => e.skip), ['', '', 'dup']);
});
test('dán lại thông báo đã ghi hoặc đang chờ', () => {
  const s = blank(), [e] = readBank(CASES[0][1], s, now).list;
  s.wait.push({ ...e, id: 'w' }); assert.equal(readBank(CASES[0][1], s, now).list[0].skip, 'dup');
  s.wait = []; s.items.push({ id: 'a', amount: e.amount, cat: 'an', sub: 'cho', note: 'Đi chợ', from: e.from, sig: e.sig, date: e.date, at: 0 });
  assert.equal(readBank('  ' + CASES[0][1] + '\n', s, now).list[0].skip, 'dup');
});
test('nhớ nhóm của nơi đã chọn, kể cả khi đổi ghi chú', () => {
  const s = blank(); s.items.push({ id: 'a', amount: 1, cat: 'mua', sub: 'canhan', note: 'Mua ghế', from: 'CTY AN PHAT', sig: 'z', date: D, at: 0 });
  const e = readBank(CASES[12][1], s, now).list[0]; assert.equal(e.cat + '/' + e.sub, 'mua/canhan');
});
test('trùng khoản lặp lại', () => {
  const s = blank(); s.recs.push({ id: 'r', amount: 18000000, cat: 'luong', sub: '', note: 'Lương', day: 24, next: '2026-12-24' });
  assert.equal(readBank(CASES[8][1], s, now).list[0].skip, 'rec');
  s.recs[0].next = '2027-01-24'; assert.equal(readBank(CASES[8][1], s, now).list[0].skip, '');
  s.items.push({ id: 'a', amount: 18000000, cat: 'luong', sub: '', note: 'Lương', date: '2026-12-20', at: 0, rec: 'r' }); assert.equal(readBank(CASES[8][1], s, now).list[0].skip, 'rec');
});
test('chuyển giữa hai tài khoản của mình', () => {
  const { list } = readBank('TK 11xx: -3,000,000VND 22/12/26 10:24. ND: chuyen tien\nTK 22xx: +3,000,000VND 22/12/26 10:25. ND: chuyen tien', blank(), now);
  assert.deepEqual(list.map(e => e.skip), ['own', 'own']);
});
test('khoản chờ lưu rồi đọc lại', () => {
  const s = blank(); s.wait = readBank([CASES[0][1], CASES[12][1]].join('\n'), s, now).list.map((e, k) => ({ id: 'w' + k, ...e }));
  assert.deepEqual(clean(JSON.parse(JSON.stringify(s))), s);
  const bad = clean({ ...s, wait: [{ ...s.wait[0], cat: 'luong' }, { ...s.wait[0], amount: -1 }, { ...s.wait[0], id: 'k', skip: '<b>' }] });
  assert.equal(bad.wait.length, 2); assert.equal(bad.wait[0].cat, ''); assert.equal(bad.wait[1].skip, '');
});
test('dán thông báo trả nợ đã từng nằm trong Khác, giữ cảnh báo trùng chi khi trả thẻ', () => {
  const b = blank();
  b.items.push({ cat: 'khac', note: 'Trả nợ Bình' });
  const one = text => readBank('TK 12xx: -1,000,000VND. ND: ' + text, b, now).list[0];
  const personal = one('Tra no Binh'), card = one('Thanh toan du no the tin dung');
  assert.deepEqual([personal.cat, personal.sub, personal.skip], ['trano', 'nocanhan', '']);
  assert.deepEqual([card.cat, card.sub, card.skip], ['trano', 'nothe', 'card']);
});
