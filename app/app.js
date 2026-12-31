import { parse, guess, dayKey, other, MAX } from './parse.js';
import { readBank } from './bank.js';
import { STR } from './i18n.js';
import { tally, jar, coin, icon, logo, pile } from './art.js';
import { KEY, SKINS, COLORS, blank, clean, load, debtCandidates, newId, isDate, runRecs, firstDue, nextMonth, sameMonth } from './store.js';

// ---------- dữ liệu ----------
let store; try { store = localStorage; } catch { store = { getItem: () => null, setItem() { throw 0; } }; }
let S = load(store), L = STR.vi;
function save() {
  try { store.setItem(KEY, JSON.stringify(S)); return true; } catch { toast(L.noSave); return false; }
}
// Sửa dữ liệu qua hàm này: không lưu được thì trả lại như cũ. undoable: hiện nút Hoàn tác.
function change(fn, msg, undoable) {
  const before = JSON.stringify(S);
  fn();
  if (!save()) { S = JSON.parse(before); return false; }
  if (msg) toast(msg, undoable && (() => { S = JSON.parse(before); save(); render(); }));
  return true;
}
const today = () => dayKey(new Date()), thisMonth = () => today().slice(0, 7);
const cat = id => S.cats.find(c => c.id === id), sub = id => S.subs.find(b => b.id === id);
const nameOf = x => x.name || L[x.id];
const ofType = t => S.cats.filter(c => c.type === t), subsOf = id => S.subs.filter(b => b.cat === id);
const inc = e => cat(e.cat).type === 'in';
const sum = l => l.reduce((a, e) => a + e.amount, 0);
const total = (l, t) => sum(l.filter(e => inc(e) === (t === 'in')));
const net = l => total(l, 'in') - total(l, 'out');
const have = () => S.start + net(S.items);
const inMonth = m => S.items.filter(e => e.date.startsWith(m));
const before = m => S.start + net(S.items.filter(e => e.date < m));
const byNew = (a, b) => b.date.localeCompare(a.date) || b.at - a.at;
const shift = (m, n) => dayKey(new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1)).slice(0, 7);
const daysIn = m => new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();

// ---------- chữ và số ----------
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const fmt = n => String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, L.sep);
const vnd = n => (n < 0 ? '−' : '') + fmt(n) + ' đ';
const signed = n => (n < 0 ? '−' : n > 0 ? '+' : '') + fmt(n);
const moneyClass = n => n < 0 ? 'outflow' : n > 0 ? 'income' : '';
const itemAmt = e => signed(inc(e) ? e.amount : -e.amount);
const monthName = m => L.month(+m.slice(5), m.slice(0, 4) === today().slice(0, 4) ? '' : m.slice(0, 4));
function dayName(d) {
  const t = new Date();
  if (d === dayKey(t)) return L.today;
  if (d === dayKey(new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1))) return L.yesterday;
  return L.day(new Date(d + 'T00:00')) + (d.slice(0, 4) === today().slice(0, 4) ? '' : (L === STR.vi ? '/' : ' ') + d.slice(0, 4));
}
const catLabel = e => esc(nameOf(cat(e.cat)));
const path = e => catLabel(e) + (e.sub ? ' › ' + esc(nameOf(sub(e.sub))) : '');
const title = e => esc(e.note || nameOf(e.sub ? sub(e.sub) : cat(e.cat)));
const big = (txt, cls = '') => `<div class="big ${cls}" style="--n:${txt.length}">${txt}</div>`;
const on = c => c === '#35205E' ? '#fff' : '#35205E';
const dot = c => S.skin === 'xu' ? `<i class="dot" style="background:${c}"></i>` : '';
let toastTimer, undo;
function toast(msg, onUndo) {
  undo = onUndo || null;
  const t = $('#toast');
  t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? `<button data-act="undo">${L.undo}</button>` : '');
  t.hidePopover?.(); t.showPopover?.(); // nổi lên trên cả hộp thoại đang mở
  t.classList.add('on'); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), undo ? 6000 : 3000);
}

// ---------- phần dùng chung ----------
const wideQ = matchMedia('(min-width:1100px)'), wide = () => wideQ.matches;
const top = (t, right = '', ic = icon.left) => `<header class="top"><button class="ib back" data-act="back" aria-label="${ic === icon.left ? L.back : L.close}">${ic}</button><h1>${t}</h1>${right}</header>`;
const btn = (label, act, cls = '', more = '') => `<button class="btn ${cls}" data-act="${act}" ${more}>${label}</button>`;
const seg = (opts, cur, act) => `<div class="seg" role="group">${opts.map(([id, t]) => `<button data-act="${act}" data-id="${id}" aria-pressed="${id === cur}">${t}</button>`).join('')}</div>`;
const typeSeg = d => seg([['out', L.out], ['in', L.in]], d.type, 'type');
const chip = (label, pressed, act, id, c) => `<button class="chip" data-act="${act}" data-id="${id}" aria-pressed="${pressed}">${c && wide() ? dot(c) : ''}${label}</button>`;
// Ô chọn: chữ hiện ra là của app, bấm vào thì mở bảng chọn sẵn có của máy.
const pick = (id, label, text, options) => `<label class="kv pick"><span>${label}</span><b><em id="${id}-t">${text}</em>${icon.right}</b><select id="${id}" aria-label="${label}">${options}</select></label>`;
const opt = (v, t, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${t}</option>`;
const placeOpts = (type, cur, skip = () => false) => ofType(type).flatMap(c => [[c.id, esc(nameOf(c))], ...subsOf(c.id).map(b => [c.id + '/' + b.id, esc(nameOf(c)) + ' › ' + esc(nameOf(b))])]).filter(([v]) => !skip(v)).map(([v, t]) => opt(v, t, cur)).join('');
const place = e => e.cat + (e.sub ? '/' + e.sub : '');
const kv = (k, v, more = '') => `<div class="kv" ${more}><span>${k}</span><b>${v}</b></div>`;
function row(e) {
  const incoming = inc(e), cls = incoming ? 'income' : 'outflow';
  const symbol = incoming ? icon.wallet : ({ nothe: icon.card, nocanhan: icon.person })[e.sub] ||
    ({ trano: icon.card, an: icon.food, nha: icon.home, mua: icon.bag })[e.cat] || icon.out;
  const detail = e.note && (e.sub || title(e) !== catLabel(e)) ? path(e) : e.sub ? catLabel(e) : L[incoming ? 'incomeLabel' : 'spending'];
  return `<a class="row two-line transaction" href="#/edit/${e.id}"><i class="symbol ${cls}">${symbol}</i>
    <span>${title(e)}<small>${detail}</small></span><b class="${cls}">${itemAmt(e)}</b></a>`;
}
function days(list) {
  const by = new Map();
  [...list].sort(byNew).forEach(e => by.set(e.date, [...(by.get(e.date) || []), e]));
  return [...by];
}
const dayBlock = ([d, l]) => `<section><div class="day"><span>${dayName(d)}</span><span class="${moneyClass(net(l))}">${signed(net(l))}</span></div>${l.map(row).join('')}</section>`;
// Vài ngày gần nhất, tối đa max khoản.
function recent(max) {
  const out = []; let n = 0;
  for (const [d, l] of days(S.items)) { if (n >= max) break; out.push([d, l, l.slice(0, max - n)]); n += l.length; }
  return out.map(([d, l, some]) => `<section><div class="day"><span>${dayName(d)}</span><span class="${moneyClass(net(l))}">${signed(net(l))}</span></div>${some.map(row).join('')}</section>`).join('');
}
const keypad = () => `<div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0'].map(k => `<button data-act="key" data-k="${k}">${k}</button>`).join('')}<button data-act="key" data-k="del" aria-label="${L.del1}">${icon.del}</button></div>`;
const monthHead = () => `<header class="top"><a class="month" href="#/history/${thisMonth()}">${monthName(thisMonth())}${icon.right}</a><span class="ics"><a class="ib" href="#/stats" aria-label="${L.stats}">${icon.stat}</a><a class="ib" href="#/settings" aria-label="${L.settings}">${icon.set}</a></span></header>`;
const pair = (label, n) => `<div>${label}<b class="${moneyClass(n)}">${signed(n)}</b></div>`;

// ---------- thông báo ngân hàng ----------
// Thanh nhắc trên trang chính khi có khoản chờ.
const pend = () => S.wait.length ? `<a class="pend" href="#/wait"><span>${L.nWait(S.wait.length)}</span>${icon.right}</a>` : '';
const waitAmt = e => signed(e.type === 'in' ? e.amount : -e.amount);
const waitName = e => esc(e.skip === 'card' || e.skip === 'atm' ? L.skipT[e.skip] : e.note || L[e.type]);
const waitSub = e => dayName(e.date) + (e.time ? ' ' + e.time : '') + (e.how ? ', ' + L.how[e.how] : '');
const waiting = () => {
  const l = [...S.wait].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
  return { ask: l.filter(e => !e.skip && !e.cat), ready: l.filter(e => !e.skip && e.cat), skip: l.filter(e => e.skip) };
};
// Dòng trong màn Chờ xác nhận. to: bấm vào mở được khoản đó.
const waitRow = (e, to = true) => {
  const body = `${e.cat ? dot(cat(e.cat).color) : ''}<span>${waitName(e)}<small>${waitSub(e)}</small></span><b class="${e.type === 'in' ? 'income' : 'outflow'}">${waitAmt(e)}${e.cat ? `<small>${esc(nameOf(e.sub ? sub(e.sub) : cat(e.cat)))}</small>` : ''}</b>`;
  return to ? `<a class="row two-line" href="#/wait/${e.id}">${body}${icon.right}</a>` : `<div class="row two-line">${body}</div>`;
};
const waitHead = (t, l) => `<div class="day"><span>${t}</span><span>${L.nItem(l.length)}</span></div>`;
const skipRow = (e, b) => `<div class="row two-line"><span>${waitName(e)}<small>${waitAmt(e)}, ${L.why[e.skip]}</small></span>${b ? `<button class="chip" data-act="waitKeep" data-id="${e.id}">${L.keepIt}</button>` : ''}</div>`;
function waitView() {
  const { ask: a, ready, skip } = waiting(), W = wide(), n = ready.length;
  const first = a[0] && `${waitRow(a[0], false)}<div class="chips">${ofType(a[0].type).map(c => `<button class="chip" data-act="waitCat" data-id="${a[0].id}" data-c="${c.id}">${W ? dot(c.color) : ''}${esc(nameOf(c))}</button>`).join('')}</div><p class="hint">${L.onceD}</p>`;
  const list = !S.wait.length ? `<p class="empty">${L.waitNone}</p>` : (a.length ? waitHead(L.noCat, a) + first + a.slice(1).map(e => waitRow(e)).join('') : '') + (n ? waitHead(L.guessed, ready) + ready.map(e => waitRow(e)).join('') : '') + (skip.length ? waitHead(L.skipH, skip) + skip.map(e => skipRow(e, true)).join('') : '');
  const foot = n ? btn(L.saveAll(n), 'waitSave') : skip.length ? btn(L.dropAll(skip.length), 'waitSave') : a.length ? `<button class="btn" disabled>${L.pickCat}</button>` : W ? '' : `<a class="btn" href="#/paste">${L.paste}</a>`;
  return `<main class="page fit wait">${W ? `<h1>${L.waitT}</h1>` : top(L.waitT, S.wait.length ? `<a class="txt strong" href="#/paste">${L.paste}</a>` : '')}${list}<div class="grow"></div>${foot ? `<div class="stick">${foot}</div>` : ''}</main>`;
}
let B = { text: '', list: [], bad: 0, from: '' }; // nội dung đang dán, không lưu lại
const bankDraft = (e, id = '') => ({ ...e, kind: 'item', bank: true, id: '', wait: id, typeSet: true, catSet: !!id && !!e.cat, dateSet: true, rep: false });
function readPaste() { Object.assign(B, readBank(B.text, S)); D = B.list.length === 1 ? bankDraft(B.list[0]) : null; }
function openWait(id) { const e = S.wait.find(x => x.id === id); if (e) D = bankDraft(e, id); return !!e; }
const pasteIn = () => `<textarea id="bank" class="field paste" rows="4" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="${L.pastePh}" aria-label="${L.paste}">${esc(B.text)}</textarea>`;
function bankBox() {
  if (D?.bank) return `<h2>${D.wait ? '' : L.readT}</h2>${pick('btype', L.kind, '', opt('out', L.out) + opt('in', L.in))}<label class="kv"><span>${L.amount}</span><input id="amount" class="r" inputmode="numeric" autocomplete="off" placeholder="0 đ"></label><label class="kv"><span>${D.shop ? L.shop : L.content}</span><input id="note" class="r" maxlength="120" placeholder="${L.none}" autocomplete="off" enterkeyhint="done" value="${esc(D.note)}"></label>${dateKv()}<div class="lab">${L.cat}</div><div id="cats"></div><p class="hint ${D.skip ? 'warn' : ''}">${D.skip ? L.maybeSkip(L.why[D.skip]) : L.localD}</p><div class="grow"></div>${saveBtn()}`;
  const l = B.list, note = B.bad && l.length ? `<p class="hint">${L.badN(B.bad)}</p>` : '';
  if (l.length) return `${waitHead(L.readT, l)}${l.map(e => e.skip ? skipRow(e) : waitRow(e, false)).join('')}${note}<p class="hint">${L.localD}</p><div class="grow"></div>${btn(L.queue(l.length), 'queue')}`;
  return `<p class="soft gap">${B.text.trim() ? L.noRead : L.pasteD}</p><p class="hint gap">${L.localD}</p>`;
}
const pasteView = () => `<main class="page add fit">${top(D?.wait ? L.waitOne : L.paste, D?.wait ? `<button class="txt" data-act="waitDrop">${L.drop}</button>` : '', icon.close)}${D?.wait ? '' : pasteIn()}<div id="bankbox">${bankBox()}</div></main>`;
const pasteSide = () => `<aside class="add"><header class="top"><h2>${D?.wait ? L.waitOne : L.paste}</h2>${D?.wait ? `<button class="txt" data-act="waitDrop">${L.drop}</button>` : ''}</header>${D?.wait ? '' : pasteIn()}<div id="bankbox">${bankBox()}</div></aside>`;
// Rời ô dán: điện thoại quay lại màn trước, PC ở lại màn Chờ xác nhận.
const bankDone = () => { B.text = ''; if (wide()) go('#/wait'); else leave(); };
const itemOf = (e, k = 0) => ({ id: newId() + k, at: e.time ? +new Date(e.date + 'T' + e.time) + k : Date.now() + k, amount: e.amount, cat: e.cat, sub: e.sub, note: e.note, date: e.date, from: e.from, sig: e.sig });

// ---------- trang chính ----------
function summary(list) {
  const i = total(list, 'in'), o = total(list, 'out'), change = i - o;
  const metric = (label, amount, cls) => `<div>${label}<b class="${cls}" style="--n:${signed(amount).length}">${signed(amount)}</b></div>`;
  return `<div class="summary"><span class="soft">${L.have}</span>${big(vnd(have()))}
    <div class="flow">${metric(L.inM, i, 'income')}${metric(L.outM, -o, 'outflow')}</div>
    <div class="delta"><span>${L.delta}</span><b class="${moneyClass(change)}">${signed(change)} đ</b></div></div>`;
}

// Cùng một tỉ lệ hai bên trục 0, kể cả ngày vừa nhận lương vừa trả nợ.
function bars(list) {
  const m = thisMonth(), n = daysIn(m), now = +today().slice(8);
  const W = wide() ? 500 : 342, H = wide() ? 144 : 136;
  const days = Array.from({ length: n }, (_, k) => ({ d: k + 1, i: 0, o: 0 }));
  for (const e of list) days[+e.date.slice(8) - 1][inc(e) ? 'i' : 'o'] += e.amount;
  const up = Math.max(...days.map(d => d.i)), down = Math.max(...days.map(d => d.o));
  const peakIn = days.findLast(a => a.i === up).d, peakOut = days.findLast(a => a.o === down).d;
  const scale = (H - 46) / (up + down || 1), zero = up || down ? 23 + up * scale : H / 2;
  const x = d => (d - .5) * W / n, marks = [], labels = [], buttons = [];
  for (const { d, i, o } of days) {
    if (!i && !o) {
      marks.push(`<circle cx="${x(d)}" cy="${zero}" r="1.5" fill="currentColor" opacity=".48"/>`);
      continue;
    }
    const date = m + '-' + String(d).padStart(2, '0');
    const desc = `${dayName(date)}, ${L.in} ${vnd(i)}, ${L.out} ${vnd(o)}, ${L.netDay} ${signed(i - o)}`;
    buttons.push(`<button data-act="dayInfo" data-id="${date}" aria-label="${desc}" title="${desc}" style="left:${(d - 1) * 100 / n}%;width:${100 / n}%"></button>`);
    for (const amount of [i, -o]) {
      if (!amount) continue;
      const dir = Math.sign(amount), value = Math.abs(amount), h = Math.max(5, value * scale);
      const cls = moneyClass(amount);
      marks.push(`<rect class="${cls}" fill="currentColor" x="${x(d) - 3.5}" y="${dir > 0 ? zero - h - 1 : zero + 1}" width="7" height="${h}" rx="3.5"/>`);
      if (d === (dir > 0 ? peakIn : peakOut)) {
        const t = (dir > 0 ? '+' : '−') + (value < 1000 ? fmt(value) : L.short(value));
        const pad = t.length * 4.3;
        labels.push(`<text class="${cls}" fill="currentColor" x="${Math.min(W - pad, Math.max(pad, x(d)))}" y="${zero - dir * (h + 13) + 4}">${t}</text>`);
      }
    }
  }
  const ticks = [1, 10, 20, n].filter(d => Math.abs(d - now) > 4);
  return `<div class="bars" role="group" aria-label="${L.daily}"><div class="plot">
    <svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${marks.join('')}<g text-anchor="middle" font-size="13" font-weight="600">${labels.join('')}</g></svg>
    ${buttons.join('')}</div><div class="axis">${ticks.map(d => `<span style="left:${100 * x(d) / W}%">${d}</span>`).join('')}
    <b style="left:clamp(30px,${100 * x(now) / W}%,100% - 30px)">${L.today}</b></div></div>`;
}
const spent = list => ofType('out').map(c => ({ c, v: sum(list.filter(e => e.cat === c.id)) })).filter(x => x.v).sort((a, b) => b.v - a.v);
function purse(list) {
  const m = thisMonth(), out = total(list, 'out');
  let sp = spent(list);
  if (!out) return `<p class="empty mid">${L.noOut}</p>`;
  // Khi có trả nợ, so sánh trực tiếp với tổng chi tiêu. Chạm để xem từng khoản.
  const debt = sp.find(x => x.c.id === 'trano');
  if (debt && debt.v < out) {
    const color = debt.c.color === '#A78FDD' ? '#FFCB3D' : '#A78FDD';
    sp = [debt, { c: { id: 'spend', name: L.spending, color }, v: out - debt.v }].sort((a, b) => b.v - a.v);
  }
  // Nhóm nhỏ vẫn xem được trong chú giải.
  const shown = sp.slice(0, 12), R = 120, at = pile(shown.map(x => x.v), out, R);
  const balls = at.map(({ x, y, r }, k) => {
    const { c, v } = shown[k], q = 50 / R, label = esc(nameOf(c));
    return `<a class="ball" href="${histTo(m, c.id)}" aria-label="${label} ${vnd(v)}" style="left:${(x - r + R) * q}%;top:${(y - r + R) * q}%;width:${2 * r * q}%;height:${2 * r * q}%;background:${c.color};color:${on(c.color)}">
      ${r > 52 ? `<span>${label}</span>` : ''}${r > 65 && fmt(v).length <= 10 ? `<b>${fmt(v)}</b>` : ''}</a>`;
  }).join('');
  const legend = sp.map(({ c, v }) => {
    const pct = Math.round(v / out * 100);
    return `<a href="${histTo(m, c.id)}">${dot(c.color)}<span>${esc(nameOf(c))}<b>${fmt(v)}</b></span><small>${pct === 100 && v < out ? '&gt;99' : pct || '&lt;1'}%</small></a>`;
  }).join('');
  return `<h2>${L.groups}</h2><div class="xu-top"><div class="purse">${balls}</div><div class="breakdown">${legend}</div></div>`;
}
function water(list) {
  const opening = before(thisMonth()), all = opening + total(list, 'in'), debt = sum(list.filter(e => e.cat === 'trano'));
  const lv = all > 0 ? Math.min(1, Math.max(0, have() / all)) : 0;
  const wave = `<svg class="wave" aria-hidden="true" viewBox="0 0 400 36" preserveAspectRatio="none">
    <path fill="#abdccc" d="M0 14 Q50 -2 100 14 T200 14 T300 14 T400 14 V36 H0Z"/>
    <path fill="currentColor" d="M0 24 Q60 8 120 24 T240 24 T360 24 Q380 28 400 20 V36 H0Z"/></svg>`;
  return `<div class="water" style="--level:${lv}">${wave}
    <div class="jar-info"><div>${kv(L.opening, vnd(opening))}${kv(L.paid, vnd(debt))}${kv(L.nonDebt, vnd(total(list, 'out') - debt))}</div>
    <div class="gauge" role="img" aria-label="${L.balancePct} ${Math.round(lv * 100)}%">${jar(lv, '#fff', '#9FD3BF')}${Math.round(lv * 100)}%</div></div></div>`;
}
function homeView() {
  const m = thisMonth(), list = inMonth(m), W = wide(), hu = S.skin === 'hu';
  const head = W ? `<a class="mth" href="${histTo(m)}">${monthName(m)}</a>` : monthHead();
  const empty = !S.items.length && !S.start;
  const visual = empty ? `<p class="empty mid">${hu ? jar(0) + L.emptyH : S.skin === 'xu' ? L.emptyX : L.emptyV}</p>`
    : hu ? water(list) : S.skin === 'xu' ? purse(list) : bars(list);
  const rest = S.items.length ? `<div class="two">${recent(W ? 12 : 8)}</div><a class="txt" href="${histTo(m)}">${L.seeAll}${icon.right}</a>` : '';
  const actions = S.skin === 'vach' ? `<a class="ask" href="#/add">${icon.pen}${L.quick}</a>`
    : hu ? `<div class="hu-btns"><a class="btn" href="#/add/in">${L.addIn}</a><a class="btn" href="#/add/out">${L.addOut}</a></div>`
    : `<div class="fab-bar"><a class="fab" href="#/add" aria-label="${L.addAny}">${icon.plus}</a></div>`;
  return `<main class="page home pad-b ${hu && !empty ? 'hu' : ''}">${head}${summary(list)}${visual}
    <div class="ledger">${pend()}${S.hideReview ? '' : reviewLink()}${rest}</div>${W ? '' : actions}</main>`;
}

// ---------- bản nháp: khoản mới, khoản đang sửa, khoản lặp lại ----------
let D;
const newDraft = (type = 'out') => ({ kind: 'item', type, amount: 0, note: '', cat: ofType(type)[0].id, sub: '', date: today(), text: '', rep: false });
function openItem(id) {
  const e = S.items.find(x => x.id === id);
  if (e) D = { kind: 'item', type: cat(e.cat).type, catSet: true, dateSet: true, text: '', ...e, rep: S.recs.some(r => r.id === e.rec) };
  return !!e;
}
function openRec(id) {
  const r = S.recs.find(x => x.id === id);
  if (r) D = { kind: 'rec', type: cat(r.cat).type, catSet: true, ...r };
  else if (id === 'new') D = { ...newDraft('in'), kind: 'rec', day: +today().slice(8) };
  return !!r || id === 'new';
}
const catsBox = () => {
  const list = ofType(D.type), subs = subsOf(D.cat);
  const coins = S.skin === 'xu' && !wide() && !D.bank;
  const a = coins ? `<div class="coins ${list.length === 5 ? 'five' : ''}">${list.map(c => `<button data-act="cat" data-id="${c.id}" aria-pressed="${c.id === D.cat}"><i style="background:${c.color}"></i><span>${esc(nameOf(c))}</span></button>`).join('')}</div>`
    : `<div class="chips">${list.map(c => chip(esc(nameOf(c)), c.id === D.cat, 'cat', c.id, c.color)).join('')}</div>`;
  return a + (subs.length ? `<div class="hint">${L.subOpt}</div><div class="subs">${subs.map(b => `<button data-act="sub" data-id="${b.id}" aria-pressed="${b.id === D.sub}">${esc(nameOf(b))}</button>`).join('')}</div>` : '');
};
const dateKv = () => `<label class="kv pick"><span>${L.date}</span><b><em id="date-t"></em></b><input type="date" id="date" max="${today()}" aria-label="${L.date}"></label>`;
const repKv = () => `<button class="kv rep" data-act="rep" role="switch" id="rep"><span>${L.repeat}</span><i></i></button>`;
const amountIn = () => `<input id="amount" class="amt" inputmode="numeric" autocomplete="off" aria-label="${L.amount}" placeholder="0 đ">`;
const noteIn = () => `<input id="note" maxlength="120" placeholder="${L.addNote}" autocomplete="off" enterkeyhint="done" aria-label="${L.note}" value="${esc(D.note)}">`;
const saveBtn = () => '<p id="card-hint" class="hint warn" hidden></p>' + btn('', 'commit', '', 'id="save"');
const lineIn = () => `<textarea id="text" rows="1" maxlength="140" enterkeyhint="done" autocapitalize="off" autocomplete="off" placeholder="${L.ph}" aria-label="${L.addAny}">${esc(D.text)}</textarea>`;
const lineFacts = () => `<div class="kv"><span>${L.amount}</span><b id="famt"></b></div>${dateKv()}<div class="kv"><span>${L.note}</span><b id="fnote"></b></div>`;
function addView() {
  if (S.skin === 'vach') return `<main class="page add">${top('', '', icon.close)}${lineIn()}${typeSeg(D)}<div class="facts">${lineFacts()}<div id="repbox">${repKv()}</div></div><div id="cats"></div>${saveBtn()}<p class="soft mid">${L.hint}</p></main>`;
  const head = `<header class="top"><button class="ib back" data-act="back" aria-label="${L.close}">${icon.close}</button>${typeSeg(D)}<span class="ib"></span></header>`;
  const foot = `<div class="grow"></div>${keypad()}${saveBtn()}`;
  if (S.skin === 'hu') return `<main class="page add fit">${head}<div class="amt" id="amt"></div>${noteIn()}<div id="cats"></div><label class="kv pick left"><em id="date-t"></em><b id="after"></b><input type="date" id="date" max="${today()}" aria-label="${L.date}"></label><div id="repbox">${repKv()}</div>${foot}</main>`;
  return `<main class="page add fit">${head}${disc(true)}<div id="cats"></div><label class="kv pick only"><em id="date-t"></em><input type="date" id="date" max="${today()}" aria-label="${L.date}"></label><div id="repbox">${repKv()}</div>${foot}</main>`;
}
const disc = pad => `<div class="cbox"><i id="disc"></i>${pad ? '<div class="amt" id="amt"></div>' : amountIn()}${noteIn()}</div>`;
const editView = () => `<main class="page fit">${top('', `<button class="txt" data-act="remove">${L.del}</button>`, icon.close)}${typeSeg(D)}${amountIn()}
  ${pick('place', L.cat, '', '')}${dateKv()}<label class="kv"><span>${L.note}</span><input id="note" class="r" maxlength="120" placeholder="${L.none}" autocomplete="off" enterkeyhint="done" value="${esc(D.note)}"></label>${repKv()}<div class="grow"></div>${saveBtn()}</main>`;
const recForm = () => `${typeSeg(D)}${amountIn()}${pick('place', L.cat, '', '')}${pick('day', L.recDay, '', Array.from({ length: 31 }, (_, k) => opt(String(k + 1), L.dayN(k + 1), String(D.day))).join(''))}<label class="kv"><span>${L.note}</span><input id="note" class="r" maxlength="120" placeholder="${L.none}" autocomplete="off" enterkeyhint="done" value="${esc(D.note)}"></label><div class="grow"></div>${saveBtn()}`;
const recView = () => `<main class="page fit">${top(D.id ? L.editRec : L.addRec, D.id ? `<button class="txt" data-act="recDel">${L.delShort}</button>` : '')}${recForm()}</main>`;
// Cột phải trên PC: ghi khoản mới hoặc sửa khoản đang chọn.
function side() {
  const line = S.skin === 'vach' && !D.id;
  return `<aside><header class="top"><h2>${D.id ? L.editItem : L.newItem}</h2>${D.id ? `<button class="txt" data-act="remove">${L.delShort}</button>` : ''}</header>
    ${line ? lineIn() : ''}${typeSeg(D)}${line ? `<div>${lineFacts()}</div>` : (S.skin === 'xu' && !D.id ? disc() : amountIn() + noteIn()) + dateKv()}<div id="cats"></div>${repKv()}${saveBtn()}${D.id ? '' : `<p class="hint mid">${L.enter}</p>`}</aside>`;
}
const amtText = () => (D.type === 'in' && D.amount ? '+' : '') + fmt(D.amount);
function paint() {
  if (!$('#save')) return;
  const set = (id, t) => { const el = $(id); if (el) el.textContent = t; };
  const act = document.activeElement, keep = act?.closest?.('#cats') ? act.dataset : null;
  if ($('#cats')) { $('#cats').innerHTML = catsBox(); if (keep) $(`#cats [data-act="${keep.act}"][data-id="${keep.id}"]`)?.focus(); }
  $$('.seg [data-act=type]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === D.type));
  if ($('#place')) { $('#place').innerHTML = placeOpts(D.type, place(D)); $('#place-t').innerHTML = path(D); }
  if ($('#btype')) { $('#btype').value = D.type; set('#btype-t', L[D.type]); }
  if ($('#day')) set('#day-t', L.dayN(D.day));
  if ($('#date')) { set('#date-t', dayName(D.date) + (D.time ? ' ' + D.time : '')); $('#date').value = D.date; }
  if ($('#rep')) $('#rep').setAttribute('aria-checked', !!D.rep);
  if ($('#repbox')) $('#repbox').hidden = D.type !== 'in' && !D.rep;
  set('#famt', D.amount ? amtText() + ' đ' : L.noAmt); set('#fnote', D.note || L.none);
  const xu = $('.cbox'), a = $('#amt');
  if (a) { a.textContent = amtText() + (xu ? '' : ' đ'); a.style.setProperty('--n', a.textContent.length); }
  const inp = $('#amount');
  if (inp) { const v = D.amount ? amtText() + (xu ? '' : ' đ') : ''; if (inp.value !== v) inp.value = v; inp.style.setProperty('--n', Math.max(4, v.length)); }
  if (xu) {
    const c = cat(D.cat).color; xu.style.color = on(c); xu.classList.toggle('bigger', D.type === 'in');
    $('#disc').style.cssText = `background:${c};transform:scale(${D.amount ? Math.min(1, .84 + Math.max(0, Math.log10(D.amount / 5000)) * .06) : .8})`;
  }
  if ($('#after')) {
    const old = S.items.find(e => e.id === D.id), h = have() - (old ? net([old]) : 0) + (D.type === 'in' ? 1 : -1) * D.amount;
    set('#after', h < 0 ? L.jarNeg(fmt(h)) : (D.type === 'in' ? L.jarHas : L.jarLeft)(fmt(h)));
  }
  const hint = $('#card-hint');
  hint.hidden = D.sub !== 'nothe' || D.skip === 'card';
  hint.textContent = L.cardHint;
  const s = $('#save'); s.disabled = !D.amount || !D.cat;
  s.textContent = !D.amount ? L.needAmt : !D.cat ? L.pickCat : D.id || D.kind === 'rec' ? L.save : L.saveNew(D.type === 'in', vnd(D.amount));
}
function setType(t) {
  D.type = t; D.typeSet = true;
  if (cat(D.cat)?.type !== t) { const g = guess(D.note, S, S.items, t); D.cat = g.hit ? g.cat : D.bank ? '' : ofType(t)[0].id; D.sub = g.hit ? g.sub : ''; D.catSet = false; }
}
function reparse() {
  const p = parse(D.text, S, S.items);
  D.amount = p.amount; D.note = p.note;
  if (D.typeSet && p.type !== D.type) Object.assign(p, guess(p.note, S, S.items, D.type));
  if (!D.catSet) { D.type = p.type; D.cat = p.cat; D.sub = p.sub; }
  if (!D.dateSet) D.date = p.date;
}
function noteGuess() {
  if (D.catSet) return;
  if (D.cat === 'trano') { D.cat = D.bank ? '' : other(D.type); D.sub = ''; }
  if (!D.note.trim()) return;
  const g = guess(D.note, S, S.items, D.typeSet || D.kind === 'rec' ? D.type : undefined);
  if (g.hit) { D.type = g.type; D.cat = g.cat; D.sub = g.sub; }
}
function commit() {
  if (!D?.amount || !D.cat) return;
  if (D.bank) {
    const { wait } = D, e = itemOf({ ...D, note: D.note.trim() });
    if (change(() => { S.items.push(e); S.wait = S.wait.filter(w => w.id !== wait); }, L.added(D.type === 'in', vnd(D.amount), nameOf(cat(D.cat))))) { navigator.storage?.persist?.(); bankDone(); }
    return;
  }
  const base = { amount: D.amount, cat: D.cat, sub: D.sub, note: D.note.trim() };
  if (D.kind === 'rec') {
    const ok = change(() => {
      const old = S.recs.find(r => r.id === D.id);
      if (old) { let next = old.next; if (old.day !== D.day) { next = sameMonth(old.next, D.day); if (next < today()) next = nextMonth(next, D.day); } Object.assign(old, base, { day: D.day, next }); }
      else S.recs.push({ id: newId(), ...base, day: D.day, next: firstDue(D.day, today()) });
      runRecs(S, today());
    }, L.recSaved);
    if (ok) leave(); return;
  }
  const was = D.id, day = +D.date.slice(8);
  const ok = change(() => {
    const old = S.items.find(e => e.id === D.id), e = old || { id: newId(), at: Date.now() };
    Object.assign(e, base, { date: D.date });
    if (!old) S.items.push(e);
    const rec = S.recs.find(r => r.id === e.rec);
    if (D.rep && !rec) { e.rec = newId(); S.recs.push({ id: e.rec, ...base, day, next: nextMonth(D.date, day) }); runRecs(S, today()); }
    if (!D.rep && rec) { S.recs = S.recs.filter(r => r !== rec); delete e.rec; }
  }, was ? L.saved : L.added(D.type === 'in', vnd(D.amount), nameOf(cat(D.cat))));
  if (!ok) return;
  navigator.storage?.persist?.();
  const m = D.date.slice(0, 7);
  if (!wide()) leave();
  else if (was) go('#/history/' + (H.m || m)); else { D = newDraft(); render(); focusLine(); }
}
const focusLine = () => { const t = $('#text') || (wide() && $('#amount')); if (t) { t.focus(); t.setSelectionRange?.(t.value.length, t.value.length); } };

function reviewLink() {
  const n = debtCandidates(S).length;
  return n ? `<a class="pend review" href="#/review"><span>${L.review} (${n})</span>${icon.right}</a>` : '';
}
function reviewView() {
  const list = debtCandidates(S).sort((a, b) => byNew(a.e, b.e));
  const options = list.map(({ e, target }) => `<label class="row two-line choice">
    <input type="checkbox" name="move" value="${e.id}" checked><span>${title(e)}<small>${path(target)}</small></span>
    <b>${itemAmt(e)}<small>${dayName(e.date)}</small></b></label>`).join('');
  return `<main class="page fit review-page">${top(L.review)}<p class="soft">${list.length ? L.reviewHint : L.nothing}</p>
    ${options}<div class="grow"></div>${list.length ? `<div class="stick">${btn(L.moveDebt(list.length), 'moveDebt')}<button class="txt" data-act="hideReview">${L.hideReview}</button></div>` : ''}</main>`;
}

// ---------- sổ giao dịch ----------
const H = { m: '', f: '', q: '', open: false };
function found() {
  const q = H.q.trim().toLowerCase(), hit = e => !H.f || (H.f === 'spend' && !inc(e) && e.cat !== 'trano') || H.f === cat(e.cat).type || H.f === e.cat;
  if (q) return S.items.filter(e => hit(e) && (title(e) + ' ' + path(e) + ' ' + esc(e.note) + ' ' + e.amount).toLowerCase().includes(esc(q))).sort(byNew);
  return inMonth(H.m).filter(hit).sort(byNew);
}
const histTo = (m, f) => '#/history/' + m + (f ? '/' + f : '');
const monthNav = (n, ic, label) => `<button class="ib" data-act="go" data-to="${histTo(shift(H.m, n), H.f)}" aria-label="${label}" ${n > 0 && H.m >= thisMonth() ? 'disabled' : ''}>${ic}</button>`;
function histChips() {
  const has = new Set(inMonth(H.m).map(e => e.cat)), one = (f, t) => `<button class="chip" data-act="go" data-to="${histTo(H.m, f)}" aria-pressed="${f === H.f}">${t}</button>`;
  return `<div class="chips scroll">${one('', L.all)}${one('in', L.in)}${one('out', L.out)}${H.f === 'spend' || has.has('trano') ? one('spend', L.spending) : ''}${S.cats.filter(c => has.has(c.id) || c.id === H.f).map(c => one(c.id, esc(nameOf(c)))).join('')}</div>`;
}
const searchIn = () => `<label class="search">${icon.find}<input id="q" type="search" value="${esc(H.q)}" placeholder="${L.searchPh}" aria-label="${L.searchPh}" autocomplete="off" enterkeyhint="search"></label>`;
function histBody() {
  const l = found(), sel = D?.id, sums = `${L.in} <b class="income">${signed(total(l, 'in'))}</b>`, sums2 = `${L.out} <b class="outflow">${signed(-total(l, 'out'))}</b>`;
  if (!wide()) return `<div class="pairs">${pair(L.in, total(l, 'in'))}${pair(L.out, -total(l, 'out'))}</div>${l.length ? days(l).map(dayBlock).join('') : `<p class="empty">${L.nothing}</p>`}`;
  return `<div class="sums"><span>${sums}</span><span>${sums2}</span></div>${l.length ? `<table><thead><tr><th scope="col">${L.date}</th><th scope="col">${L.note}</th><th scope="col">${L.cat}</th><th scope="col">${L.amount}</th></tr></thead><tbody>${l.map(e => `<tr data-act="open" data-id="${e.id}" class="${e.id === sel ? 'sel' : ''}"><td>${dayName(e.date)}</td><th scope="row"><a href="#/edit/${e.id}">${title(e)}</a></th><td><span>${dot(cat(e.cat).color)}${path(e)}</span></td><td class="${inc(e) ? 'income' : 'outflow'}">${itemAmt(e)}</td></tr>`).join('')}</tbody></table>` : `<p class="empty">${L.nothing}</p>`}`;
}
function histView() {
  if (wide()) return `<main class="page"><div class="bar"><div class="mnav">${monthNav(-1, icon.left, L.prevM)}<h1>${L.histOf(monthName(H.m))}</h1>${monthNav(1, icon.right, L.nextM)}</div>${searchIn()}</div>${histChips()}<div id="hist">${histBody()}</div></main>`;
  return `<main class="page">${top(L.history, `<button class="ib" data-act="find" aria-label="${L.search}" aria-expanded="${H.open}">${icon.find}</button>`)}${H.open ? searchIn() : `<div class="mnav">${monthNav(-1, icon.left, L.prevM)}<b>${monthName(H.m)}</b>${monthNav(1, icon.right, L.nextM)}</div>`}${histChips()}<div id="hist">${histBody()}</div></main>`;
}

// ---------- thống kê ----------
const ST = { range: '6', m: '', cat: '', flow: 'all' };
const statsList = m => inMonth(m).filter(e => ST.flow === 'all' || (!inc(e) && (e.cat === 'trano') === (ST.flow === 'debt')));
const flowLabel = () => ST.flow === 'debt' ? L.trano : ST.flow === 'spend' ? L.spending : L.out;
const meter = (label, v, max, color, cls = '') => `<div class="meter ${cls}"><div><span>${label}</span><b>${fmt(v)}</b></div><i><i style="width:${v / max * 100}%;${S.skin === 'xu' ? 'background:' + color : ''}"></i></i></div>`;
function chart() {
  const now = thisMonth(), ms = ST.range === '6' ? [5, 4, 3, 2, 1, 0].map(n => shift(now, -n)) : Array.from({ length: +now.slice(5) }, (_, k) => now.slice(0, 5) + String(k + 1).padStart(2, '0'));
  const W = wide(), rows = ms.map(m => { const l = statsList(m); return { m, i: total(l, 'in'), o: total(l, 'out') }; }), max = Math.max(...rows.map(r => Math.max(r.i, r.o)), 1);
  const size = Math.min(W ? 150 : 54, (W ? 900 : 342) / ms.length - (W ? 6 : 3)), tall = W ? 246 : 130, thick = Math.min(W ? 18 : 7, size / 4);
  const col = r => {
    const kept = r.i ? Math.max(0, (r.i - r.o) / r.i) : 0;
    const art = ST.flow !== 'all' ? `<span class="twin" style="height:${tall}px"><i class="o" style="width:${thick * 1.6}px;height:${r.o ? Math.max(4, r.o / max * tall) : 0}px"></i></span>`
      : S.skin === 'vach' ? `<span class="twin" style="height:${tall}px;gap:${thick * .85}px"><i style="width:${thick}px;height:${r.i ? Math.max(thick, r.i / max * tall) : 2}px"></i><i class="o" style="width:${thick}px;height:${r.o ? Math.max(thick, r.o / max * tall) : 2}px"></i></span>`
      : S.skin === 'hu' ? `<span class="jar" style="width:${size}px">${jar(kept)}</span><b>${r.i ? Math.round(kept * 100) + '%' : '–'}</b>`
      : `<span class="orb" style="height:${size}px;width:${size}px"><i style="width:${Math.sqrt(r.i / max) * 100}%;height:${Math.sqrt(r.i / max) * 100}%"></i><i class="o" style="width:${Math.sqrt(r.o / max) * 100}%;height:${Math.sqrt(r.o / max) * 100}%;${r.o > r.i ? 'z-index:0' : ''}"></i></span>`;
    return `<button data-act="mon" data-id="${r.m}" aria-pressed="${r.m === ST.m}" aria-label="${monthName(r.m)}: ${ST.flow === 'all' ? L.in + ' ' + fmt(r.i) + ', ' : ''}${flowLabel()} ${fmt(r.o)}">${art}<span>${W ? L.month(+r.m.slice(5)) : L.monShort(+r.m.slice(5))}</span></button>`;
  };
  return `<div class="chart">${rows.map(col).join('')}</div>${ST.flow !== 'all' ? '' : S.skin === 'hu' ? `<p class="soft">${L.kept}</p>` : `<p class="legend"><i></i>${L.in}<i class="o"></i>${L.out}</p>`}`;
}
function subRows(id, m, cls) {
  const l = inMonth(m).filter(e => e.cat === id), c = cat(id);
  const r = [...subsOf(id).map(b => [nameOf(b), sum(l.filter(e => e.sub === b.id))]), [L.noSub, sum(l.filter(e => !e.sub))]].filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  return r.map(([t, v]) => meter(esc(t), v, Math.max(...r.map(x => x[1])), c.color, cls)).join('');
}
function statsView() {
  const m = ST.m, l = statsList(m), W = wide(), out = spent(l), inn = ofType('in').map(c => ({ c, v: sum(l.filter(e => e.cat === c.id)) })).filter(x => x.v).sort((a, b) => b.v - a.v);
  const range = `<div class="chips">${chip(L.m6, ST.range === '6', 'range', '6')}${chip(L.yr, ST.range === 'y', 'range', 'y')}</div>`;
  const split = out.filter(x => subsOf(x.c.id).length), cur = split.find(x => x.c.id === ST.cat) || split[0];
  const line = ({ c, v }) => {
    const has = subsOf(c.id).length, t = esc(nameOf(c));
    if (c.type === 'in' || !has) return meter(t, v, (c.type === 'in' ? inn : out)[0].v, c.color);
    return W ? `<button class="mlink ${c === cur?.c ? 'cur' : ''}" data-act="split" data-id="${c.id}">${meter(t, v, out[0].v, c.color)}</button>` : `<a class="mlink" href="#/stat/${c.id}">${meter(t + icon.right, v, out[0].v, c.color)}</a>`;
  };
  const mn = monthName(m), no = `<p class="soft">${L.nodata}</p>`;
  const filters = !cat('trano') ? '' : seg([['all', L.all], ['spend', L.spending], ['debt', L.trano]], ST.flow, 'flow');
  const income = ST.flow === 'all' ? `<h2>${L.from(mn)}</h2>${inn.map(line).join('') || no}` : '';
  const debtOnly = ST.flow === 'debt';
  const breakdown = debtOnly && out.length ? subRows('trano', m, 'fat') : out.map(line).join('');
  const heading = debtOnly ? L.debtDetail : L.where(mn);
  const details = W && cur && !debtOnly ? `<h2>${L.made(esc(nameOf(cur.c)))}</h2>${subRows(cur.c.id, m, 'mini')}` : '';
  const totalOut = `<a class="kv stat-total" href="${histTo(m, ST.flow === 'debt' ? 'trano' : ST.flow === 'spend' ? 'spend' : 'out')}"><span>${flowLabel()} · ${mn}</span><b>${vnd(total(l, 'out'))}${icon.right}</b></a>`;
  return `<main class="page stats">${W ? `<div class="bar"><h1>${L.stats}</h1>${range}</div>` : top(L.stats) + range}
    ${filters}${chart()}${totalOut}<div class="cols"><div><h2>${heading}</h2>${breakdown || no}</div><div>${income}${details}</div></div></main>`;
}
function statView(id) {
  const l = inMonth(ST.m).filter(e => e.cat === id).sort(byNew);
  return `<main class="page">${top(esc(nameOf(cat(id))))}${big(vnd(sum(l)), 'mdm')}<p class="soft low">${L.spentIn(monthName(ST.m))}</p>${subRows(id, ST.m, 'fat')}${l.length ? `<div class="day">${L.recent}</div>` : ''}${l.slice(0, 20).map(e => `<a class="row two-line" href="#/edit/${e.id}"><span>${title(e)}<small>${dayName(e.date)}${e.sub ? ', ' + esc(nameOf(sub(e.sub))) : ''}</small></span><b class="outflow">${itemAmt(e)}</b></a>`).join('')}</main>`;
}

// ---------- khoản lặp lại, nhóm ----------
const recRow = r => `<a class="row two-line" href="#/rec/${r.id}">${dot(cat(r.cat).color)}<span>${title(r)}<small>${L.dayN(r.day)}</small></span><b class="${inc(r) ? 'income' : 'outflow'}">${itemAmt(r)}</b></a>`;
function recsView() {
  const part = (t, h) => { const l = S.recs.filter(r => inc(r) === (t === 'in')).sort((a, b) => a.day - b.day); return l.length ? `<div class="day"><span>${h}</span><span>${signed((t === 'in' ? 1 : -1) * sum(l))}</span></div>${l.map(recRow).join('')}` : ''; };
  return `<main class="page fit">${top(L.recs)}<p class="soft">${S.recs.length ? L.recsD : L.recEmpty}</p>${part('in', L.inEach)}${part('out', L.outEach)}<div class="grow"></div><a class="btn" href="#/rec/new">${L.addRec}</a></main>`;
}
const catRow = c => { const b = subsOf(c.id); return `<a class="row cat ${b.length ? 'two-line' : ''}" href="#/cat/${c.id}">${dot(c.color)}<span>${esc(nameOf(c))}${b.length ? `<small>${b.map(x => esc(nameOf(x))).join(' · ')}</small>` : ''}</span>${icon.right}</a>`; };
const catsView = t => `<main class="page fit">${top(L.catsT)}${seg([['out', L.tabOut], ['in', L.tabIn]], t, 'cats')}${ofType(t).map(catRow).join('')}<div class="grow"></div><a class="btn" href="#/cat/new/${t}">${t === 'in' ? L.addInCat : L.addOutCat}</a></main>`;
let C; // nhóm đang sửa: {key, kind: 'cat' | 'sub', id, type, cat, name, color}
function openCat(kind, id, extra) {
  const key = [kind, id, extra].join('/'); if (C?.key === key) return true;
  const x = id === 'new' ? null : kind === 'cat' ? cat(id) : sub(id);
  if (!x && id !== 'new') return false;
  if (!x && (kind === 'cat' ? extra !== 'in' && extra !== 'out' : cat(extra)?.type !== 'out')) return false;
  const free = COLORS.find(c => !S.cats.some(k => k.type === extra && k.color === c)) || COLORS[S.cats.length % COLORS.length];
  C = x ? { ...x, key, kind, name: nameOf(x) } : { key, kind, id: '', name: '', type: extra, cat: extra, color: free };
  return true;
}
const usedBy = x => [...S.items, ...S.recs].filter(e => e[C.kind] === x);
function catForm() {
  const isCat = C.kind === 'cat', fixed = isCat && C.id && C.id === other(C.type);
  const del = C.id && !fixed ? `<button class="txt" data-act="catDel">${isCat ? L.delCat : L.delShort}</button>` : '';
  const head = isCat ? (C.id ? L.editCat : C.type === 'in' ? L.addInCat : L.addOutCat) : C.id ? L.editSub : L.addSub;
  const colors = isCat && S.skin === 'xu' ? `<div class="lab">${L.color}</div><div class="swatch">${COLORS.map(c => `<button data-act="color" data-id="${c}" aria-label="${c}" aria-pressed="${c === C.color}" style="background:${c}"></button>`).join('')}</div>` : '';
  const kids = isCat && C.id && C.type === 'out' ? `<h2>${L.subs}</h2>${subsOf(C.id).map(b => `<button class="row" data-act="toSub" data-to="#/sub/${b.id}"><span>${esc(nameOf(b))}</span><small>${L.nItem(S.items.filter(e => e.sub === b.id).length)}</small>${icon.right}</button>`).join('')}${btn(L.addSub, 'toSub', 'sec', `data-to="#/sub/new/${C.id}"`)}` : '';
  const parent = isCat ? '' : pick('parent', L.parent, esc(nameOf(cat(C.cat))), ofType('out').map(c => opt(c.id, esc(nameOf(c)), C.cat)).join(''));
  return `${top(head, del)}<label class="lab">${isCat ? L.catName : L.subName}<input id="cname" class="field" maxlength="40" autocomplete="off" enterkeyhint="done" value="${esc(C.name)}"></label>${colors}${parent}${kids}${C.id ? `<p class="soft gap">${fixed ? L.catKeep : L.follow}</p>` : ''}<div class="grow"></div>${btn(L.save, 'catSave', '', 'id="csave"')}`;
}
function catSave(quiet) {
  const name = C.name.trim(); if (!name) return false;
  const peers = C.kind === 'cat' ? ofType(C.type) : subsOf(C.cat);
  if (peers.some(x => x.id !== C.id && nameOf(x).toLowerCase() === name.toLowerCase())) { toast(L.catDup); return false; }
  return change(() => {
    const x = C.id && (C.kind === 'cat' ? cat(C.id) : sub(C.id));
    if (!x) {
      if (C.kind === 'sub') S.subs.push({ id: newId(), cat: C.cat, name });
      else { const at = S.cats.findIndex(c => c.id === other(C.type)); S.cats.splice(at < 0 ? S.cats.length : at, 0, { id: newId(), type: C.type, name, color: C.color }); }
      return;
    }
    if (name !== nameOf(x)) x.name = name;
    if (C.kind === 'cat') x.color = C.color;
    else if (x.cat !== C.cat) { x.cat = C.cat; for (const e of [...S.items, ...S.recs]) if (e.sub === x.id) e.cat = C.cat; for (const e of S.wait) if (e.sub === x.id) e.cat = C.cat; }
  }, quiet ? '' : L.catSaved);
}
function catDel() {
  const { kind, id, type } = C, used = usedBy(id), n = used.length, home = kind === 'cat' ? other(type) : sub(id).cat;
  const skip = v => kind === 'cat' ? v.split('/')[0] === id : v.split('/')[1] === id;
  const run = to => {
    const [c, b = ''] = (to || home).split('/');
    const ok = change(() => {
      for (const e of [...S.items, ...S.recs]) if (e[kind] === id) { e.cat = c; e.sub = b; }
      for (const e of S.wait) if (e[kind] === id) { if (kind === 'cat') e.cat = ''; e.sub = ''; }
      if (kind === 'cat') { S.cats = S.cats.filter(x => x.id !== id); S.subs = S.subs.filter(x => x.cat !== id); } else S.subs = S.subs.filter(x => x.id !== id);
    }, L.catGone, true);
    if (ok) leave();
  };
  ask({ title: L.askDel(C.name.trim() || nameOf(kind === 'cat' ? cat(id) : sub(id))), text: n ? L.askDelD(n) : L.askDel0, pick: n ? placeOpts(kind === 'cat' ? type : 'out', home, skip) : '', ok: n ? L.delMove(n) : L.delCat, no: L.keep }, run);
}

// ---------- hộp hỏi lại ----------
let answer;
function ask(o, fn) {
  answer = fn;
  const d = $('#ask');
  d.innerHTML = `<h2>${esc(o.title)}</h2>${o.text ? `<p class="soft">${esc(o.text)}</p>` : ''}${o.pick ? pick('askTo', L.moveTo, '', o.pick) : ''}${btn(o.ok, 'yes')}<button class="txt" data-act="no">${o.no || L.cancel}</button>`;
  if (o.pick) $('#askTo-t').textContent = $('#askTo').selectedOptions[0].textContent;
  d.showModal();
}

// ---------- cài đặt, mở đầu ----------
let installEvt;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const skinArt = { vach: () => tally('#1D2F8F'), hu: () => jar(.6, '#103A30', '#1C6A55'), xu: () => coin() };
const skins = () => `<div class="skins">${SKINS.map(k => `<button data-act="skin" data-id="${k}" aria-pressed="${S.skin === k}">${skinArt[k]()}<span>${L[k]}</span></button>`).join('')}</div>`;
const langPick = () => pick('lang', L.lang, L === STR.vi ? 'Tiếng Việt' : 'English', opt('vi', 'Tiếng Việt', L === STR.vi ? 'vi' : '') + opt('en', 'English', L === STR.en ? 'en' : ''));
const dataPart = () => `<h2>${L.data}</h2><p class="soft">${L.dataD}</p><button class="li" data-act="backup">${L.backup}</button><label class="li">${L.restore}<input type="file" id="restore" accept="application/json,.json"></label><button class="li" data-act="csv">${L.csv}</button><button class="li" data-act="wipe">${L.wipe}</button>`;
const link = (to, k, v) => `<a class="kv" href="${to}"><span>${k}</span><b>${v}</b></a>`;
const bankLink = () => link(S.wait.length ? '#/wait' : '#/paste', L.bank, S.wait.length ? L.nWaitS(S.wait.length) : L.paste);
function settingsView() {
  const install = standalone() ? '' : btn(L.install, 'install', wide() ? 'sec' : '');
  if (wide()) return `<main class="page"><h1>${L.settings}</h1><div class="cols three"><div><h2>${L.mode}</h2>${skins()}${langPick()}${link('#/money', L.startMoney, vnd(S.start))}${bankLink()}${reviewLink()}${dataPart()}${install}</div>
    <div><h2>${L.recs}</h2>${S.recs.length ? '' : `<p class="soft">${L.recEmpty}</p>`}${[...S.recs].sort((a, b) => inc(b) - inc(a) || a.day - b.day).map(recRow).join('')}<a class="btn sec" href="#/rec/new">${L.addRec}</a></div>
    <div><h2>${L.catsOut}</h2>${ofType('out').map(catRow).join('')}<a class="btn sec" href="#/cat/new/out">${L.addOutCat}</a><h2>${L.catsIn}</h2>${ofType('in').map(catRow).join('')}<a class="btn sec" href="#/cat/new/in">${L.addInCat}</a></div></div></main>`;
  return `<main class="page">${top(L.settings)}<h2>${L.mode}</h2>${skins()}<h2>${L.book}</h2>${link('#/money', L.startMoney, vnd(S.start))}${link('#/recs', L.recs, L.nRec(S.recs.length))}${link('#/cats/out', L.cats, L.nCat(S.cats.length))}${bankLink()}${reviewLink()}${langPick()}${dataPart()}${install}</main>`;
}
const welcomeView = () => `<main class="welcome"><div class="brand">${logo}<span>Cash Crush</span></div><h1>${L.pick}</h1><p>${L.pickD}</p><div>${SKINS.map(k => `<button class="w-${k}" data-act="skin" data-id="${k}"><span><b>${L[k]}</b>${L[k + 'D']}</span>${k === 'xu' ? coin('#FFCB3D', '#35205E', '#B9A5E6') : skinArt[k]()}</button>`).join('')}</div></main>`;
let M = 0; // số đang nhập ở màn tiền ban đầu
const moneyView = first => `<main class="page fit start">${first ? `<div class="mark">${skinArt[S.skin]()}</div><h1>${L.startQ}</h1>` : top(L.startMoney)}<p class="soft">${L.startD}</p><div class="amt" id="mny"></div><div class="grow"></div>${keypad()}${btn(first ? L.begin : L.save, first ? 'begin' : 'setStart')}${first ? `<button class="txt" data-act="later">${L.later}</button>` : ''}</main>`;
function paintMoney() { const t = vnd(M); $('#mny').textContent = t; $('#mny').style.setProperty('--n', t.length); }

// ---------- điều hướng ----------
let depth = history.state?.d ?? 0, shown = null;
const go = h => { history.replaceState(history.state, '', h); render(); };
const push = h => { depth++; history.pushState({ d: depth }, '', h); render(); };
const leave = () => { C = null; if (depth > 0) history.back(); else go(/^#\/(rec|cat|sub|money)/.test(location.hash) ? '#/settings' : '#/'); };
function dress() {
  L = STR[S.lang || ((navigator.language || 'vi').toLowerCase().startsWith('vi') ? 'vi' : 'en')];
  const r = document.documentElement; r.lang = L === STR.vi ? 'vi' : 'en'; r.dataset.skin = S.skin || 'none'; r.dataset.wide = wide() ? '1' : '';
  $('meta[name=theme-color]').content = S.skin === 'hu' ? '#E3EEE8' : '#ffffff';
}
function shell(cur, main, right = '') {
  const nav = [['home', '#/', icon.home], ['history', '#/history', icon.list], ['stats', '#/stats', icon.stat], ['settings', '#/settings', icon.set]];
  return `<div class="shell"><nav><div class="brand">${logo}<span>Cash Crush</span></div>${nav.map(([k, to, ic]) => `<a href="${to}" ${k === cur ? 'aria-current="page"' : ''}>${ic}${L[k]}</a>`).join('')}${skins()}</nav>${main}${right}</div>`;
}
function render() {
  dress();
  const root = $('#app'), form = $('#form'), W = wide(); let [, page = '', a = '', b = ''] = location.hash.split('/');
  const put = html => { root.innerHTML = html; };
  if (form.open) form.close();
  if ($('#ask').open) $('#ask').close();
  const fresh = shown !== location.hash, came = shown; shown = location.hash;
  if (!S.skin) { put(welcomeView()); return scrollTo(0, 0); }
  if (!S.asked) { M = 0; put(moneyView(true)); paintMoney(); return scrollTo(0, 0); }
  if (page !== 'cat' && page !== 'sub') C = null;
  if ((page === 'edit' && !openItem(a)) || (page === 'wait' && a && !openWait(a)) || (page === 'rec' && !openRec(a)) || (page === 'cat' && !openCat('cat', a, b)) || (page === 'sub' && !openCat('sub', a, b)) || (page === 'stat' && (!cat(a) || !subsOf(a).length))) return go('#/');
  if (page === 'history') { H.m = /^\d{4}-(0[1-9]|1[0-2])$/.test(a) ? a : thisMonth(); H.f = b === 'in' || b === 'out' || b === 'spend' || cat(b) ? b : ''; if (fresh && !W && !H.open) H.q = ''; }
  else if (page !== 'edit') { H.q = ''; H.open = false; }
  if (!cat('trano')) ST.flow = 'all';
  if (page === 'stats' && !ST.m) ST.m = thisMonth(); if (page === 'stat') { ST.m ||= thisMonth(); ST.cat = a; }
  if (page === 'paste' && fresh) { B.text = ''; B.from = came; }
  if (page === 'paste' || (page === 'wait' && !a)) readPaste();
  if (W) {
    if (page === 'wait' || page === 'paste') { put(shell('home', waitView(), pasteSide())); if (fresh && !a) $('#bank').focus(); }
    else if (page === 'review') put(shell('settings', reviewView()));
    else if (page === 'edit') { H.m ||= D.date.slice(0, 7); put(shell('history', histView(), side())); }
    else if (page === 'history') { D = newDraft(); put(shell('history', histView(), side())); }
    else if (page === 'stats' || page === 'stat') put(shell('stats', statsView()));
    else if (['settings', 'recs', 'cats', 'rec', 'cat', 'sub', 'money'].includes(page)) {
      put(shell('settings', settingsView()));
      const f = page === 'rec' ? recView() : page === 'cat' || page === 'sub' ? `<main class="page fit">${catForm()}</main>` : page === 'money' ? moneyView(false) : '';
      if (f) { form.innerHTML = f; form.showModal(); }
    } else { D = newDraft(page === 'add' && a === 'in' ? 'in' : 'out'); put(shell('home', homeView(), side())); if (fresh) focusLine(); }
  } else if (page === 'paste') { put(pasteView()); if (fresh) $('#bank').focus(); }
  else if (page === 'review') put(reviewView());
  else if (page === 'wait') put(a ? pasteView() : waitView());
  else if (page === 'add') { D = newDraft(a === 'in' ? 'in' : 'out'); put(addView()); focusLine(); }
  else if (page === 'edit') put(editView());
  else if (page === 'rec') put(recView());
  else if (page === 'cat' || page === 'sub') put(`<main class="page fit">${catForm()}</main>`);
  else if (page === 'money') put(moneyView(false));
  else put(page === 'history' ? histView() : page === 'stats' ? statsView() : page === 'stat' ? statView(a) : page === 'recs' ? recsView() : page === 'cats' ? catsView(a === 'in' ? 'in' : 'out') : page === 'settings' ? settingsView() : homeView());
  paint();
  if (page === 'money') { M = Math.max(0, S.start); paintMoney(); }
  if (fresh) scrollTo(0, 0);
}
addEventListener('popstate', () => { depth = history.state?.d ?? 0; render(); });
const redraw = () => { const y = scrollY; render(); scrollTo(0, y); };
wideQ.addEventListener('change', render);

// ---------- thao tác ----------
function download(name, type, body) {
  const u = URL.createObjectURL(new Blob([body], { type })), l = document.createElement('a');
  l.href = u; l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
const typed = (v, k) => { const n = k === 'del' ? Math.floor(v / 10) : +(String(v) + k); return n <= MAX ? n : v; };
const ACT = {
  dayInfo(el) {
    const date = el.dataset.id, list = S.items.filter(e => e.date === date);
    const d = $('#ask');
    d.innerHTML = `<h2>${dayName(date)}</h2>${kv(L.in, vnd(total(list, 'in')))}${kv(L.out, vnd(total(list, 'out')))}${kv(L.netDay, signed(net(list)) + ' đ')}${list.sort(byNew).map(row).join('')}${btn(L.close, 'no')}`;
    d.showModal();
  },
  hideReview() { if (change(() => { S.hideReview = true; }, L.saved, true)) leave(); },
  moveDebt() {
    const ids = new Set($$('input[name=move]:checked').map(x => x.value));
    const rows = debtCandidates(S).filter(({ e }) => ids.has(e.id));
    if (rows.length && change(() => {
      for (const { e, target } of rows) { e.cat = target.cat; e.sub = target.sub; }
    }, L.saved, true)) leave();
  },
  flow(el) { ST.flow = el.dataset.id; ST.cat = ''; render(); },
  // Chọn nhóm cho một nơi thì các khoản chờ khác cùng nơi đó cũng theo.
  waitCat(el) { const { id, c } = el.dataset; change(() => { const e = S.wait.find(x => x.id === id); for (const x of S.wait) if (x === e || (!x.cat && x.from && x.from === e.from && x.type === e.type)) { x.cat = c; x.sub = ''; } }); redraw(); },
  waitKeep(el) { change(() => { S.wait.find(x => x.id === el.dataset.id).skip = ''; }); redraw(); },
  waitDrop() { const { wait } = D; if (change(() => { S.wait = S.wait.filter(e => e.id !== wait); }, L.dropped, true)) bankDone(); },
  waitSave() {
    const { ask: a, ready, skip } = waiting();
    if (!change(() => { S.items.push(...ready.map((e, k) => itemOf(e, k))); S.wait = a; }, L.savedAll(ready.length, skip.length), true)) return;
    navigator.storage?.persist?.();
    if (a.length || wide()) redraw(); else leave();
  },
  queue() {
    const l = B.list;
    if (!change(() => { S.wait.push(...l.map(({ ...e }, k) => ({ id: newId() + k, ...e }))); }, L.queued(l.length))) return;
    if (B.from === '#/wait') bankDone(); else { B.text = ''; go('#/wait'); }
  },
  back: leave, commit, catSave: () => { if (catSave()) leave(); }, catDel,
  undo() { const f = undo; $('#toast').classList.remove('on'); undo = null; f?.(); },
  go: el => go(el.dataset.to), open: el => (wide() ? go : push)('#/edit/' + el.dataset.id),
  yes() { const f = answer, v = $('#askTo')?.value; $('#ask').close(); f?.(v); }, no() { $('#ask').close(); },
  skin(el) { const y = scrollY; change(() => { S.skin = el.dataset.id; }); render(); scrollTo(0, y); },
  type(el) { setType(el.dataset.id); paint(); },
  cat(el) { if (D.cat !== el.dataset.id) { D.cat = el.dataset.id; D.sub = ''; } D.catSet = true; paint(); },
  sub(el) { D.sub = D.sub === el.dataset.id ? '' : el.dataset.id; D.catSet = true; paint(); },
  rep() { D.rep = !D.rep; paint(); },
  key(el) { if ($('#mny')) { M = typed(M, el.dataset.k); paintMoney(); } else { D.amount = typed(D.amount, el.dataset.k); paint(); } },
  begin() { change(() => { S.start = M - net(S.items); S.asked = true; }); go('#/'); }, later() { change(() => { S.asked = true; }); go('#/'); },
  setStart() { if (change(() => { S.start = M; }, L.saved)) leave(); },
  remove() { const id = D.id, m = H.m; if (!change(() => { S.items = S.items.filter(e => e.id !== id); }, L.removed, true)) return; if (wide()) go('#/history/' + m); else leave(); },
  recDel() { const id = D.id; if (change(() => { S.recs = S.recs.filter(r => r.id !== id); }, L.recGone, true)) leave(); },
  find() { H.open = !H.open; H.q = ''; render(); if (H.open) $('#q').focus(); },
  range(el) { ST.range = el.dataset.id; ST.m = thisMonth(); render(); }, mon(el) { ST.m = el.dataset.id; render(); }, split(el) { ST.cat = el.dataset.id; render(); },
  cats: el => go('#/cats/' + el.dataset.id),
  color(el) { C.color = el.dataset.id; $$('.swatch button').forEach(b => b.setAttribute('aria-pressed', b === el)); },
  toSub(el) { const x = cat(C.id); if ((C.name.trim() !== nameOf(x) || C.color !== x.color) && !catSave(true)) return; push(el.dataset.to); },
  async install() { const e = installEvt; installEvt = null; if (e) return e.prompt(); ask({ title: L.install, text: L.installD + ' ' + (isIOS() ? L.iosHow : L.andHow), ok: L.close, no: L.cancel }, () => {}); $('#ask .txt').remove(); },
  backup() { download('cash-crush-' + today() + '.json', 'application/json', JSON.stringify(S, null, 1)); },
  csv() {
    const q = s => '"' + String(s).replace(/^[=+@\-\t\r]/, c => "'" + c).replace(/"/g, '""') + '"';
    const rows = [...S.items].sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at).map(e => [e.date, inc(e) ? L.in : L.out, q(nameOf(cat(e.cat))), q(e.sub ? nameOf(sub(e.sub)) : ''), q(e.note), e.amount].join(','));
    download('cash-crush-' + today() + '.csv', 'text/csv', String.fromCharCode(65279) + [L.csvHead.join(','), ...rows].join('\r\n'));
  },
  wipe() {
    if (!S.items.length && !S.recs.length && !S.wait.length) return toast(L.noWipe);
    ask({ title: L.wipe, text: L.askWipe(S.items.length), ok: L.wipe }, () => { change(() => { S.items = []; S.recs = []; S.wait = []; }, L.wiped, true); render(); });
  },
};
document.addEventListener('click', ev => {
  if (ev.target.id === 'ask') return ev.target.close();
  if (ev.target.id === 'form') return leave();
  const a = ev.target.closest('a[href^="#/"]');
  if (a) { ev.preventDefault(); const h = a.getAttribute('href'); if (wide() && /^#\/(edit)?/.exec(h) && (a.closest('nav') || a.closest('table'))) go(h); else push(h); return; }
  const el = ev.target.closest('[data-act]'); if (el && !el.disabled) ACT[el.dataset.act]?.(el);
});
// Ô số tiền: luôn hiện dạng 65.000 đ, giữ con trỏ đúng chỗ, gõ "65k" thành 65.000.
function amountTyped(t, ev) {
  const raw = t.value, digits = s => s.replace(/\D/g, '');
  let n = digits(raw), right = digits(raw.slice(t.selectionStart)).length;
  if (/k/i.test(ev.data || '')) n += '000';
  if (ev.inputType === 'deleteContentBackward' && +n === D.amount && n) n = n.slice(0, -1);
  if (+n <= MAX) D.amount = +n;
  paint();
  let p = t.value.length; while (p > 0 && digits(t.value.slice(p)).length < right) p--;
  while (p > 0 && !/\d/.test(t.value[p - 1])) p--;
  t.setSelectionRange(p, p);
}
document.addEventListener('input', ev => {
  const t = ev.target, v = t.value;
  if (t.name === 'move') {
    const n = $$('input[name=move]:checked').length, b = $('[data-act=moveDebt]');
    b.disabled = !n; b.textContent = L.moveDebt(n);
  } else if (t.id === 'text') { if (v.includes('\n')) t.value = v.replace(/\n/g, ' '); D.text = t.value; reparse(); paint(); }
  else if (t.id === 'bank') { B.text = v; readPaste(); $('#bankbox').innerHTML = bankBox(); paint(); }
  else if (t.id === 'btype') { setType(v); paint(); }
  else if (t.id === 'amount') amountTyped(t, ev);
  else if (t.id === 'note') { D.note = v; noteGuess(); paint(); }
  else if (t.id === 'date') { if (isDate(v) && v <= today()) { D.date = v; D.dateSet = true; D.time = ''; } paint(); }
  else if (t.id === 'place') { [D.cat, D.sub = ''] = v.split('/'); D.catSet = true; paint(); }
  else if (t.id === 'day') { D.day = +v; paint(); }
  else if (t.id === 'q') { H.q = v; $('#hist').innerHTML = histBody(); }
  else if (t.id === 'cname') { C.name = v; $('#csave').disabled = !v.trim(); }
  else if (t.id === 'parent') { C.cat = v; $('#parent-t').textContent = nameOf(cat(v)); }
  else if (t.id === 'askTo') $('#askTo-t').textContent = t.selectedOptions[0].textContent;
  else if (t.id === 'lang') { change(() => { S.lang = v; }); render(); }
});
document.addEventListener('focusin', ev => { if (ev.target.id === 'date') ev.target.showPicker && ev.target.matches(':active') && ev.target.showPicker(); });
document.addEventListener('keydown', ev => {
  const t = ev.target;
  if (ev.isComposing || ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if (ev.key === 'Enter' && ['text', 'amount', 'note', 'cname'].includes(t.id)) {
    ev.preventDefault();
    if (t.id === 'cname') ACT.catSave(); else if (t.id === 'note' && !wide()) t.blur(); else commit();
  } else if ($('.keys') && !/INPUT|SELECT|TEXTAREA/.test(t.tagName) && !$('#ask').open) {
    if (/^\d$/.test(ev.key)) ACT.key({ dataset: { k: ev.key } }); else if (ev.key === 'Backspace') { ev.preventDefault(); ACT.key({ dataset: { k: 'del' } }); }
    else if (ev.key === 'Enter' && t.tagName !== 'BUTTON') $('.btn[data-act=commit],.btn[data-act=begin],.btn[data-act=setStart]')?.click();
  }
});
document.addEventListener('change', async ev => {
  if (ev.target.id !== 'restore') return;
  let n = null; try { n = clean(JSON.parse(await ev.target.files[0].text())); } catch {}
  ev.target.value = '';
  if (!n) return toast(L.badFile);
  ask({ title: L.restore, text: L.askRestore(S.items.length, n.items.length), ok: L.restore }, () => { change(() => { S = { ...n, skin: n.skin || S.skin, asked: true }; runRecs(S, today()); }, L.restored, true); render(); });
});
$('#form').addEventListener('cancel', ev => { ev.preventDefault(); leave(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });

// ---------- khởi động ----------
const busy = () => $('#form').open || $('#ask').open || (/^#\/(add|paste|wait\/|edit|rec\/|cat\/|sub|money)/.test(location.hash) || wide()) && !!(D?.amount || D?.note || C || B.text);
function catchUp() { let n = 0; if (S.recs.some(r => r.next <= today())) change(() => { n = runRecs(S, today()); }); return n; }
addEventListener('storage', e => { if (e.key !== KEY) return; let n; try { n = clean(JSON.parse(e.newValue)); } catch {} S = n || blank(); if (!busy()) render(); });
let seen = today();
document.addEventListener('visibilitychange', () => { if (document.hidden || seen === today()) return; seen = today(); const n = catchUp(); if (!busy()) render(); if (n) toast(L.auto(n)); });
const added = catchUp();
render();
if (added) toast(L.auto(added));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
