// Đọc thông báo biến động số dư của ngân hàng: thu/chi, số tiền, nơi thanh toán hoặc nội dung, ngày giờ, nhóm. Chạy trên máy, không gửi đi đâu.
import { guess, repayment, strip, dayKey, MAX } from './parse.js';

// Chữ dễ nhầm khi không có dấu (tên người, tên phường, tên miền), nên không dùng để đoán nhóm.
const VAGUE = new Set(['ăn', 'uống', 'mua', 'son', 'ga', 'quần', 'giày', '!giày', 'mì', 'cháo', 'kem', 'trứng', 'cơm', 'bia', 'thịt', 'rau']);
const flat = s => strip(s).toLowerCase(); // chuỗi NFC bỏ dấu giữ nguyên độ dài, nên vị trí khớp với bản gốc
const SIGN = '[+\\-−–]';
const MONEY = new RegExp('(?:(' + SIGN + ')\\s*)?(?:vnd\\s*)?(?:(' + SIGN + ')\\s*)?(?<=^|[\\s:;|(=+\\-−–]|vnd)(\\d{1,3}(?:[.,]\\d{3})+|\\d{4,12})(?:[.,]00)?(?![\\d]|[.,]\\d)(?:\\s*(vnd|dong|d|₫)(?![a-z0-9]))?', 'g');
const BALANCE = /(?:\bso du|\bsdc?|\bsdkd|\bhan muc|\bhm|\bkha dung|\bcon lai|\bbalance|\bavailable)[a-z \/]{0,24}[:=]?\s*$/;
const LABEL = [
  /(?:^|[^a-z])(?:nd|noi dung)(?: (?:gd|giao dich|ck|chuyen khoan|chuyen tien|tt|thanh toan))?\s*[:.]\s*/, /(?:^|[^a-z])(?:mo ta|dien giai|loi nhan)\s*:\s*/,
  /(?:^|[^a-z])nd\s+/, /(?:^|[^a-z])ref\s*[:.]?\s*/, /(?:^|[^a-z])gd\s*:\s*(?=(?!vnd)[a-z])/,
];
const STOP = /[|;\n]|[.,]?\s*\b(?:sdc?|so du|han muc|ma gd|ma giao dich|trace|lh|lien he|hotline|cam on|quy khach|chi tiet|ct tu|khong chia se)\b/;
const BANKS = /^\W*(?:vietcombank|vcb|techcombank|tcb|vietinbank|bidv|agribank|mb ?bank|mb|acb|tpbank|vpbank|sacombank|vib|shb|hdbank|ocb|msb|seabank|cake|timo|momo|zalopay|thong bao|bien dong)\b.{0,20}$/;
const BRANDS = [['winmart', 'WinMart'], ['highlands', 'Highlands Coffee'], ['grab', 'Grab'], ['shopee', 'Shopee'], ['circle k', 'Circle K'], ['phuc long', 'Phúc Long'], ['starbucks', 'Starbucks'], ['netflix', 'Netflix'], ['spotify', 'Spotify']];
const CITY = /[\s,.-]+(?:tp\.? ?)?(?:hcm|hcmc|hn|ha noi|hanoi|ho chi minh(?: city)?|da nang|vn|vnm|viet nam|vietnam)$/;

// Số tiền giao dịch trong đoạn chữ đã bỏ dấu. Bỏ qua số dư, hạn mức, số tài khoản.
function money(p) {
  const all = [];
  for (const m of p.matchAll(MONEY)) {
    const sign = m[2] || m[1] || '', before = p.slice(0, m.index), n = +m[3].replace(/[.,]/g, '');
    if (!(/[.,]/.test(m[3]) || m[4] || /vnd\s*[+\-−–]?\s*$/.test(p.slice(0, m.index + m[0].indexOf(m[3])))) || !n || n > MAX) continue;
    if (BALANCE.test(before) && !(sign && /\b(?:tk|tai khoan)[^:]*$/.test(before.slice(-30)))) continue;
    all.push({ n, sign, unit: !!m[4] });
  }
  return all.find(x => x.sign) || all.find(x => x.unit) || all[0] || null;
}
// Tách một lần dán thành từng thông báo: mỗi thông báo có đúng một dòng mang số tiền giao dịch.
export function split(text) {
  const lines = text.normalize('NFC').replace(/\r/g, '').split('\n'), out = [];
  let from = 0, last = -1;
  lines.forEach((l, i) => {
    const p = flat(l);
    if (/^\s*(?:nd|noi dung|mo ta)\b/.test(p) || !money(p)) return;
    if (last >= 0) {
      let cut = i;
      for (let k = i - 1; k > last; k--) if (!lines[k].trim()) { cut = k; break; }
      if (cut === i && i - 1 > last && BANKS.test(flat(lines[i - 1]))) cut = i - 1;
      out.push(lines.slice(from, cut)); from = cut;
    }
    last = i;
  });
  out.push(lines.slice(from));
  return out.map(b => b.join('\n').trim()).filter(Boolean);
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const trim = s => s.replace(/[.\-_]{2,}/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.\-_:,\/|*]+|[\s.\-_:,\/|*]+$/g, '');
// Bỏ mã giao dịch: từ dài có nhiều chữ số.
const tidy = s => trim(s.replace(/[\p{L}\d]+/gu, w => w.length >= 6 && (w.match(/\d/g) || []).length >= 4 ? '' : w).replace(/\b(?:MBVCB|IBFT|NAPAS)\b/gi, ''));
function until(t, p, at, re) { const m = re.exec(p.slice(at)); return t.slice(at, m ? at + m.index : undefined); }

function when(p, now) {
  const today = dayKey(now), t = p.match(/(?<!\d)([01]?\d|2[0-3])[:h]([0-5]\d)(?!\d)/);
  let date = '';
  for (const m of p.matchAll(/(?<![\d.,])(\d{1,2})(?:\/(\d{1,2})(?:\/(\d{4}|\d{2}))?|[-.](\d{1,2})[-.](\d{4}|\d{2}))(?![\d\/])/g)) {
    const d = +m[1], mo = +(m[2] || m[4]) - 1, yy = m[3] || m[5], y = yy ? (yy.length === 2 ? 2000 : 0) + +yy : now.getFullYear();
    let x = new Date(y, mo, d);
    if (x.getMonth() !== mo || x.getDate() !== d) continue;
    if (!yy && dayKey(x) > today) x = new Date(y - 1, mo, d);
    date = dayKey(x); break;
  }
  return { date: date && date <= today ? date : today, dated: !!date, time: t ? t[1].padStart(2, '0') + ':' + t[2] : '' };
}
const hash = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + b.toString(36); };

function where(t, p) {
  const shop = /thanh toan|chi tieu|giao dich|\bthe\b|\bgd\b|\bpos\b|\bqr\b|\bmua\b/.test(p) && /(?<!hien)(?:^|\s)tai\s+(?!khoan|ngan hang|atm\b|quay\b|nha\b)/.exec(p);
  if (shop) {
    let s = tidy(until(t, p, shop.index + shop[0].length, /\s(?:luc|ngay|vao|bang|so tien|voi|gia tri)\s|[;|\n]|[.,](?:\s|$)/));
    for (let m; (m = CITY.exec(flat(s))) && m.index;) s = s.slice(0, m.index);
    const f = flat(s), brand = BRANDS.find(([k]) => f.replace('win mart', 'winmart').startsWith(k));
    if (s) return { note: brand ? brand[1] : s, shop: true };
  }
  for (const re of LABEL) {
    const m = re.exec(p); if (!m) continue;
    const s = tidy(until(t, p, m.index + m[0].length, STOP));
    if (s) return { note: s, shop: false };
  }
  const rest = t.split('\n').filter(l => { const f = flat(l).trim(); return f && !money(f) && !BANKS.test(f) && !/^(?:tk|tai khoan|so tk|so du|sd|the|thoi gian|ngay|luc|\d)/.test(f); });
  if (t.includes('\n') && rest.length) return { note: tidy(rest.at(-1)), shop: false };
  const who = /(?:^|\s)tu\s+(?!tk|tai khoan|the\b)/.exec(p);
  return { note: who ? tidy(until(t, p, who.index + who[0].length, /[.,;|\n]|\s(?:luc|ngay|vao)\s/)) : '', shop: false };
}
// Phần chữ dùng để đoán nhóm: bỏ tên người chuyển và những cụm dễ gây nhầm.
function clue(note) {
  const name = /^(?:[A-Z]+ ){2,6}(?:chuyen (?:tien|khoan)|chuyen|ck)\b/i.exec(strip(note));
  if (name && /^(?:[A-Z]+ ){2}/.test(strip(note)) && !/^(?:tien|thanh toan|tra|mua|dong)\b/i.test(strip(note))) note = note.slice(name[0].length);
  return note.replace(/\bwww\.|\.(?:com|vn|net)\b|(?:internet|mobile) ?banking|thanh pho|tien phong bank/gi, ' ');
}
function why(e, p, book) {
  if ([...book.items, ...book.wait].some(x => x.sig === e.sig)) return 'dup';
  if (!e.shop && (/(?:thanh toan|tra no|tra) (?:du no |no |sao ke )*(?:cho )?(?:the )?tin dung|du no the/.test(p) || (e.type === 'in' && /(?:nhan|ghi nhan)[^.]*thanh toan[^.]*\bthe\b|\bthe\b[^.]*(?:nhan|ghi nhan)[^.]*thanh toan/.test(p)))) return 'card';
  if (e.type === 'out' && /rut tien|\batm\b/.test(p) && !e.shop) return 'atm';
  if (/chuyen (?:tien |khoan )?(?:noi bo|giua (?:hai|2|cac) (?:tk|tai khoan))|(?:sang|qua|vao) (?:tk|tai khoan) (?:cua )?(?:minh|toi)\b/.test(p)) return 'own';
  const near = d => Math.abs(new Date(d + 'T00:00') - new Date(e.date + 'T00:00')) <= 5 * 864e5, type = x => book.cats.find(c => c.id === x.cat)?.type;
  if (book.items.some(x => x.rec && x.amount === e.amount && type(x) === e.type && near(x.date)) || book.recs.some(r => r.amount === e.amount && type(r) === e.type && near(r.next))) return 'rec';
  return '';
}
function one(text, book, now) {
  const t = text.normalize('NFC'), p = flat(t), m = money(p);
  if (!m || /khong thanh cong|chua thanh cong|that bai|bi tu choi/.test(p) || (!m.sign && /\botp\b|ma xac (?:thuc|nhan)/.test(p))) return null;
  const type = m.sign ? (m.sign === '+' ? 'in' : 'out') : /(?:da|vua|duoc) nhan|nhan (?:duoc|tien)|duoc cong|ghi co\b|hoan tien/.test(p) ? 'in' : 'out';
  const { note: raw, shop } = where(t, p), note = cap(raw.slice(0, 120).trim());
  const labels = LABEL.map(re => p.search(re)).filter(i => i > 0), head = when(labels.length ? p.slice(0, Math.min(...labels)) : p, now), at = head.dated ? head : when(p, now);
  const how = /\bqr\b/.test(p) ? '' : shop || /chi tieu|quet the|\bpos\b/.test(p) ? 'card' : /chuyen|\bck\b/.test(p) || note ? 'move' : '';
  const e = { type, amount: m.n, cat: '', sub: '', note, from: note, date: at.date, time: at.time || head.time, how, shop, sig: hash(at.date + p.replace(/\s+/g, '')), skip: '' };
  const key = flat(note), same = key && book.items.findLast(x => flat(x.from || x.note) === key && book.cats.some(c => c.id === x.cat && c.type === type));
  const oldDebt = same?.cat === 'khac' && !same.sub && repayment(clue(note), book);
  const g = oldDebt || same || guess(clue(note), book, [], type, VAGUE);
  if (same || g.hit) { e.cat = g.cat; e.sub = g.sub || ''; }
  e.skip = why(e, p, book);
  return e;
}
const mins = e => +e.time.slice(0, 2) * 60 + +e.time.slice(3);
// book: dữ liệu của app. bad: số đoạn không phải giao dịch (mã OTP, giao dịch lỗi, chữ khác).
export function readBank(text, book, now = new Date()) {
  const list = []; let bad = 0;
  for (const b of split(text)) {
    const e = one(b, book, now); if (!e) { bad++; continue; }
    if (list.some(x => x.sig === e.sig)) e.skip = 'dup';
    // Cùng số tiền, một ra một vào, cách nhau vài phút: chuyển giữa hai tài khoản của mình.
    const twin = !e.skip && e.how !== 'card' && e.time && [...list, ...book.wait].find(x => !x.skip && x.type !== e.type && x.amount === e.amount && x.date === e.date && x.time && x.how !== 'card' && Math.abs(mins(x) - mins(e)) <= 10);
    if (twin) { e.skip = 'own'; if (list.includes(twin)) twin.skip = 'own'; }
    list.push(e);
  }
  return { list, bad };
}
