// Đọc một câu như "ăn tối 65k", "lương 18tr", "lunch 65k yesterday" thành thu/chi, số tiền, nhóm, nhóm nhỏ, ngày, ghi chú.
// Khoá là mã nhóm hoặc mã nhóm nhỏ. Dấu ! đứng trước: chỉ khớp khi gõ đủ dấu, vì bỏ dấu sẽ trùng từ khác.
const WORDS = {
  an: 'ăn,uống,đồ ăn,đồ uống,ăn uống,food,drinks',
  cho: '!chợ,đi chợ,siêu thị,rau,thịt,trứng,gạo,trái cây,hoa quả,lương thực,groceries,supermarket,winmart,win mart,tops market,coopmart,co opmart,lotte mart,big c,bách hoá xanh,bách hóa xanh',
  anngoai: 'ăn sáng,ăn trưa,ăn tối,ăn vặt,ăn ngoài,phở,bún,bánh mì,bánh,cơm,cơm trưa,cơm tối,xôi,cháo,mì,lẩu,nướng,!gà,hải sản,bia,nhậu,kem,pizza,nhà hàng,quán ăn,grabfood,grab food,shopeefood,shopee food,breakfast,lunch,dinner,snack,beer,restaurant',
  caphe: 'cà phê,cafe,coffee,highlands,highlands coffee,phúc long,starbucks,trà sữa,trà đá,!trà,nước mía,sinh tố,tea',
  di: 'xe buýt,xe bus,vé xe,vé tàu,vé máy bay,rửa xe,sửa xe,thay nhớt,cầu đường,tàu điện,đi lại,bus,train,flight',
  xang: 'xăng,đổ xăng,fuel,petrol', grab: 'grab,taxi,xe ôm,xanh sm,uber,gojek', guixe: 'gửi xe,giữ xe,đỗ xe,parking',
  nha: 'ga,gas,bình gas,chung cư,phí quản lý,sửa nhà,nước giặt,dọn nhà,!rác,tiền rác',
  tiennha: 'tiền nhà,thuê nhà,tiền trọ,tiền phòng,rent', diennuoc: 'tiền điện,tiền nước,tiền điện nước,điện nước,!điện,electricity,water bill', internet: 'wifi,internet,tiền mạng,!mạng',
  mua: 'mua,mua sắm,shopee,lazada,tiki,điện thoại,!sách,mua sách,đồ chơi,!quà,mua quà,tai nghe,shopping,book,phone,gift for',
  quanao: 'quần,!áo,quần áo,áo khoác,áo thun,áo sơ mi,giày,!dép,!túi,túi xách,clothes,shoes', lamdep: 'mỹ phẩm,son,cắt tóc,làm tóc,làm móng,nail,spa,haircut,makeup', canhan: 'dầu gội,sữa tắm,kem đánh răng,bàn chải,khăn giấy,đồ dùng cá nhân,shampoo,toothpaste',
  giaitri: 'giải trí,entertainment', dichvu: 'netflix,spotify,youtube premium,icloud,google one,subscription', vuichoi: 'xem phim,phim,vé xem phim,karaoke,du lịch,game,chơi game,khu vui chơi,vui chơi,concert,movie,movies,travel',
  suckhoe: 'thuốc,nhà thuốc,mua thuốc,khám,khám bệnh,bệnh viện,viện phí,bác sĩ,nha khoa,nhổ răng,tập gym,gym,bảo hiểm y tế,sức khoẻ,sức khỏe,medicine,doctor,dentist,pharmacy,hospital',
  giaoduc: 'học phí,học thêm,đóng học,khoá học,khóa học,sách giáo khoa,học tiếng anh,giáo dục,tuition,course,school',
  khac: 'trả lương,cho vay,cho mẹ,cho bố,cho con,mừng cưới,lì xì cho',
  luong: 'lương,tiền lương,nhận lương,lương tháng,salary,paycheck,wage', lamthem: 'làm thêm,freelance,việc ngoài,tăng ca,side job,overtime', thuong: 'thưởng,tiền thưởng,thưởng tết,bonus',
  duoccho: 'được cho,mẹ cho,bố cho,ba cho,ông cho,bà cho,lì xì,gift from,gift money', thukhac: 'hoàn tiền,bán đồ,bán hàng,tiền bán,tiền lãi,lãi tiết kiệm,trúng số,được trả,thu nhập,thu tiền,refund,sold,interest,income,cashback',
};
const WEAK = new Set(['ăn', 'uống', 'mua']); // từ chung chung, nhường cho từ cụ thể hơn
export const MAX = 99999999999;
export const strip = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const words = s => ' ' + s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
export const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const other = type => type === 'in' ? 'thukhac' : 'khac';

// Chỉ nhận cụm từ trả nợ rõ nghĩa, tránh nhầm mua hàng bằng thẻ với trả dư nợ.
export function repayment(note, book) {
  const t = strip(words(note)).trim().replace(/^(?:ck|chuyen khoan|chuyen tien|toi|minh) /, '');
  let id;
  if (/^(?:tra (?:no |du no )?(?:the|tin dung)|(?:thanh toan |tat toan )?du no the|thanh toan (?:no |sao ke )?(?:the )?tin dung|credit card payment)\b/.test(t) && !/\b(?:tai|at) /.test(t)) id = 'nothe';
  else if (/^(?:(?:dong |thanh toan )?tra gop|installments?)\b/.test(t)) id = 'tragop';
  else if (/^(?:(?:tra |dong |thanh toan |tra tien )?lai vay|tra lai ngan hang|loan interest)\b/.test(t)) id = 'laivay';
  else if (/^(?:tra no|tra tien vay|thanh toan no|tat toan khoan vay|debt repayment|loan repayment|pay back)\b/.test(t)) id = /\b(?:ngan hang|khoan vay|loan repayment)\b/.test(t) ? '' : 'nocanhan';
  else return null;
  if (!book.cats.some(c => c.id === 'trano' && c.type === 'out')) return null;
  const sub = id && book.subs.find(b => b.id === id);
  return { cat: sub?.cat || 'trano', sub: sub?.id || '', type: 'out', hit: true };
}

// book: {cats: [{id, type, name}], subs: [{id, cat, name}]}. type: chỉ đoán trong thu hoặc chi, bỏ trống thì đoán cả hai.
// hit: có tìm thấy căn cứ để đoán hay không.
// skip: những chữ không dùng để đoán.
export function guess(note, book, past = [], type, skip) {
  const w = words(note), pool = new Map(book.cats.filter(c => !type || c.type === type).map(c => [c.id, c]));
  const none = { cat: other(type || 'out'), sub: '', type: type || 'out', hit: false };
  if (!w.trim()) return none;
  const same = past.findLast(e => pool.has(e.cat) && words(e.note) === w);
  if (type !== 'in' && (!same || (same.cat === 'khac' && !same.sub))) {
    const debt = repayment(note, book);
    if (debt) return debt;
    if (/^(?:duoc|nhan tien) tra no\b/.test(strip(w).trim()) && !type && pool.has('thukhac')) return { cat: 'thukhac', sub: '', type: 'in', hit: true };
  }
  if (same) return { cat: same.cat, sub: same.sub || '', type: pool.get(same.cat).type, hit: true };
  const plain = strip(w) === w; // gõ không dấu thì so không dấu
  let best = none, top = 0;
  const targets = [...[...pool.values()].map(c => ({ id: c.id, name: c.name, cat: c.id, sub: '' })), ...book.subs.filter(s => pool.has(s.cat)).map(s => ({ id: s.id, name: s.name, cat: s.cat, sub: s.id }))];
  for (const t of targets) for (let k of [...(WORDS[t.id] || '').split(','), ...(t.name ? [words(t.name).trim()] : [])]) {
    const strict = k[0] === '!'; if (strict) k = k.slice(1);
    const key = plain && !strict ? strip(k) : k;
    if (!key || skip?.has(k) || !w.includes(' ' + key + ' ')) continue;
    const score = WEAK.has(k) ? .5 : key.length + (key === k ? .2 : 0) + (t.sub ? .1 : 0);
    if (score > top) { top = score; best = { cat: t.cat, sub: t.sub, type: pool.get(t.cat).type, hit: true }; }
  }
  return best;
}

const num = s => /^\d{1,3}([.,]\d{3})+$/.test(s) ? +s.replace(/[.,]/g, '') : parseFloat(s.replace(',', '.'));
const E = '(?![\\p{L}\\p{N}])', B = '(?<![\\p{L}\\p{N}.,])', K = '(?:k|nghìn|nghin|ngàn|ngan|thousand)', D = '(?:đồng|đ|vnd|d)?';
const RULES = [
  [new RegExp(B + '(\\d+(?:[.,]\\d+)?)\\s*(?:tỷ|tỉ|billion)' + E, 'iu'), m => parseFloat(m[1].replace(',', '.')) * 1e9],
  [new RegExp(B + '(\\d+(?:[.,]\\d+)?)\\s*(?:triệu|trieu|tr|củ|million|mil)(?:\\s*(\\d{1,3})\\s*' + K + '|(\\d{1,3})|\\s+(\\d{3}))?' + E, 'iu'),
    m => parseFloat(m[1].replace(',', '.')) * 1e6 + (m[2] ? +m[2] * 1000 : m[3] || m[4] ? +(m[3] || m[4]).padEnd(3, '0') * 1000 : 0)],
  [new RegExp(B + '(\\d+(?:[.,]\\d+)*)\\s*' + K + E, 'iu'), m => num(m[1]) * 1000],
  [new RegExp(B + '(\\d+(?:[.,]\\d+)?)m' + E, 'iu'), m => parseFloat(m[1].replace(',', '.')) * 1e6],
  [new RegExp(B + '(\\d{1,3}(?:[.,]\\d{3})+)\\s*' + D + E, 'iu'), m => num(m[1])],
  [new RegExp(B + '(\\d{4,})\\s*' + D + E, 'iu'), m => +m[1]],
  [new RegExp(B + '(\\d{1,3})' + E + '(?!.*\\d)', 'iu'), m => +m[1] * 1000], // "phở 45" là 45.000
];
const REL = [[/hôm kia|hom kia/i, -2], [/hôm qua|hom qua|yesterday/i, -1], [/hôm nay|hom nay|today/i, 0]];

export function parse(text, book, past = [], today = new Date()) {
  let t = text.normalize('NFC').trim(), date = dayKey(today), amount = 0, type;
  if (/^[+-]/.test(t)) { type = t[0] === '+' ? 'in' : 'out'; t = t.slice(1); }
  const rel = REL.find(r => r[0].test(t));
  if (rel) { date = dayKey(addDays(today, rel[1])); t = t.replace(rel[0], ' '); }
  else {
    const m = t.match(/(?:ngày\s+)?(?<!\d)(\d{1,2})\/(\d{1,2})(?!\d)/i);
    if (m) {
      let d = new Date(today.getFullYear(), m[2] - 1, +m[1]);
      if (dayKey(d) > dayKey(today)) d = new Date(today.getFullYear() - 1, m[2] - 1, +m[1]);
      if (d.getMonth() === m[2] - 1 && d.getDate() === +m[1]) { date = dayKey(d); t = t.replace(m[0], ' '); }
    }
  }
  for (const [re, val] of RULES) {
    const m = t.match(re);
    if (m) { amount = Math.min(MAX, Math.round(val(m))); t = t.replace(m[0], ' '); break; }
  }
  let note = t.replace(/\s+/g, ' ').trim();
  note = note.charAt(0).toUpperCase() + note.slice(1);
  return { amount, note, date, ...guess(note, book, past, type) };
}
