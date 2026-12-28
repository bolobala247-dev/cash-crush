import { CATS, catName, parse, guessCat, dayKey, MAX } from './parse.js';
import { tally, jar, coin, icon, pack } from './art.js';

/* ---------- dữ liệu ---------- */
const KEY = 'sochi';
const SKINS = {
  vach: { name: 'Vạch', line: 'Gõ một câu là xong, mỗi ngày một vạch', bar: '#ffffff', art: () => tally() },
  hu: { name: 'Hũ', line: 'Nhìn mực nước là biết còn bao nhiêu', bar: '#E3EEE8', art: () => jar(.5, '#103A30', '#1C6A55', 5) },
  xu: { name: 'Xu', line: 'Nhóm nào tốn nhiều, đồng xu to ra', bar: '#ffffff', art: () => coin() },
};
const COIN = { an: ['#FFCB3D', '#35205E'], nha: ['#35205E', '#fff'], mua: ['#E4DCF5', '#35205E'], di: ['#B9A5E6', '#35205E'], khac: ['#FFE9AD', '#35205E'] };
const blank = () => ({ v: 1, skin: null, budgets: Object.fromEntries(CATS.map(c => [c.id, 0])), expenses: [] });
const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && dayKey(new Date(s + 'T00:00')) === s;
const okAmount = n => Number.isInteger(n) && n >= 0 && n <= MAX;
function clean(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.expenses)) return null;
  const s = blank();
  if (Object.hasOwn(SKINS, raw.skin)) s.skin = raw.skin;
  for (const c of CATS) if (okAmount(raw.budgets?.[c.id])) s.budgets[c.id] = raw.budgets[c.id];
  s.expenses = raw.expenses.filter(e => e && okAmount(e.amount) && e.amount > 0 && isDate(e.date) && Object.hasOwn(s.budgets, e.cat))
    .map((e, k) => ({ id: String(e.id || 'n' + k).replace(/[^\w-]/g, ''), amount: e.amount, cat: e.cat, note: String(e.note || '').slice(0, 120), date: e.date, at: +e.at || 0 }));
  return s;
}
let S;
try { S = clean(JSON.parse(localStorage.getItem(KEY))) || blank(); } catch { S = blank(); }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch { toast('Không lưu được: trình duyệt đang chặn hoặc hết chỗ lưu.'); return false; }
}

/* ---------- tiện ích ---------- */
const $ = s => document.querySelector(s);
const root = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const fmt = n => String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const vnd = n => fmt(n) + ' đ';
const sum = l => l.reduce((a, e) => a + e.amount, 0);
const today = () => dayKey(new Date());
const thisMonth = () => today().slice(0, 7);
const inMonth = m => S.expenses.filter(e => e.date.startsWith(m));
const budget = () => CATS.reduce((a, c) => a + S.budgets[c.id], 0);
const daysIn = m => new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
const shift = (m, n) => dayKey(new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1)).slice(0, 7);
const monthName = m => 'Tháng ' + +m.slice(5) + (m.slice(0, 4) === thisMonth().slice(0, 4) ? '' : ' năm ' + m.slice(0, 4));
function dayName(d) {
  const t = new Date();
  if (d === dayKey(t)) return 'Hôm nay';
  if (d === dayKey(new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1))) return 'Hôm qua';
  return ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][new Date(d + 'T00:00').getDay()] + ', ' + +d.slice(8) + '/' + +d.slice(5, 7);
}
const label = e => e.note || catName(e.cat);
const daysLeft = () => daysIn(thisMonth()) - +today().slice(8);
let toastTimer, undo;
function toast(msg, onUndo) {
  undo = onUndo;
  const t = $('#toast');
  t.innerHTML = '<span>' + esc(msg) + '</span>' + (onUndo ? '<button data-act="undo">Hoàn tác</button>' : '');
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), onUndo ? 6000 : 3000);
}
const go = h => { history.replaceState(history.state, '', h); render(); };
const goHome = () => go('#/');

/* ---------- phần dùng chung ---------- */
const head = () => `<header class="top"><a class="month" href="#/history/${thisMonth()}">${monthName(thisMonth())}${icon.right}</a><a class="ib" href="#/settings" aria-label="Cài đặt">${icon.set}</a></header>`;
const sub = title => `<header class="top"><button class="ib back" data-act="back" aria-label="Quay lại">${icon.left}</button><h1>${title}</h1></header>`;
const row = e => `<a class="row" href="#/edit/${e.id}">${S.skin === 'xu' ? `<i style="background:${COIN[e.cat][0]}"></i>` : ''}<span>${esc(label(e))}</span><b>${fmt(e.amount)}</b></a>`;
function groups(list) {
  const by = {};
  [...list].sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at).forEach(e => (by[e.date] ||= []).push(e));
  return Object.entries(by).map(([d, l]) => `<section><div class="day"><span>${dayName(d)}</span><span>${fmt(sum(l))}</span></div>${l.map(row).join('')}</section>`).join('');
}
function leftLine() {
  if (!budget()) return '<a href="#/settings">Đặt ngân sách tháng</a>';
  const left = budget() - sum(inMonth(thisMonth())), n = daysLeft();
  if (left < 0) return 'Đã vượt ngân sách ' + vnd(left);
  return 'Còn ' + vnd(left) + (n ? ' cho ' + n + ' ngày tới' : ' trong hôm nay');
}

/* ---------- trang chính ---------- */
let lastLevel = null;
const HOME = {
  vach() {
    const m = thisMonth(), list = inMonth(m), n = daysIn(m), t = +today().slice(8);
    const per = Array(n + 1).fill(0); list.forEach(e => per[+e.date.slice(8)] += e.amount);
    const max = Math.max(...per, 1), step = 336 / (n - 1), x = d => 3 + (d - 1) * step;
    const bars = per.slice(1).map((v, k) => {
      const d = k + 1, h = v ? Math.max(8, v / max * 122) : .1;
      return `<path d="M${x(d).toFixed(1)} 128v-${h.toFixed(1)}" stroke-width="${d === t ? 5 : 3}" opacity="${d === t ? 1 : v ? .4 : .28}"/>`;
    }).join('');
    const p = x(t) / 342 * 100;
    return `<main class="page pad-b">${head()}<div class="big">${vnd(sum(list))}</div><p class="soft">${leftLine()}</p>
      <svg class="bars" viewBox="0 0 342 132" stroke="currentColor" stroke-linecap="round" role="img" aria-label="Chi tiêu từng ngày trong tháng">${bars}</svg>
      <div class="axis"><span ${p < 18 ? 'hidden' : ''}>1</span><b style="left:${Math.min(92, Math.max(8, p))}%">Hôm nay</b><span class="end" ${p > 82 ? 'hidden' : ''}>${n}</span></div>
      ${list.length ? groups(list) : '<p class="empty">Chưa có khoản nào tháng này. Gõ thử “phở 45k” ở ô bên dưới.</p>'}</main>
      <a class="ask" href="#/add">Ghi khoản chi, ví dụ “phở 45k”</a>`;
  },
  hu() {
    const list = inMonth(thisMonth()), B = budget(), left = B - sum(list), n = daysLeft();
    const lv = B ? Math.max(0, left / B) : 0;
    const body = dry => {
      const jars = CATS.map(c => {
        const b = S.budgets[c.id], l = b - sum(list.filter(e => e.cat === c.id));
        const txt = B ? (l < 0 ? 'Vượt ' : '') + fmt(l) : fmt(l);
        return `<a class="jr" ${dry ? `href="#/history/${thisMonth()}/${c.id}"` : ''}>${jar(b ? l / b : 0, 'currentColor', dry ? '#1C6A55' : '#9FD3BF')}<span>${c.name}</span><b>${txt}</b></a>`;
      }).join('');
      return `<div class="hu-body">${dry ? head() : head().replace(/href="[^"]*"/g, '')}<div class="jars">${jars}</div>
        <div class="hu-left"><div>${!B ? 'Đã chi' : left < 0 ? 'Đã vượt' : 'Còn lại'}</div><strong style="--n:${vnd(left).length}">${vnd(left)}</strong></div>
        <div class="hu-foot">${B ? (left > 0 && n ? `<p><span>Mỗi ngày tới</span><b>${vnd(Math.floor(left / n / 1000) * 1000)}</b></p>` : '') : `<p><a ${dry ? 'href="#/settings"' : ''}>Đặt ngân sách để đổ đầy hũ</a></p>`}<p><span>Hôm nay đã chi</span><b>${vnd(sum(list.filter(e => e.date === today())))}</b></p></div></div>`;
    };
    const from = lastLevel ?? lv; lastLevel = lv;
    requestAnimationFrame(() => requestAnimationFrame(() => { const w = $('.water'); if (w) w.style.height = lv * 100 + '%'; }));
    return `<main class="hu">${body(true)}<div class="water" style="height:${from * 100}%" aria-hidden="true">${body(false)}</div><a class="btn hu-btn" href="#/add">Ghi khoản chi</a></main>`;
  },
  xu() {
    const list = inMonth(thisMonth()), td = list.filter(e => e.date === today());
    const cs = CATS.map(c => ({ c, v: sum(list.filter(e => e.cat === c.id)) })).filter(x => x.v).sort((a, b) => b.v - a.v);
    const pos = pack(cs.map(x => x.v), 342, 300);
    const balls = cs.map(({ c, v }, k) => {
      const p = pos[k];
      return `<a class="ball" href="#/history/${thisMonth()}/${c.id}" aria-label="${c.name} ${vnd(v)}" style="left:${(p.x - p.r) / 3.42}%;top:${(p.y - p.r) / 3}%;width:${p.r * 2 / 3.42}%;height:${p.r * 2 / 3}%;background:${COIN[c.id][0]};color:${COIN[c.id][1]};font-size:${Math.max(11, Math.min(18, p.r / 5.6))}px"><span>${c.name}</span>${p.r > 40 ? `<b>${fmt(v)}</b>` : ''}</a>`;
    }).join('');
    return `<main class="page pad-b">${head()}<div class="big">${vnd(sum(list))}</div><p class="soft">${leftLine()}</p>
      ${cs.length ? `<div class="balls">${balls}</div>` : '<div class="nocoin"><i></i><p>Chưa có khoản nào tháng này.<br>Bấm dấu cộng để thêm đồng xu đầu tiên.</p></div>'}
      ${td.length ? groups(td) : cs.length ? '<p class="empty">Hôm nay chưa chi gì.</p>' : ''}</main>
      <a class="fab" href="#/add" aria-label="Ghi khoản chi">${icon.plus}</a>`;
  },
};

/* ---------- ghi / sửa ---------- */
let D; // bản nháp
function openDraft(id) {
  const e = id && S.expenses.find(x => x.id === id);
  if (id && !e) return false;
  D = e ? { ...e, text: (e.note + ' ' + fmt(e.amount) + 'đ').trim(), catSet: true, dateSet: true } : { amount: 0, cat: 'an', note: '', date: today(), text: '', catSet: false, dateSet: false };
  return true;
}
const dateField = () => `<label class="date"><span id="dname">${dayName(D.date)}</span><input type="date" id="date" value="${D.date}" max="${today()}" aria-label="Ngày chi"></label>`;
const cats = () => `<div class="cats" role="group" aria-label="Nhóm chi">${CATS.map(c => {
  const m = D.date.slice(0, 7), b = S.budgets[c.id];
  const art = S.skin === 'hu' ? jar(b ? (b - sum(inMonth(m).filter(e => e.cat === c.id && e.id !== D.id))) / b : 0, 'currentColor', 'var(--lv)') : S.skin === 'xu' ? `<i style="background:${COIN[c.id][0]}"></i>` : '';
  return `<button data-act="cat" data-id="${c.id}" aria-pressed="${D.cat === c.id}">${art}<span>${c.name}</span></button>`;
}).join('')}</div>`;
const keypad = () => `<div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0'].map(k => `<button data-act="key" data-k="${k}">${k}</button>`).join('')}<button data-act="key" data-k="del" aria-label="Xoá một số">${icon.del}</button></div>`;
function addView() {
  const top = `<header class="top"><button class="ib back" data-act="back" aria-label="Đóng">${icon.close}</button>${D.id ? '<button class="txt" data-act="remove">Xoá khoản này</button>' : ''}</header>`;
  const saveBtn = '<button class="btn" id="save" data-act="save"></button>';
  if (S.skin === 'vach') return `<main class="page add">${top}
    <textarea id="text" rows="2" maxlength="140" enterkeyhint="done" autocapitalize="off" autocomplete="off" placeholder="phở 45k" aria-label="Khoản chi">${esc(D.text)}</textarea>
    <dl><dt>Số tiền</dt><dd id="famt"></dd><dt>Ngày</dt><dd>${dateField()}</dd><dt>Ghi chú</dt><dd id="fnote"></dd></dl>${cats()}${saveBtn}</main>`;
  const note = `<input id="note" value="${esc(D.note)}" maxlength="120" placeholder="Thêm ghi chú" autocomplete="off" enterkeyhint="done" aria-label="Ghi chú">`;
  if (S.skin === 'hu') return `<main class="page add fit">${top}<div class="amt" id="amt"></div>${note}${cats()}<div class="line"><span id="after"></span>${dateField()}</div><div class="grow"></div>${keypad()}${saveBtn}</main>`;
  return `<main class="page add fit">${top}<div class="cbox"><i id="disc"></i><div class="amt" id="amt"></div>${note}</div>${cats()}<div class="line mid">${dateField()}</div><div class="grow"></div>${keypad()}${saveBtn}</main>`;
}
function paint() {
  document.querySelectorAll('.cats button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === D.cat));
  $('#dname').textContent = dayName(D.date);
  const b = $('#save'); b.disabled = !D.amount;
  b.textContent = D.id ? 'Lưu thay đổi' : D.amount ? 'Ghi ' + vnd(D.amount) : 'Nhập số tiền để ghi';
  if (S.skin === 'vach') { $('#famt').textContent = D.amount ? vnd(D.amount) : 'Chưa có'; $('#fnote').textContent = D.note || 'Không có'; $('#date').value = D.date; return; }
  const a = $('#amt'); a.textContent = S.skin === 'hu' ? vnd(D.amount) : fmt(D.amount); a.style.setProperty('--n', a.textContent.length);
  if (S.skin === 'xu') { $('#disc').style.transform = 'scale(' + (D.amount ? Math.min(1, .7 + Math.max(0, Math.log10(D.amount / 5000)) * .13) : .66) + ')'; return; }
  const bud = S.budgets[D.cat], l = bud - sum(inMonth(D.date.slice(0, 7)).filter(e => e.cat === D.cat && e.id !== D.id)) - D.amount;
  $('#after').textContent = bud ? (l < 0 ? 'Hũ này sẽ vượt ' : 'Hũ này sẽ còn ') + vnd(l) : 'Hũ này chưa có ngân sách';
}
function reparse() {
  const p = parse(D.text, new Date(), S.expenses.filter(e => e.id !== D.id));
  D.amount = p.amount; D.note = p.note;
  if (!D.catSet) D.cat = p.cat;
  if (!D.dateSet) D.date = p.date;
}
function commit() {
  if (!D.amount) return;
  const e = { id: D.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), amount: D.amount, cat: D.cat, note: D.note.trim(), date: D.date, at: D.at || Date.now() };
  const before = S.expenses;
  S.expenses = D.id ? before.map(x => x.id === e.id ? e : x) : [...before, e];
  if (!save()) { S.expenses = before; return; }
  navigator.storage?.persist?.();
  const edited = !!D.id; leave();
  toast(edited ? 'Đã lưu thay đổi' : 'Đã ghi ' + vnd(e.amount) + ' vào ' + catName(e.cat));
}

/* ---------- lịch sử, cài đặt, mở đầu ---------- */
function historyView(m, cat) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m || '')) m = thisMonth();
  if (!CATS.some(c => c.id === cat)) cat = '';
  const list = inMonth(m).filter(e => !cat || e.cat === cat);
  const chip = (id, name) => `<button data-act="go" data-to="#/history/${m}${id ? '/' + id : ''}" aria-pressed="${id === cat}">${name}</button>`;
  const nav = (n, ic, t, off) => `<button class="ib" data-act="go" data-to="#/history/${shift(m, n)}${cat ? '/' + cat : ''}" aria-label="${t}" ${off ? 'disabled' : ''}>${ic}</button>`;
  return `<main class="page">${sub('Các khoản chi')}<div class="mnav">${nav(-1, icon.left, 'Tháng trước')}<b>${monthName(m)}</b>${nav(1, icon.right, 'Tháng sau', m >= thisMonth())}</div>
    <div class="chips">${chip('', 'Tất cả')}${CATS.map(c => chip(c.id, c.name)).join('')}</div>
    <div class="total"><span>Đã chi</span><b>${vnd(sum(list))}</b></div>${list.length ? groups(list) : '<p class="empty">Không có khoản nào.</p>'}</main>`;
}
let installEvt;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function installBlock() {
  if (standalone()) return '';
  const how = installEvt ? '<button class="btn" data-act="install">Cài về máy</button>'
    : '<p class="soft">' + (isIOS() ? 'Trong Safari, bấm nút Chia sẻ rồi chọn “Thêm vào MH chính”.' : 'Mở menu của trình duyệt rồi chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”.') + '</p>';
  return '<h2>Cài về máy</h2><p class="soft">Có icon riêng, mở được khi không có mạng. Icon theo giao diện đang chọn.</p>' + how;
}
const money = (id, v, l) => `<label class="money"><span>${l}</span><input inputmode="numeric" data-b="${id}" value="${v ? fmt(v) : ''}" placeholder="0" maxlength="11" autocomplete="off"></label>`;
const settingsView = () => `<main class="page">${sub('Cài đặt')}
  <h2>Giao diện</h2><div class="skins">${Object.entries(SKINS).map(([k, s]) => `<button data-act="skin" data-id="${k}" aria-pressed="${S.skin === k}">${s.art()}<span>${s.name}</span></button>`).join('')}</div>
  <h2>Ngân sách mỗi tháng</h2>${CATS.map(c => money(c.id, S.budgets[c.id], c.name)).join('')}<div class="money sum"><span>Tổng</span><b id="btotal">${vnd(budget())}</b></div>
  <div id="install">${installBlock()}</div>
  <h2>Dữ liệu</h2><p class="soft">Các khoản chi chỉ nằm trên máy này. Xoá dữ liệu trình duyệt là mất, nên thỉnh thoảng hãy sao lưu.</p>
  <button class="li" data-act="backup">Tải bản sao lưu</button><button class="li" data-act="csv">Tải bảng tính (CSV)</button>
  <label class="li">Khôi phục từ bản sao lưu<input type="file" id="restore" accept="application/json,.json"></label>
  <button class="li" data-act="wipe">Xoá toàn bộ khoản chi</button></main>`;
const welcomeView = () => `<main class="welcome"><h1>Chọn kiểu ghi chi tiêu</h1><p>Đổi lại lúc nào cũng được, dữ liệu giữ nguyên.</p>${Object.entries(SKINS).map(([k, s]) => `<button class="w-${k}" data-act="pick" data-id="${k}"><span><b>${s.name}</b>${s.line}</span>${k === 'xu' ? coin('#FFCB3D', '#35205E', '#B9A5E6') : s.art()}</button>`).join('')}</main>`;
const startView = () => `<main class="page start"><div class="mark">${SKINS[S.skin].art()}</div><h1>Mỗi tháng bạn định chi bao nhiêu?</h1><p class="soft">App tự chia cho 5 nhóm, bạn chỉnh lại trong Cài đặt.</p>
  <input id="total" inputmode="numeric" placeholder="0" maxlength="11" autocomplete="off" aria-label="Ngân sách tháng">
  <div class="chips">${[5, 10, 15, 20].map(n => `<button data-act="preset" data-n="${n}000000">${n} triệu</button>`).join('')}</div><div class="grow"></div>
  <button class="btn" data-act="begin">Bắt đầu</button><button class="txt" data-act="later">Để sau</button></main>`;

/* ---------- điều hướng ---------- */
let depth = history.state?.d ?? 0;
const leave = () => { if (depth > 0) history.back(); else goHome(); };
function dress() {
  const k = S.skin || 'hu';
  document.documentElement.dataset.skin = S.skin || 'none';
  $('#manifest').href = 'manifest-' + k + '.json'; $('#touch').href = 'icons/' + k + '-180.png'; $('#fav').href = 'icons/' + k + '-192.png';
  $('meta[name=theme-color]').content = S.skin ? SKINS[k].bar : '#ffffff';
}
function render() {
  const [, page, a, b] = location.hash.split('/');
  dress();
  if (!S.skin) { root.innerHTML = welcomeView(); return; }
  if (page === 'add' || page === 'edit') {
    if (!openDraft(page === 'edit' ? a : null)) return goHome();
    root.innerHTML = addView(); paint();
    if (S.skin === 'vach') { const t = $('#text'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
  } else root.innerHTML = page === 'history' ? historyView(a, b) : page === 'settings' ? settingsView() : page === 'start' ? startView() : HOME[S.skin]();
  scrollTo(0, 0);
}
addEventListener('popstate', () => { depth = history.state?.d ?? 0; render(); });
document.addEventListener('click', ev => {
  const a = ev.target.closest('a[href^="#/"]');
  if (a) { ev.preventDefault(); depth++; history.pushState({ d: depth }, '', a.getAttribute('href')); render(); return; }
  const el = ev.target.closest('[data-act]'); if (el) ACT[el.dataset.act]?.(el);
});

function download(name, type, text) {
  const u = URL.createObjectURL(new Blob([text], { type })), l = document.createElement('a');
  l.href = u; l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
const ACT = {
  back: leave, save: commit,
  undo() { const f = undo; $('#toast').classList.remove('on'); undo = null; f?.(); },
  go: el => go(el.dataset.to),
  pick(el) { S.skin = el.dataset.id; save(); go(budget() || S.expenses.length ? '#/' : '#/start'); },
  skin(el) { S.skin = el.dataset.id; save(); const y = scrollY; render(); scrollTo(0, y); },
  cat(el) { D.cat = el.dataset.id; D.catSet = true; paint(); },
  key(el) {
    const k = el.dataset.k, v = k === 'del' ? Math.floor(D.amount / 10) : +(String(D.amount) + k);
    if (v <= MAX) D.amount = v; paint();
  },
  remove() {
    const before = S.expenses, id = D.id; S.expenses = before.filter(e => e.id !== id);
    if (!save()) { S.expenses = before; return; }
    leave(); toast('Đã xoá khoản chi', () => { S.expenses = before; save(); render(); });
  },
  preset(el) { $('#total').value = fmt(+el.dataset.n); },
  begin() {
    const t = +$('#total').value.replace(/\D/g, ''); if (!t) return $('#total').focus();
    let rest = t; for (const [id, p] of [['an', .42], ['di', .16], ['nha', .16], ['mua', .16]]) rest -= S.budgets[id] = Math.floor(t * p / 1000) * 1000;
    S.budgets.khac = rest; save(); goHome();
  },
  later: goHome,
  async install() { const e = installEvt; installEvt = null; await e?.prompt(); if ($('#install')) $('#install').innerHTML = installBlock(); },
  backup() { download('so-chi-' + today() + '.json', 'application/json', JSON.stringify(S, null, 1)); },
  csv() {
    const q = s => '"' + String(s).replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"';
    download('so-chi-' + today() + '.csv', 'text/csv', String.fromCharCode(65279) + 'Ngày,Nhóm,Ghi chú,Số tiền\r\n' + [...S.expenses].sort((a, b) => a.date.localeCompare(b.date)).map(e => [e.date, q(catName(e.cat)), q(e.note), e.amount].join(',')).join('\r\n'));
  },
  wipe() {
    if (!S.expenses.length) return toast('Chưa có khoản nào để xoá');
    if (!confirm('Xoá toàn bộ ' + S.expenses.length + ' khoản chi trên máy này?')) return;
    const before = S.expenses; S.expenses = []; save(); render(); toast('Đã xoá toàn bộ', () => { S.expenses = before; save(); render(); });
  },
};
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.id === 'text') { if (t.value.includes('\n')) t.value = t.value.replace(/\n/g, ' '); D.text = t.value; reparse(); paint(); }
  else if (t.id === 'note') { D.note = t.value; if (!D.catSet && D.note.trim()) { D.cat = guessCat(D.note, S.expenses); paint(); } }
  else if (t.id === 'date') { if (isDate(t.value) && t.value <= today()) { D.date = t.value; D.dateSet = true; paint(); } }
  else if (t.id === 'total' || t.dataset.b) {
    const n = +t.value.replace(/\D/g, ''); t.value = n ? fmt(n) : '';
    if (t.dataset.b) { S.budgets[t.dataset.b] = Math.min(n, MAX); save(); $('#btotal').textContent = vnd(budget()); }
  }
});
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Enter' || ev.isComposing) return;
  if (ev.target.id === 'text') { ev.preventDefault(); commit(); } else if (ev.target.id === 'note') ev.target.blur(); else if (ev.target.id === 'total') ACT.begin();
});
document.addEventListener('change', async ev => {
  if (ev.target.id !== 'restore') return;
  let n = null; try { n = clean(JSON.parse(await ev.target.files[0].text())); } catch {}
  ev.target.value = '';
  if (!n) return toast('File này không phải bản sao lưu của app.');
  if (!confirm('Thay ' + S.expenses.length + ' khoản hiện có bằng ' + n.expenses.length + ' khoản trong bản sao lưu?')) return;
  const before = S; S = { ...n, skin: n.skin || S.skin }; if (!save()) { S = before; return; }
  render(); toast('Đã khôi phục', () => { S = before; save(); render(); });
});
const busy = () => /add|edit/.test(location.hash);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if ($('#install')) $('#install').innerHTML = installBlock(); });
addEventListener('storage', e => { if (e.key === KEY) { try { S = clean(JSON.parse(e.newValue)) || blank(); } catch { return; } if (!busy()) render(); } });
let seen = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && seen !== today()) { seen = today(); if (!busy()) render(); } });
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
