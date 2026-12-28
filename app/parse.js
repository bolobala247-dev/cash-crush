// Đọc một câu như "ăn tối 65k", "lương 18tr", "lunch 65k yesterday" thành thu/chi, số tiền, nhóm, ngày, ghi chú.
export const DEFAULT_CATS = [['an', 'out'], ['di', 'out'], ['nha', 'out'], ['mua', 'out'], ['khac', 'out'], ['luong', 'in'], ['lamthem', 'in'], ['thuong', 'in'], ['duoccho', 'in'], ['thukhac', 'in']];
const WORDS = {
  an: 'ăn,uống,ăn sáng,ăn trưa,ăn tối,ăn vặt,phở,bún,bánh mì,bánh,cơm,cơm trưa,cơm tối,xôi,cháo,mì,lẩu,nướng,gà,hải sản,cà phê,cafe,trà sữa,trà đá,trà,nước mía,sinh tố,bia,nhậu,đi chợ,rau,thịt,trái cây,kem,pizza,đồ ăn,lương thực,food,breakfast,lunch,dinner,snack,coffee,tea,beer,drinks,groceries,restaurant',
  di: 'xăng,đổ xăng,grab,taxi,xe ôm,xe buýt,xe bus,vé xe,vé tàu,vé máy bay,gửi xe,giữ xe,rửa xe,sửa xe,thay nhớt,đỗ xe,cầu đường,xanh sm,tàu điện,fuel,petrol,bus,train,flight,parking,uber',
  nha: 'tiền nhà,thuê nhà,tiền điện,tiền nước,điện,wifi,internet,tiền mạng,mạng,ga,gas,bình gas,chung cư,phí quản lý,sửa nhà,nước giặt,dọn nhà,rác,rent,electricity,water bill',
  mua: 'mua,siêu thị,quần,áo,giày,dép,túi,shopee,lazada,tiki,điện thoại,mỹ phẩm,son,sách,đồ chơi,quà,tai nghe,shopping,clothes,shoes,book,phone,gift for',
  khac: 'trả lương,trả nợ,cho vay,cho mẹ,cho bố,cho con,mừng cưới,lì xì cho',
  luong: 'lương,tiền lương,nhận lương,lương tháng,salary,paycheck,wage', lamthem: 'làm thêm,freelance,việc ngoài,tăng ca,side job,overtime', thuong: 'thưởng,tiền thưởng,thưởng tết,bonus',
  duoccho: 'được cho,mẹ cho,bố cho,ba cho,ông cho,bà cho,lì xì,gift from,gift money', thukhac: 'hoàn tiền,bán đồ,bán hàng,tiền bán,tiền lãi,lãi tiết kiệm,trúng số,được trả,thu nhập,thu tiền,refund,sold,interest,income,cashback',
};
export const MAX = 99999999999;
export const strip = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const words = s => ' ' + s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
export const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const other = type => type === 'in' ? 'thukhac' : 'khac';

// cats: danh sách nhóm {id, type, name}. type: chỉ đoán trong thu hoặc chi, bỏ trống thì đoán cả hai.
export function guess(note, cats, past = [], type) {
  const w = words(note), pool = cats.filter(c => !type || c.type === type);
  let best = pool.find(c => c.id === other(type || 'out')), len = 0;
  if (w.trim()) {
    const same = past.findLast(e => words(e.note) === w && pool.some(c => c.id === e.cat));
    if (same) return { cat: same.cat, type: same.type };
    const plain = strip(w) === w; // gõ không dấu thì so không dấu
    for (const c of pool) for (const k of [...(WORDS[c.id] || '').split(','), ...(c.name ? [words(c.name).trim()] : [])]) {
      const key = plain ? strip(k) : k;
      if (k && key.length > len && w.includes(' ' + key + ' ')) { best = c; len = key.length; }
    }
  }
  return { cat: best.id, type: best.type };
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

export function parse(text, cats, past = [], today = new Date()) {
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
  return { amount, note, date, ...guess(note, cats, past, type) };
}
