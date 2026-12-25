import * as L from './logic.js';
import { body, figures, cell, labelBody, parts } from './figures.js';
import { makeSync } from './sync.js';
const { esc, rich } = L, $ = id => document.getElementById(id), KEY = 'scioly-ap-v1';
const SYS = { r: 'Respiratory', d: 'Digestive', i: 'Immune', t: 'Review and tests' };
const app = $('app');
let data, state, today, sync, saved = '', shared = null, cards = { deck: 'all', list: [], pos: 0, open: false, hide: false };

const load = async n => { const r = await fetch(`data/${n}.json`); if (!r.ok) throw Error(n); return r.json(); };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ } };
const save = () => { keep(); if (state.who && !isParent()) sync.save(state.who, kid()); };
const words = { saving: 'Saving…', saved: 'Saved', offline: 'Saved on this device. It will sync when you’re back online.' };
const showSaved = s => { saved = s; if ($('saved')) $('saved').textContent = words[s] ?? ''; };
// Bring in progress from other devices, then send back anything the Sheet was missing.
async function pull() {
  if (!sync.on || !state.who) return;
  const who = state.who;
  try {
    const kids = await sync.load();
    if (isParent()) { shared = kids; if (state.who === who && !location.hash.slice(1).replace('today', '')) progress(); return; }
    const mine = kid(), both = L.mergeKid(mine, kids[who]);
    const news = JSON.stringify(both) !== JSON.stringify(L.mergeKid(mine, null));
    state.kids[who] = both; keep();
    if (JSON.stringify(L.merge(both.done, {})) !== JSON.stringify(kids[who]?.done ?? {}) || JSON.stringify(both.known) !== JSON.stringify(kids[who]?.known ?? {})) sync.save(who, both);
    if (news && state.who === who && !location.hash.startsWith('#guide') && !location.hash.startsWith('#cards')) route();
  } catch { if (isParent()) { shared = false; progress(); } else showSaved('offline'); }
}
const PARENT = 'Parent', isParent = () => state.who === PARENT, nobody = L.blankKid();
const kid = () => isParent() ? nobody : state.kids[state.who] ??= L.blankKid();
const lesson = id => data.lessons.find(l => l.id === id);
const deck = id => data.cards.find(d => d.id === id);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function bar(page) {
  const tabs = [['today', isParent() ? 'Progress' : 'Today'], ['calendar', 'Calendar'], ['guide', 'Guide'], ...(isParent() ? [] : [['cards', 'Cards']]), ['tests', 'Tests']];
  $('bar').innerHTML = `<b>Anatomy study crew</b>${state.who ? `<nav aria-label="Main">${tabs.map(([h, t]) => `<a href="#${h}"${h === page ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><button id="who" aria-label="Switch person. Now ${esc(state.who)}">${esc(state.who)}</button>` : ''}`;
  if ($('who')) $('who').onclick = () => { if (sync.waiting) sync.now(state.who, kid()); state.who = null; keep(); route(); };
}

function pick() {
  app.innerHTML = `<section class="field t"><div class="wrap hero"><div><h1>Who’s here today?</h1><p>Pick your name to start.</p><div class="kids">${data.settings.kids.map(k => `<button class="fill" data-kid="${esc(k)}">${esc(k)}</button>`).join('')}<button id="parent" data-kid="${PARENT}">Parent</button></div></div>${body('t')}</div></section>`;
  app.querySelectorAll('[data-kid]').forEach(b => b.onclick = () => { state.who = b.dataset.kid; kid(); keep(); shared = null; history.replaceState(null, '', '#today'); route(); pull(); });
}

const taskView = {
  lesson: t => t.deep && lesson(t.id).deep ? [`Go deeper: ${lesson(t.id).title}`, `#guide-${t.id}-deep`, 'Read'] : [`Read: ${lesson(t.id).title}`, `#guide-${t.id}`, 'Read'],
  cards: t => [`${deck(t.deck).name} cards`, `#cards-${t.deck}`, 'Flip'],
  test: t => [`Practice test ${t.n}`, '#tests', 'Open'],
  do: t => [t.text],
};
function countBox() {
  const c = L.countdown(data.settings, today);
  if (!c) return '';
  return `<div class="count" id="countdown">${c.days ? `<strong>${c.days}</strong><b>${c.days === 1 ? 'day' : 'days'} to go</b>` : `<h2>${c.end ? 'On now!' : 'It’s today!'}</h2>`}<p>${esc(c.title)}<br>${L.eventDates(c)}</p></div>`;
}
function progress() {
  const s = data.sample, now = s ? s.asOf : today, first = L.planRange(data.plan)[0];
  const word = { full: 'all done', some: 'partly done', none: 'missed', open: 'in progress' }, mark = { full: '✓', some: '½', none: '–', open: '…' };
  const one = name => {
    const k = (s ?? (shared ? { kids: shared } : state)).kids[name] ?? L.blankKid(), x = L.summary(data, k, now), week = x.days.slice(-7);
    return `<section class="report" aria-label="${esc(name)}"><h2>${esc(name)}</h2>
<p class="big">${x.today ? `<strong>${x.today.done} of ${x.today.total}</strong> tasks done today` : `Study plan starts ${L.nice(first)}`}</p>
${week.length ? `<div><h3>Last ${plural(week.length, 'day')}</h3><ol class="week">${week.map(d => `<li class="${d.state}" aria-label="${L.nice(d.day)}: ${word[d.state]}"><b>${mark[d.state]}</b>${L.nice(d.day, { weekday: 'short' })}</li>`).join('')}</ol><p class="small">${x.full} of ${plural(x.days.length, 'day')} fully done since the start</p></div>` : ''}
<div><h3>Cards known: ${x.known} of ${x.cards}</h3><ul class="decks-known">${x.decks.map(d => `<li class="${d.id}"><span>${d.name}</span><span class="meter"><i style="width:${100 * d.known / d.total}%"></i></span><span>${d.known}/${d.total}</span></li>`).join('')}</ul>${x.weak ? `<p class="small">Fewest known: <b>${x.weak}</b></p>` : ''}</div>
<div><h3>Practice tests</h3><ul class="scores">${x.scores.map(t => `<li>Test ${t.n}<b>${t.got === null ? 'Not yet' : `${t.got}/${t.of}`}</b></li>`).join('')}</ul></div></section>`;
  };
  app.innerHTML = `<section class="field t"><div class="wrap"><h1>How they’re doing</h1><p>${L.nice(now)}</p>${s ? '<p id="sample"><b>Sample numbers</b>, to show how this page will look. Real progress appears once the Google Sheet is connected.</p>' : sync.on && shared === null ? '<p>Getting the latest…</p>' : shared === false ? '<p>Couldn’t reach the Google Sheet. Check your connection and refresh.</p>' : ''}</div></section><div class="wrap two-up">${data.settings.kids.map(one).join('')}</div><div class="wrap">${countBox()}</div>`;
}

function dayPage(day) {
  const p = L.dayPlan(data.plan, data.settings, day);
  if (!p) return go('calendar');
  const [a, b] = L.planRange(data.plan), n = L.daysBetween(today, day);
  const when = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 0 ? `In ${n} days` : `${plural(-n, 'day')} ago`;
  const keys = p.tasks.map((_, k) => `${day}:${k}`), left = keys.filter(k => !L.isOn(kid().done, k)).length;
  app.innerHTML = `<section class="field ${p.s}"><div class="wrap hero"><div><p><b>${when}</b>, ${L.nice(day)}</p><h1>${esc(p.title)}</h1><p id="left">${isParent() ? 'The kids’ list for this day' : left ? `${plural(left, 'thing')} left to do` : 'All done. Nice work!'}</p>${isParent() ? '' : `<p id="saved" class="small" aria-live="polite">${words[saved] ?? ''}</p>`}</div>${body(p.s)}</div></section>
<div class="wrap two"><section style="display:grid;gap:14px"><h2>${n === 0 ? 'Today’s list' : 'The list'}</h2><ul class="tasks">${p.tasks.map((t, k) => { const [text, href, verb] = taskView[t.kind](t), on = L.isOn(kid().done, keys[k]); return `<li class="${on ? 'done' : ''}">${isParent() ? `<label>${esc(text)}</label>` : `<input type="checkbox" id="k${k}" data-k="${keys[k]}"${on ? ' checked' : ''}><label for="k${k}">${esc(text)}</label>`}${href ? `<a class="btn go" href="${href}">${verb}</a>` : ''}</li>`; }).join('')}</ul>
<div class="row">${day > a ? `<a class="btn" href="#day-${L.addDays(day, -1)}">Previous day</a>` : ''}${day < b ? `<a class="btn" href="#day-${L.addDays(day, 1)}">Next day</a>` : ''}</div></section>
<aside>${countBox()}</aside></div>`;
  app.querySelectorAll('[data-k]').forEach(x => x.onchange = () => {
    kid().done = L.toggle(kid().done, x.dataset.k, x.checked); save();
    const y = scrollY, id = x.id; dayPage(day); scrollTo(0, y); $(id).focus();
  });
}

const status = e => { const n = L.daysBetween(today, e.date); return n > 0 ? `${plural(n, 'day')} to go` : today <= (e.end ?? e.date) ? 'On now' : 'Finished'; };
let month;
function calendar() {
  month ??= L.parse(today >= '2026-12-01' ? today : L.planRange(data.plan)[0]);
  const y = month.getFullYear(), m = month.getMonth(), d = kid().done;
  const cell = day => {
    if (!day) return '<td></td>';
    const p = L.dayPlan(data.plan, data.settings, day), n = L.parse(day).getDate(), now = day === today ? ' now' : '';
    if (!p) return `<td><span class="${now}"${now ? ' aria-current="date"' : ''}>${n}</span></td>`;
    const all = p.tasks.every((_, k) => L.isOn(d, `${day}:${k}`));
    return `<td><a class="${p.event ? 'key' : p.s}${now}" href="#day-${day}"${now ? ' aria-current="date"' : ''} aria-label="${L.nice(day)}: ${esc(p.title)}${all ? ', done' : ''}">${n}${all ? ' ✓' : ''}${p.event ? '<em class="short">Event</em>' : ''}<em class="task">${esc(p.title)}</em></a></td>`;
  };
  app.innerHTML = `<div class="wrap"><div class="row" style="justify-content:space-between"><h1 id="month">${month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h1><div class="row"><button id="prev" aria-label="Previous month">Back</button><button id="next" aria-label="Next month">Next</button></div></div>
<table class="cal"><thead><tr>${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${L.monthGrid(y, m).map(w => `<tr>${w.map(cell).join('')}</tr>`).join('')}</tbody></table>
<div class="row legend">${Object.entries(SYS).map(([k, v]) => `<span class="${k}"><i></i>${v}</span>`).join('')}</div>
<h2>Key dates</h2><ul class="dates">${data.settings.dates.map(e => `<li class="${e.date ? 'key' : ''}"><h3>${esc(e.title)}</h3><p>${esc(L.eventDates(e))}${e.kind ? ` · ${esc(e.kind)}` : ''}</p>${e.date ? `<p><b>${status(e)}</b></p>` : ''}<p>${esc(e.note)}</p></li>`).join('')}</ul></div>`;
  $('prev').onclick = () => { month = new Date(y, m - 1, 1); calendar(); $('prev').focus(); };
  $('next').onclick = () => { month = new Date(y, m + 1, 1); calendar(); $('next').focus(); };
}

function guide() {
  app.innerHTML = `<div class="wrap"><h1>Study guide</h1><p>Start with the short version of each lesson, then open <b>Go deeper</b> for contest-level detail. Lessons marked Bonus look to be state-level, so save them for last.</p><p>Want a full textbook? <a href="https://openstax.org/details/books/anatomy-and-physiology-2e">OpenStax Anatomy and Physiology</a> is free.</p></div>` + Object.entries(SYS).map(([k, v]) => `<section class="field ${k}"><div class="wrap"><h2>${v}</h2><ul class="lessons">${data.lessons.filter(l => l.s === k).map(l => `<li><a href="#guide-${l.id}">${esc(l.title)}<small>${l.bonus ? 'Bonus · ' : ''}${l.mins} minutes${l.deep ? ` + ${l.deepMins} deeper` : ''}</small></a></li>`).join('')}</ul></div></section>`).join('');
}
const block = {
  p: t => `<p>${rich(t)}</p>`, h: t => `<h2>${esc(t)}</h2>`, key: t => `<p class="key-fact">${rich(t)}</p>`,
  fun: t => `<p class="fun">${cell()}<span>${esc(t)}</span></p>`,
  ul: (...x) => `<ul>${x.map(t => `<li>${rich(t)}</li>`).join('')}</ul>`, ol: (...x) => `<ol>${x.map(t => `<li>${rich(t)}</li>`).join('')}</ol>`,
  label: s => `<h2>Name the parts</h2><figure class="label">${labelBody(s)}</figure><details><summary>Show the names</summary><ol>${parts[s].map(x => `<li>${x[2]}</li>`).join('')}</ol></details>`,
  fig: n => `<figure class="scroll">${figures[n]()}</figure>`,
  table: (h, rows) => `<table class="${h.length > 2 ? 'stack' : ''}"><thead><tr>${h.map(t => `<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((t, k) => `<td data-l="${esc(h[k])}">${rich(t)}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
};
const blocks = l => l.map(([k, ...x]) => block[k](...x)).join('');
const checks = l => l.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
function lessonPage(arg) {
  const [id, deep] = arg.split('-');
  const l = lesson(id); if (!l) return go('guide');
  const next = data.lessons[data.lessons.indexOf(l) + 1];
  app.innerHTML = `<section class="field ${l.s}"><div class="wrap"><p><a href="#guide">Study guide</a> · ${SYS[l.s]} · ${l.mins} minutes${l.bonus ? ' · Bonus, state-level' : ''}</p><h1>${esc(l.title)}</h1></div></section><div class="wrap ${l.s}"><article>${l.note ? `<p class="small">${esc(l.note)}</p>` : ''}${blocks(l.blocks)}<h2>Quick check</h2><p>Say your answer first, then tap to see it.</p>${checks(l.check)}${l.deep ? `<details id="deep" class="deep"${deep ? ' open' : ''}><summary>Go deeper<small>${l.deepMins} minutes of contest-level detail</small></summary><div>${blocks(l.deep)}<h2>Harder questions</h2>${checks(l.deepCheck)}</div></details>` : ''}<div class="row"><a class="btn fill" href="#today">${isParent() ? 'Back to progress' : 'Back to today'}</a>${next ? `<a class="btn" href="#guide-${next.id}">Next: ${esc(next.title)}</a>` : ''}</div></article></div>`;
  if (deep && $('deep')) requestAnimationFrame(() => $('deep').scrollIntoView());
}

const buildCards = () => { cards.list = L.cardsIn(data.cards, cards.deck).filter(c => !cards.hide || !L.isOn(kid().known, c.id)); cards.pos = 0; cards.open = false; };
function cardPage() {
  const all = L.cardsIn(data.cards, cards.deck), k = all.filter(c => L.isOn(kid().known, c.id)).length, c = cards.list[cards.pos];
  const col = c ? c.s : cards.deck === 'all' ? 't' : cards.deck;
  app.innerHTML = `<section class="field ${col}"><div class="wrap cards"><h1>Flash cards</h1><div class="row decks" role="group" aria-label="Choose a deck">${[['all', 'All'], ...data.cards.map(d => [d.id, d.name])].map(([i, t]) => `<button data-deck="${i}" aria-pressed="${i === cards.deck}">${t}</button>`).join('')}</div>
<div><p id="known">${k} of ${all.length} known</p><div class="meter"><i style="width:${100 * k / all.length}%"></i></div></div>
<button id="card"${c ? '' : ' disabled'}><small>${c ? `${c.deck} · ${esc(c.topic)} · ${cards.pos + 1} of ${cards.list.length}` : 'End of deck'}</small><span class="${cards.open ? 'a' : ''}" aria-live="polite">${c ? esc(cards.open ? c.a : c.q) : k === all.length ? 'You know every card here!' : `${plural(all.length - k, 'card')} still to learn. Shuffle to go again.`}</span><small>${c ? cards.open ? 'Tap to see the question' : 'Say your answer, then tap' : ''}</small></button>
<div class="half"><button id="learn"${c ? '' : ' disabled'}>Still learning</button><button id="know" class="fill"${c ? '' : ' disabled'}>I know it</button></div>
<div class="row"><button id="back"${cards.pos ? '' : ' disabled'}>Back</button><button id="shuffle">Shuffle</button><button id="hide" aria-pressed="${cards.hide}">Hide known</button></div></div></section>`;
  const chips = app.querySelector('.decks'), chip = chips.querySelector('[aria-pressed=true]');
  chips.scrollLeft = chip.offsetLeft - 60;
  const mark = v => { kid().known = L.toggle(kid().known, c.id, v); save(); cards.pos++; cards.open = false; cardPage(); $(v ? 'know' : 'learn').focus(); };
  app.querySelectorAll('[data-deck]').forEach(b => b.onclick = () => go(b.dataset.deck === 'all' ? 'cards' : `cards-${b.dataset.deck}`));
  $('card').onclick = () => { cards.open = !cards.open; cardPage(); $('card').classList.add('turn'); $('card').focus(); };
  $('know').onclick = () => mark(true); $('learn').onclick = () => mark(false);
  $('back').onclick = () => { cards.pos--; cards.open = false; cardPage(); };
  $('shuffle').onclick = () => { buildCards(); const a = cards.list; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } cardPage(); };
  $('hide').onclick = () => { cards.hide = !cards.hide; buildCards(); cardPage(); };
}

function tests() {
  app.innerHTML = `<section class="field t"><div class="wrap"><h1>Practice tests</h1><p>Online tests with saved scores are coming next. Until then, use the printed copies.</p><ul class="lessons">${data.settings.tests.map(t => `<li><a href="#tests" aria-disabled="true" style="cursor:default">Practice test ${t.n}<small>${t.points} points · ${t.minutes} minutes</small><small>${esc(t.about)}</small></a></li>`).join('')}</ul></div></section>`;
}

const go = h => { location.hash = h; };
function route() {
  const [page, ...rest] = location.hash.slice(1).split('-'), arg = rest.join('-');
  bar(page === 'day' || !page ? 'today' : page);
  if (!state.who) pick();
  else if (page === 'calendar') calendar();
  else if (page === 'guide') arg ? lessonPage(arg) : guide();
  else if (page === 'cards') { cards.deck = deck(arg) ? arg : 'all'; buildCards(); cardPage(); }
  else if (page === 'tests') tests();
  else if (isParent() && page !== 'day') progress();
  else dayPage(page === 'day' && /^\d{4}-\d\d-\d\d$/.test(arg) ? arg : L.openingDay(data.plan, today));
  scrollTo(0, 0);
}

try {
  today = L.iso(new Date());
  const [settings, plan, lessons, c] = await Promise.all(['settings', 'plan', 'lessons', 'cards'].map(load));
  data = { settings, plan, lessons, cards: c, sample: settings.sample ? await load('sample') : null };
  let old = null; try { old = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  state = L.readState(old);
  sync = makeSync(settings.sample ? null : settings.api, { onState: showSaved });
  if (![...settings.kids, PARENT].includes(state.who)) state.who = null;
  addEventListener('hashchange', route);
  // A tab left open overnight moves on to the new day.
  document.addEventListener('visibilitychange', () => { const d = L.iso(new Date()); if (document.hidden) { if (sync.waiting && !isParent()) sync.now(state.who, kid()); return; } if (d !== today) { today = d; route(); } pull(); });
  addEventListener('online', pull);
  route();
  pull();
} catch (e) {
  console.error(e);
  app.innerHTML = '<p class="wrap">The study plan did not load. Check your connection and refresh the page.</p>';
}
