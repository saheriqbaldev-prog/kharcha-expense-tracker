'use strict';
// Kharcha: income and expense tracker in Pakistani rupees. Everything is kept in localStorage.

const CATS = {
  expense: [
    { id: 'food', name: 'Food & dining', emoji: '🍛', color: '#e8833a' },
    { id: 'groceries', name: 'Groceries', emoji: '🛒', color: '#12805c' },
    { id: 'transport', name: 'Transport', emoji: '🛺', color: '#2f6fd1' },
    { id: 'bills', name: 'Bills & utilities', emoji: '💡', color: '#d4a20b' },
    { id: 'mobile', name: 'Mobile & internet', emoji: '📶', color: '#7c5cd6' },
    { id: 'shopping', name: 'Shopping', emoji: '🛍️', color: '#d1477a' },
    { id: 'education', name: 'Education', emoji: '📚', color: '#0e9aa7' },
    { id: 'health', name: 'Health', emoji: '💊', color: '#c2410c' },
    { id: 'entertainment', name: 'Entertainment', emoji: '🎬', color: '#5b6b8c' },
    { id: 'family', name: 'Family & gifts', emoji: '🎁', color: '#a16207' },
    { id: 'other', name: 'Other', emoji: '📦', color: '#8a8f8c' },
  ],
  income: [
    { id: 'salary', name: 'Salary', emoji: '💼', color: '#12805c' },
    { id: 'freelance', name: 'Freelance', emoji: '💻', color: '#2f6fd1' },
    { id: 'pocket', name: 'Pocket money', emoji: '💵', color: '#a16207' },
    { id: 'other-in', name: 'Other income', emoji: '➕', color: '#8a8f8c' },
  ],
};
const CAT = Object.fromEntries([...CATS.expense, ...CATS.income].map((c) => [c.id, c]));

// ---------- helpers ----------
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const nf = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 });
const rs = (n) => (n < 0 ? '−Rs ' : 'Rs ') + nf.format(Math.abs(Math.round(n)));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const monthOf = (d) => d.slice(0, 7);
const parseDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const monthName = (m) => parseDay(m + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const daysIn = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate(); };

const store = {
  get(k, d) { try { const v = localStorage.getItem('kharcha-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('kharcha-' + k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } },
};

const S = {
  tx: store.get('tx', []),
  budget: store.get('budget', 0),
  month: monthOf(today()),
  filter: { q: '', cat: '', type: '' },
  editing: null, formType: 'expense', formCat: 'food',
  undo: null,
};
const save = () => { store.set('tx', S.tx); store.set('budget', S.budget); };

// ---------- sample data ----------
function sampleData() {
  const out = [];
  const now = new Date();
  for (let back = 2; back >= 0; back--) {
    const first = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const last = back === 0 ? now.getDate() : new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const add = (type, cat, amount, day, note) => {
      if (day <= last) out.push({ id: uid(), type, cat, amount, date: iso(new Date(first.getFullYear(), first.getMonth(), day)), note });
    };
    add('income', 'salary', 85000, 1, 'Monthly salary');
    add('income', 'freelance', pick([15000, 18000, 22000]), 18, 'Website project');
    add('expense', 'bills', rnd(52, 74) * 100, 5, 'Electricity bill');
    add('expense', 'bills', rnd(12, 22) * 100, 6, 'Gas bill');
    add('expense', 'mobile', 2500, 3, 'Home internet');
    add('expense', 'mobile', 1200, 8, 'Mobile package');
    add('expense', 'education', rnd(15, 35) * 100, 12, 'Books and printing');
    for (let day = 2; day <= last; day += rnd(5, 8)) add('expense', 'groceries', rnd(25, 75) * 100, day, pick(['Weekly groceries', 'Fruit and vegetables', 'Monthly ration']));
    for (let day = 1; day <= last; day++) {
      if (Math.random() < 0.55) add('expense', 'food', rnd(3, 25) * 100, day, pick(['Lunch at the canteen', 'Chai and samosa', 'Dinner with friends', 'Biryani takeaway', 'Pizza night', 'Coffee']));
      if (Math.random() < 0.45) add('expense', 'transport', rnd(3, 12) * 50, day, pick(['Ride to university', 'Petrol', 'Rickshaw', 'Metro bus card top-up']));
    }
    add('expense', 'shopping', rnd(20, 60) * 100, rnd(10, 26), pick(['New shoes', 'Winter jacket', 'Kurta', 'Headphones']));
    add('expense', 'health', rnd(6, 25) * 100, rnd(4, 27), 'Pharmacy');
    add('expense', 'entertainment', rnd(8, 20) * 100, rnd(13, 28), pick(['Cinema', 'Streaming subscription', 'Cricket match tickets']));
    add('expense', 'family', rnd(20, 50) * 100, rnd(15, 28), pick(['Gift for my sister', 'Birthday gift', 'Wedding gift']));
  }
  return out;
}

// ---------- render ----------
function render() {
  const m = S.month;
  $('monthLabel').textContent = monthName(m);
  $('nextM').disabled = m >= monthOf(today());
  const list = S.tx.filter((t) => monthOf(t.date) === m);
  const inc = list.filter((t) => t.type === 'income'), exp = list.filter((t) => t.type === 'expense');
  const sumInc = inc.reduce((s, t) => s + t.amount, 0), sumExp = exp.reduce((s, t) => s + t.amount, 0);

  $('sBal').textContent = rs(sumInc - sumExp);
  $('sBalNote').textContent = sumInc ? `You kept ${Math.max(0, Math.round(((sumInc - sumExp) / sumInc) * 100))}% of your income` : 'Income minus expenses';
  $('sInc').textContent = rs(sumInc); $('sIncN').textContent = inc.length + (inc.length === 1 ? ' entry' : ' entries');
  $('sExp').textContent = rs(sumExp); $('sExpN').textContent = exp.length + (exp.length === 1 ? ' entry' : ' entries');
  renderBudget(sumExp);
  renderDonut(exp, sumExp);
  renderDays(exp);
  renderList(list);
}

function renderBudget(spent) {
  const card = $('budgetBtn');
  card.classList.remove('warn', 'over');
  if (!S.budget) {
    $('sBud').textContent = 'Set a budget'; $('budFill').style.width = '0';
    $('sBudNote').textContent = 'Tap to set a monthly limit';
    return;
  }
  const left = S.budget - spent, pct = spent / S.budget;
  $('sBud').textContent = rs(left);
  $('budFill').style.width = Math.min(100, pct * 100) + '%';
  if (pct > 1) { card.classList.add('over'); $('sBudNote').textContent = `${rs(spent - S.budget)} over your ${rs(S.budget)} budget`; }
  else { if (pct > 0.8) card.classList.add('warn'); $('sBudNote').textContent = `${Math.round(pct * 100)}% of ${rs(S.budget)} used`; }
}

function renderDonut(exp, total) {
  const by = {};
  exp.forEach((t) => { by[t.cat] = (by[t.cat] || 0) + t.amount; });
  let rows = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([id, amt]) => ({ ...(CAT[id] || CAT.other), amt }));
  if (rows.length > 6) {
    const rest = rows.slice(5).reduce((s, r) => s + r.amt, 0);
    rows = rows.slice(0, 5).concat({ id: 'rest', name: 'Everything else', color: '#b7bbb8', amt: rest });
  }
  const R = 62, C = 2 * Math.PI * R;
  let off = 0, arcs = `<circle cx="80" cy="80" r="${R}" fill="none" stroke="#efebe2" stroke-width="22"/>`;
  rows.forEach((r) => {
    const len = (r.amt / total) * C, gap = rows.length > 1 ? Math.min(2, len / 3) : 0;
    arcs += `<circle cx="80" cy="80" r="${R}" fill="none" stroke="${r.color}" stroke-width="22" stroke-dasharray="${Math.max(0, len - gap)} ${C}" stroke-dashoffset="${-off}"><title>${esc(r.name)}: ${rs(r.amt)}</title></circle>`;
    off += len;
  });
  $('donut').innerHTML = arcs;
  $('dTotal').textContent = rs(total);
  $('legend').innerHTML = rows.length
    ? rows.map((r) => `<li><i style="background:${r.color}"></i><span>${esc(r.name)}</span><span class="amt">${rs(r.amt)}</span><span class="pct">${Math.round((r.amt / total) * 100)}%</span></li>`).join('')
    : '<li class="none">No spending this month yet.</li>';
}

function renderDays(exp) {
  const n = daysIn(S.month), per = new Array(n).fill(0);
  exp.forEach((t) => { per[+t.date.slice(8, 10) - 1] += t.amount; });
  const max = Math.max(1, ...per);
  const isNow = S.month === monthOf(today());
  const counted = isNow ? new Date().getDate() : n;
  const avg = per.slice(0, counted).reduce((s, v) => s + v, 0) / counted;
  const tday = isNow ? new Date().getDate() : -1;
  const label = (d) => parseDay(`${S.month}-${pad(d)}`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  $('days').innerHTML = per.map((v, i) => `<div class="d${v ? ' has' : ''}${i + 1 === tday ? ' today' : ''}" style="height:${(v / max) * 100}%" title="${label(i + 1)}: ${rs(v)}"></div>`).join('') +
    (avg > 0 ? `<div class="avg" style="bottom:${(avg / max) * 100}%"><span>avg ${rs(avg)}</span></div>` : '');
  $('dailyAvg').textContent = avg > 0 ? `About ${rs(avg)} a day` : '';
  const ticks = [1, 8, 15, 22, n];
  $('axis').innerHTML = ticks.map((d) => `<span>${d}</span>`).join('');
}

function dayHeading(d) {
  const t = today();
  const y = iso(new Date(Date.now() - 864e5));
  if (d === t) return 'Today';
  if (d === y) return 'Yesterday';
  return parseDay(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function renderList(monthList) {
  const f = S.filter, q = f.q.toLowerCase();
  const rows = monthList
    .filter((t) => (!f.type || t.type === f.type) && (!f.cat || t.cat === f.cat) && (!q || (t.note || '').toLowerCase().includes(q) || (CAT[t.cat] || CAT.other).name.toLowerCase().includes(q)))
    .sort((a, b) => (a.date === b.date ? (b.created || 0) - (a.created || 0) : a.date < b.date ? 1 : -1));
  const el = $('list');
  if (!S.tx.length) {
    el.innerHTML = `<div class="empty"><b>No transactions yet</b><span>Add your first expense, or load sample data to look around.</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn primary" type="button" data-act="add">＋ Add expense</button><button class="btn" type="button" data-act="sample">Load sample data</button></div></div>`;
    return;
  }
  if (!rows.length) { el.innerHTML = `<div class="empty"><b>Nothing here</b><span>${monthList.length ? 'No transaction matches these filters.' : 'No transactions in ' + monthName(S.month) + '.'}</span></div>`; return; }
  const groups = {};
  rows.forEach((t) => (groups[t.date] = groups[t.date] || []).push(t));
  el.innerHTML = Object.entries(groups).map(([d, items]) => {
    const net = items.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);
    return `<div class="group"><h4>${dayHeading(d)}<span class="${net >= 0 ? 'pos' : ''}">${net >= 0 ? '+' : ''}${rs(net)}</span></h4>` +
      items.map((t) => {
        const c = CAT[t.cat] || CAT.other;
        return `<button class="row" type="button" data-id="${t.id}" aria-label="Edit ${esc(t.note || c.name)}, ${rs(t.amount)}">
          <span class="ci" style="background:${c.color}1f">${c.emoji}</span>
          <span><span class="t">${esc(t.note || c.name)}</span><span class="c">${esc(c.name)}</span></span>
          <span class="a ${t.type === 'income' ? 'pos' : ''}">${t.type === 'income' ? '+' : '−'}${rs(t.amount)}</span></button>`;
      }).join('') + '</div>';
  }).join('');
}

// ---------- add / edit dialog ----------
const dlg = $('txDlg');
function setFormType(type) {
  S.formType = type;
  document.querySelectorAll('#tType button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === type)));
  if (!CATS[type].some((c) => c.id === S.formCat)) S.formCat = CATS[type][0].id;
  $('tCats').innerHTML = CATS[type].map((c) => `<button type="button" data-cat="${c.id}" aria-pressed="${c.id === S.formCat}">${c.emoji} ${c.name}</button>`).join('');
}
function openForm(t) {
  S.editing = t ? t.id : null;
  $('txTitle').textContent = t ? 'Edit transaction' : 'Add transaction';
  $('tDel').hidden = !t;
  S.formCat = t ? t.cat : 'food';
  setFormType(t ? t.type : 'expense');
  $('tAmt').value = t ? t.amount : '';
  const defDate = monthOf(today()) === S.month ? today() : `${S.month}-01`;
  $('tDate').value = t ? t.date : defDate;
  $('tDate').max = today();
  $('tNote').value = t ? t.note : '';
  $('tErr').textContent = '';
  dlg.showModal();
  setTimeout(() => $('tAmt').focus(), 30);
}
function saveForm() {
  const amount = Math.round(Number(String($('tAmt').value).replace(/[,\s]/g, '').replace(/^rs\.?/i, '')));
  const date = $('tDate').value;
  if (!amount || amount <= 0 || amount > 1e9) { $('tErr').textContent = 'Enter an amount in rupees, for example 1500.'; $('tAmt').focus(); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { $('tErr').textContent = 'Pick a date.'; return; }
  const data = { type: S.formType, cat: S.formCat, amount, date, note: $('tNote').value.trim() };
  if (S.editing) Object.assign(S.tx.find((t) => t.id === S.editing), data);
  else S.tx.push({ id: uid(), created: Date.now(), ...data });
  save();
  S.month = monthOf(date);
  dlg.close();
  render();
}
function removeTx(id) {
  const i = S.tx.findIndex((t) => t.id === id);
  if (i < 0) return;
  const [gone] = S.tx.splice(i, 1);
  save(); render();
  toast('Transaction deleted', () => { S.tx.splice(i, 0, gone); save(); render(); });
}

// ---------- budget dialog ----------
const bdlg = $('budDlg');
$('budgetBtn').addEventListener('click', () => { $('bAmt').value = S.budget || ''; bdlg.showModal(); });
$('bSave').addEventListener('click', () => {
  const v = Math.round(Number(String($('bAmt').value).replace(/[,\s]/g, '')));
  S.budget = v > 0 ? v : 0; save(); bdlg.close(); render();
});
$('budForm').addEventListener('submit', (e) => { if (e.submitter && e.submitter.value === 'cancel') return; e.preventDefault(); $('bSave').click(); });

// ---------- toast with undo ----------
let toastTimer = 0;
function toast(text, undo) {
  S.undo = undo;
  $('toastTxt').textContent = text;
  $('undoBtn').hidden = !undo;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; S.undo = null; }, 5000);
}
$('undoBtn').addEventListener('click', () => { if (S.undo) S.undo(); S.undo = null; $('toast').hidden = true; });

// ---------- CSV export ----------
function exportCSV() {
  const rows = S.tx.filter((t) => monthOf(t.date) === S.month).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!rows.length) { toast('Nothing to export for ' + monthName(S.month)); return; }
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = ['Date,Type,Category,Amount (PKR),Note']
    .concat(rows.map((t) => [t.date, t.type, (CAT[t.cat] || CAT.other).name, t.amount, t.note || ''].map(q).join(',')))
    .join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `kharcha-${S.month}.csv` });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- wiring ----------
function shiftMonth(by) {
  const d = parseDay(S.month + '-01');
  d.setMonth(d.getMonth() + by);
  S.month = monthOf(iso(d));
  render();
}
$('prevM').addEventListener('click', () => shiftMonth(-1));
$('nextM').addEventListener('click', () => shiftMonth(1));
$('addBtn').addEventListener('click', () => openForm(null));
$('exportBtn').addEventListener('click', exportCSV);
$('tType').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setFormType(b.dataset.type); });
$('tCats').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  S.formCat = b.dataset.cat;
  $('tCats').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
});
$('tSave').addEventListener('click', saveForm);
$('txForm').addEventListener('submit', (e) => { if (e.submitter && e.submitter.value === 'cancel') return; e.preventDefault(); saveForm(); });
$('tDel').addEventListener('click', () => { const id = S.editing; dlg.close(); removeTx(id); });
$('list').addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]');
  if (act && act.dataset.act === 'add') return openForm(null);
  if (act && act.dataset.act === 'sample') { S.tx = sampleData(); S.budget = S.budget || 70000; save(); render(); return; }
  const row = e.target.closest('.row');
  if (row) openForm(S.tx.find((t) => t.id === row.dataset.id));
});
$('fq').addEventListener('input', (e) => { S.filter.q = e.target.value; render(); });
$('fcat').innerHTML += [...CATS.expense, ...CATS.income].map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
$('fcat').addEventListener('change', (e) => { S.filter.cat = e.target.value; render(); });
document.querySelector('.tx .seg').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  S.filter.type = b.dataset.type;
  b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  render();
});
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.target.matches('input, select, textarea') && !dlg.open && !bdlg.open) { e.preventDefault(); openForm(null); }
});

render();
