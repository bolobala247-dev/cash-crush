// Dữ liệu của app: hình dạng, kiểm tra khi đọc vào, chuyển từ bản cũ, khoản lặp lại. Không đụng tới màn hình.
import { dayKey, MAX, other, repayment } from './parse.js';
export const KEY = 'cashcrush', OLD_KEY = 'sochi', SKINS = ['vach', 'hu', 'xu'];
export const COLORS = ['#FFCB3D', '#A78FDD', '#35205E', '#D3C5F0', '#F4A3B5', '#8CCFC0', '#6F86D9', '#FFE9AD', '#FFD96A'];
const CATS = [['an', 'out', 0], ['di', 'out', 1], ['nha', 'out', 2], ['mua', 'out', 3], ['giaitri', 'out', 4], ['suckhoe', 'out', 5], ['giaoduc', 'out', 6], ['trano', 'out', 8], ['khac', 'out', 7], ['luong', 'in', 2], ['lamthem', 'in', 1], ['thuong', 'in', 0], ['duoccho', 'in', 3], ['thukhac', 'in', 7]];
const SUBS = { an: ['cho', 'anngoai', 'caphe'], di: ['xang', 'grab', 'guixe'], nha: ['tiennha', 'diennuoc', 'internet'], mua: ['quanao', 'lamdep', 'canhan'], giaitri: ['dichvu', 'vuichoi'], trano: ['nocanhan', 'nothe', 'tragop', 'laivay'] };
// wait: khoản đọc từ thông báo ngân hàng, chưa ghi vào sổ. cat rỗng: chưa rõ nhóm. skip: lý do nên bỏ qua.
// from: nơi thanh toán hoặc nội dung gốc, để lần sau đoán nhóm. sig: dấu vân của thông báo, để nhận ra khi dán hai lần.
// name rỗng: dùng tên có sẵn theo ngôn ngữ. asked: đã hỏi "đang có bao nhiêu tiền" chưa.
export const blank = () => ({
  v: 2, debtGroups: true, skin: null, lang: null, asked: false, start: 0,
  cats: CATS.map(([id, type, c]) => ({ id, type, name: '', color: COLORS[c] })),
  subs: Object.entries(SUBS).flatMap(([cat, ids]) => ids.map(id => ({ id, cat, name: '' }))),
  items: [], recs: [], wait: [],
});
const BUILTIN = new Set([...CATS.map(c => c[0]), ...Object.values(SUBS).flat()]);
export const newId = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && dayKey(new Date(s + 'T00:00')) === s;
const okAmount = n => Number.isInteger(n) && n > 0 && n <= MAX;
const idOf = v => String(v ?? '').replace(/[^\w-]/g, '').slice(0, 40);
const text = (v, n) => String(v ?? '').slice(0, n);

// Trả về dữ liệu sạch, hoặc null nếu không phải dữ liệu của app.
export function clean(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const old = Array.isArray(raw.expenses);
  if (!old && !(raw.v === 2 && Array.isArray(raw.items))) return null;
  const s = blank(), seen = new Set();
  const fresh = id => id && !seen.has(id) && seen.add(id);
  if (SKINS.includes(raw.skin)) s.skin = raw.skin;
  if (!old) {
    if (raw.lang === 'vi' || raw.lang === 'en') s.lang = raw.lang;
    s.asked = !!raw.asked;
    if (Number.isSafeInteger(raw.start)) s.start = raw.start;
    if (Array.isArray(raw.cats)) {
      const base = s.cats;
      s.cats = raw.cats.filter(c => c && (c.type === 'in' || c.type === 'out')).map(c => ({ id: idOf(c.id), type: c.type, name: text(c.name, 40), color: COLORS.includes(c.color) ? c.color : COLORS[7] })).filter(c => (c.name || BUILTIN.has(c.id)) && fresh(c.id));
      for (const t of ['out', 'in']) if (!s.cats.some(c => c.id === other(t) && c.type === t)) s.cats = [...s.cats.filter(c => c.id !== other(t)), base.find(c => c.id === other(t))];
    }
    const outs = new Set(s.cats.filter(c => c.type === 'out').map(c => c.id));
    s.subs = (Array.isArray(raw.subs) ? raw.subs : s.subs).filter(Boolean).map(b => ({ id: idOf(b.id), cat: idOf(b.cat), name: text(b.name, 40) })).filter(b => outs.has(b.cat) && (b.name || BUILTIN.has(b.id)) && fresh(b.id));
    // Chỉ bổ sung cho sổ cũ. Không tạo lại nhóm mà người dùng đã xoá.
    if (!raw.debtGroups && !s.cats.some(c => c.id === 'trano') && fresh('trano')) {
      const defaults = blank();
      s.cats.splice(s.cats.findIndex(c => c.id === 'khac'), 0, defaults.cats.find(c => c.id === 'trano'));
      s.subs.push(...defaults.subs.filter(b => b.cat === 'trano' && fresh(b.id)));
    }
    if (raw.hideReview === true) s.hideReview = true;
  }
  const cats = new Set(s.cats.map(c => c.id)), subs = new Map(s.subs.map(b => [b.id, b.cat])), ids = new Set();
  const entry = e => {
    const cat = cats.has(e.cat) ? e.cat : 'khac', sub = subs.get(e.sub) === cat ? e.sub : '';
    let id = idOf(e.id); if (!id || ids.has(id)) id = newId(); ids.add(id);
    return { id, amount: e.amount, cat, sub, note: text(e.note, 120) };
  };
  s.items = (old ? raw.expenses : raw.items).filter(e => e && okAmount(e.amount) && isDate(e.date)).map(e => ({ ...entry(e), date: e.date, at: +e.at || 0, ...(e.rec ? { rec: idOf(e.rec) } : {}), ...(e.sig ? { from: text(e.from, 120), sig: idOf(e.sig) } : {}) }));
  if (!old && Array.isArray(raw.recs)) s.recs = raw.recs.filter(r => r && okAmount(r.amount) && Number.isInteger(r.day) && r.day > 0 && r.day < 32 && isDate(r.next)).map(r => ({ ...entry(r), day: r.day, next: r.next }));
  const typeOf = new Map(s.cats.map(c => [c.id, c.type]));
  if (!old && Array.isArray(raw.wait)) s.wait = raw.wait.filter(w => w && okAmount(w.amount) && isDate(w.date) && (w.type === 'in' || w.type === 'out')).map(w => {
    const e = entry(w), known = typeOf.get(w.cat) === w.type;
    return { ...e, cat: known ? e.cat : '', sub: known ? e.sub : '', type: w.type, from: text(w.from, 120), date: w.date, time: /^\d\d:\d\d$/.test(w.time) ? w.time : '', how: ['card', 'move'].includes(w.how) ? w.how : '', shop: !!w.shop, sig: idOf(w.sig), skip: ['dup', 'card', 'atm', 'own', 'rec'].includes(w.skip) ? w.skip : '' };
  });
  return s;
}
export function load(store) {
  for (const k of [KEY, OLD_KEY]) { try { const s = clean(JSON.parse(store.getItem(k))); if (s) return s; } catch {} }
  return blank();
}

// Không tự chuyển giao dịch đã ghi. Chỉ đề xuất các khoản Khác chưa có nhóm nhỏ.
export function debtCandidates(book) {
  const rows = [];
  for (const e of book.items) {
    if (e.cat !== 'khac' || e.sub) continue;
    const target = repayment(e.note, book);
    if (target?.cat === 'trano') rows.push({ e, target });
  }
  return rows;
}

// Khoản lặp lại: next là ngày sẽ ghi lần tới. Tháng thiếu ngày 29, 30, 31 thì ghi vào ngày cuối tháng.
const onDay = (y, m, day) => dayKey(new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate())));
export const nextMonth = (date, day) => onDay(+date.slice(0, 4), +date.slice(5, 7), day);
export const sameMonth = (date, day) => onDay(+date.slice(0, 4), +date.slice(5, 7) - 1, day);
export const firstDue = (day, today) => { const d = sameMonth(today, day); return d >= today ? d : nextMonth(today, day); };
export function runRecs(s, today) {
  let n = 0;
  for (const r of s.recs) while (r.next <= today && n < 500) {
    s.items.push({ id: newId() + n, amount: r.amount, cat: r.cat, sub: r.sub, note: r.note, date: r.next, at: 0, rec: r.id });
    r.next = nextMonth(r.next, r.day); n++;
  }
  return n;
}
