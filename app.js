(() => {
'use strict';
const CFG = Object.assign({ examQuestions: 50, examMinutes: 45, passPercent: 75, passPerTopic: true }, window.APP_CONFIG || {});
const KEY = 'pca-aerocivil-v1';
const EXAM_KEY = 'pca-aerocivil-exam';
const L = ['A', 'B', 'C'];
const $main = document.getElementById('main');
const $timer = document.getElementById('timer');
const $live = document.getElementById('live');

let DATA = null, Q = {}, TOPICS = [];
let session = null;      // práctica o repaso
let exam = null;         // simulacro
let lastResult = null;
let tick = null;

/* ---------- almacenamiento local ---------- */
function load(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
let store = load(KEY, { stats: {}, failed: [] });
if (!store.stats) store.stats = {};
if (!Array.isArray(store.failed)) store.failed = [];

function record(id, ok) {
  const s = store.stats[id] || { c: 0, w: 0 };
  ok ? s.c++ : s.w++;
  s.last = ok ? 1 : 0;
  store.stats[id] = s;
  const i = store.failed.indexOf(id);
  if (!ok && i < 0) store.failed.push(id);
  if (ok && i >= 0) store.failed.splice(i, 1);
  save(KEY, store);
}

/* ---------- utilidades ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const announce = t => { $live.textContent = ''; setTimeout(() => { $live.textContent = t; }, 30); };
const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
const topicName = t => TOPICS[t - 1] || '';
function focusMain() { $main.focus({ preventScroll: true }); window.scrollTo(0, 0); }
const ICON = {
  check: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  x: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  book: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  clock: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  redo: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chev: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};

/* ---------- inicio ---------- */
function topicStats() {
  return TOPICS.map((name, i) => {
    const ids = DATA.questions.filter(q => q.topic === i + 1).map(q => q.id);
    const mastered = ids.filter(id => store.stats[id] && store.stats[id].last === 1).length;
    return { t: i + 1, name, total: ids.length, mastered };
  });
}
function renderHome() {
  stopTimer();
  const all = DATA.questions.length;
  const seen = Object.keys(store.stats).length;
  let c = 0, w = 0; Object.values(store.stats).forEach(s => { c += s.c; w += s.w; });
  const nf = store.failed.length;
  const ts = topicStats();
  const resume = exam && !exam.done;
  $main.innerHTML = `
    <h1>Prepara tu examen de Piloto Comercial</h1>
    <p class="lead">${all} preguntas del banco PCA en ${TOPICS.length} temas, con la explicación de cada respuesta.</p>
    <section aria-label="Tu progreso" class="stats">
      <div class="stat"><b>${seen}</b><span>de ${all} respondidas</span></div>
      <div class="stat"><b>${pct(c, c + w)}%</b><span>de aciertos</span></div>
      <div class="stat"><b>${nf}</b><span>por repasar</span></div>
    </section>
    <h2>Elige cómo estudiar</h2>
    <div class="modes">
      <a class="mode" href="#/practica"><span class="ic">${ICON.book}</span><span><h3>Práctica por tema</h3><p>Respondes y ves la explicación al instante.</p></span><span class="go">${ICON.chev}</span></a>
      <a class="mode" href="#/simulacro"><span class="ic">${ICON.clock}</span><span><h3>${resume ? 'Continuar simulacro' : 'Simulacro de examen'}</h3><p>${CFG.examQuestions} preguntas, ${CFG.examMinutes} minutos. Ves los resultados al final.</p></span><span class="go">${ICON.chev}</span></a>
      ${nf ? `<a class="mode" href="#/repaso"><span class="ic">${ICON.redo}</span><span><h3>Repaso de falladas</h3><p>${nf} ${nf === 1 ? 'pregunta' : 'preguntas'} por repasar. Salen de la lista cuando las aciertas.</p></span><span class="go">${ICON.chev}</span></a>`
        : `<div class="mode" aria-disabled="true"><span class="ic">${ICON.redo}</span><span><h3>Repaso de falladas</h3><p>Aún no tienes preguntas falladas.</p></span></div>`}
    </div>
    <h2>Avance por tema</h2>
    <ul class="topics">${ts.map(t => `
      <li><div class="topic-row"><span>${esc(t.name)}</span><span>${t.mastered} de ${t.total} dominadas</span></div>
      <div class="bar" role="progressbar" aria-label="${esc(t.name)}" aria-valuemin="0" aria-valuemax="${t.total}" aria-valuenow="${t.mastered}" aria-valuetext="${t.mastered} de ${t.total} dominadas"><i style="width:${pct(t.mastered, t.total)}%"></i></div></li>`).join('')}
    </ul>
    <p class="small muted">Una pregunta cuenta como dominada cuando tu último intento fue correcto.</p>
    ${seen ? '<p><button class="btn-ghost btn" id="reset" type="button">Borrar mi progreso</button></p><div id="resetBox"></div>' : ''}`;
  const r = document.getElementById('reset');
  if (r) r.onclick = () => {
    document.getElementById('resetBox').innerHTML = `<div class="confirm" role="alertdialog" aria-labelledby="rc"><p id="rc">Se borrarán tus respuestas, aciertos y la lista de falladas de este dispositivo. No se puede deshacer.</p><div class="btn-row"><button class="btn btn-primary" id="rYes" type="button">Sí, borrar</button><button class="btn btn-outline" id="rNo" type="button">Cancelar</button></div></div>`;
    document.getElementById('rYes').onclick = () => { store = { stats: {}, failed: [] }; save(KEY, store); renderHome(); announce('Progreso borrado'); };
    document.getElementById('rNo').onclick = () => { document.getElementById('resetBox').innerHTML = ''; r.focus(); };
    document.getElementById('rNo').focus();
  };
}

/* ---------- práctica: configuración ---------- */
function renderPracticeSetup() {
  stopTimer();
  const ts = topicStats();
  $main.innerHTML = `
    <p><a href="#/" class="small">‹ Inicio</a></p>
    <h1>Práctica por tema</h1>
    <p class="lead">Elige uno o varios temas. Las preguntas salen en orden aleatorio.</p>
    <form id="setup">
      <fieldset class="checks"><legend class="sr-only">Temas</legend>
        <label class="check"><input type="checkbox" id="all"> <b>Todos los temas</b><span class="cnt">${DATA.questions.length}</span></label>
        ${ts.map(t => `<label class="check"><input type="checkbox" name="t" value="${t.t}"> ${esc(t.name)}<span class="cnt">${t.total}</span></label>`).join('')}
      </fieldset>
      <label class="field"><input type="checkbox" id="pending" style="width:20px;height:20px;accent-color:var(--primary)"> Solo preguntas que aún no domino</label>
      <p id="err" class="small" style="color:var(--error)" role="alert"></p>
      <button class="btn btn-primary" type="submit">Empezar práctica</button>
    </form>`;
  const all = document.getElementById('all');
  const boxes = [...document.querySelectorAll('input[name=t]')];
  all.onchange = () => boxes.forEach(b => { b.checked = all.checked; });
  boxes.forEach(b => b.onchange = () => { all.checked = boxes.every(x => x.checked); });
  document.getElementById('setup').onsubmit = e => {
    e.preventDefault();
    const sel = boxes.filter(b => b.checked).map(b => +b.value);
    const err = document.getElementById('err');
    if (!sel.length) { err.textContent = 'Selecciona al menos un tema.'; return; }
    let ids = DATA.questions.filter(q => sel.includes(q.topic)).map(q => q.id);
    if (document.getElementById('pending').checked) ids = ids.filter(id => !(store.stats[id] && store.stats[id].last === 1));
    if (!ids.length) { err.textContent = 'Ya dominas todas las preguntas de esos temas. Desmarca la última opción para practicarlas de nuevo.'; return; }
    session = { mode: 'practice', ids: shuffle(ids), i: 0, sel: null, checked: false, ok: 0, done: 0 };
    renderQuestion();
  };
}

function startReview() {
  stopTimer();
  if (!store.failed.length) { location.hash = '#/'; return; }
  session = { mode: 'review', ids: shuffle(store.failed), i: 0, sel: null, checked: false, ok: 0, done: 0 };
  renderQuestion();
}

/* ---------- pregunta (práctica / repaso) ---------- */
function optionsHTML(q, state) {
  // state: {sel, checked} o {sel, reveal:true}
  return `<div class="options" role="radiogroup" aria-label="Opciones de respuesta">${L.map((k, n) => {
    const isSel = state.sel === k;
    let cls = '', tag = '';
    if (state.checked) {
      if (k === q.answer) { cls = 'is-correct'; tag = `${ICON.check} Correcta`; }
      else if (isSel) { cls = 'is-wrong'; tag = `${ICON.x} Tu respuesta`; }
    }
    const tabi = state.checked ? -1 : ((state.sel ? isSel : n === 0) ? 0 : -1);
    return `<button type="button" class="opt ${cls}" role="radio" aria-checked="${isSel}" data-k="${k}" tabindex="${tabi}" ${state.checked ? 'aria-disabled="true"' : ''}>
      <span class="letter" aria-hidden="true">${k}</span>
      <span class="txt"><span class="sr-only">Opción ${k}: </span>${esc(q.options[k])}${tag ? `<span class="tag-m">${tag.replace(/<svg.*?<\/svg>\s*/, k === q.answer ? '✓ ' : '✗ ')}</span>` : ''}</span>
      ${tag ? `<span class="tag">${tag}</span>` : ''}
    </button>`;
  }).join('')}</div>`;
}
function explainHTML(q) {
  return `<section class="explain" aria-labelledby="exh"><h3 id="exh">Explicación</h3>${q.explanation.map(p => `<p>${esc(p)}</p>`).join('')}</section>`;
}
const reviewNote = q => q.review ? `<p class="note">La respuesta de esta pregunta se dedujo de la explicación del banco y está pendiente de verificación.</p>` : '';

function bindOptions(onSelect) {
  const opts = [...$main.querySelectorAll('.opt')];
  opts.forEach((b, idx) => {
    b.onclick = () => { if (b.getAttribute('aria-disabled') === 'true') return; onSelect(b.dataset.k); };
    b.onkeydown = e => {
      if (b.getAttribute('aria-disabled') === 'true') return;
      let j = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (idx + 1) % opts.length;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (idx + opts.length - 1) % opts.length;
      if (j !== null) { e.preventDefault(); onSelect(opts[j].dataset.k, true); }
    };
  });
}
function focusOpt(k) { const b = $main.querySelector(`.opt[data-k="${k}"]`); if (b) b.focus(); }

function renderQuestion(keepFocus) {
  const s = session; const q = Q[s.ids[s.i]]; const n = s.ids.length;
  const title = s.mode === 'review' ? 'Repaso de falladas' : 'Práctica';
  let fb = '';
  if (s.checked) {
    const ok = s.sel === q.answer;
    fb = ok
      ? `<div class="feedback ok" id="fb" tabindex="-1">${ICON.check}<div>Correcta<span>${s.mode === 'review' ? 'La pregunta sale de tu lista de repaso.' : 'Bien hecho.'}</span></div></div>`
      : `<div class="feedback ko" id="fb" tabindex="-1">${ICON.x}<div>Incorrecta<span>La respuesta correcta es la ${q.answer}.</span></div></div>`;
  }
  $main.innerHTML = `
    <div class="qhead"><span class="eyebrow">${esc(topicName(q.topic))}</span><span class="count">${title} · ${s.i + 1} de ${n}</span></div>
    <div class="bar progress" role="progressbar" aria-label="Avance de la sesión" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${s.i + (s.checked ? 1 : 0)}"><i style="width:${pct(s.i + (s.checked ? 1 : 0), n)}%"></i></div>
    <h1 class="qtext" id="qt"><span class="sr-only">Pregunta ${s.i + 1} de ${n}. </span>${esc(q.question)}</h1>
    ${optionsHTML(q, { sel: s.sel, checked: s.checked })}
    ${fb}
    ${s.checked ? reviewNote(q) + explainHTML(q) : ''}
    <div class="actions">
      <button class="btn btn-ghost" id="exit" type="button">Terminar sesión</button>
      ${s.checked
        ? `<button class="btn btn-primary" id="next" type="button">${s.i + 1 < n ? 'Siguiente' : 'Ver resumen'}</button>`
        : `<button class="btn btn-primary" id="check" type="button" ${s.sel ? '' : 'disabled'}>Comprobar</button>`}
    </div>
    <p class="kbd-hint">Teclado: A, B, C o 1, 2, 3 para elegir · Enter para ${s.checked ? 'continuar' : 'comprobar'}</p>`;
  bindOptions((k, fromKey) => { if (s.checked) return; s.sel = k; renderQuestion(true); focusOpt(k); });
  const ck = document.getElementById('check'); if (ck) ck.onclick = checkAnswer;
  const nx = document.getElementById('next'); if (nx) nx.onclick = nextQuestion;
  document.getElementById('exit').onclick = finishSession;
  if (!keepFocus) { if (s.checked) document.getElementById('fb').focus(); else focusMain(); }
}
function checkAnswer() {
  const s = session; if (!s || s.checked || !s.sel) return;
  const q = Q[s.ids[s.i]]; const ok = s.sel === q.answer;
  s.checked = true; s.done++; if (ok) s.ok++;
  record(q.id, ok);
  renderQuestion();
  announce(ok ? 'Correcta' : `Incorrecta. La respuesta correcta es la ${q.answer}`);
}
function nextQuestion() {
  const s = session;
  if (s.i + 1 >= s.ids.length) return finishSession();
  s.i++; s.sel = null; s.checked = false; renderQuestion();
}
function finishSession() {
  const s = session; session = null;
  if (!s || !s.done) { location.hash = '#/'; renderRoute(); return; }
  $main.innerHTML = `
    <h1>Resumen de la sesión</h1>
    <div class="result"><div class="score">${s.ok} / ${s.done}</div><p class="muted" style="margin:4px 0 0">${pct(s.ok, s.done)}% de aciertos en ${s.done} ${s.done === 1 ? 'pregunta respondida' : 'preguntas respondidas'}.</p></div>
    <p>${store.failed.length ? `Tienes ${store.failed.length} ${store.failed.length === 1 ? 'pregunta' : 'preguntas'} en tu lista de repaso.` : 'No tienes preguntas pendientes de repaso.'}</p>
    <div class="btn-row">
      ${store.failed.length ? '<a class="btn btn-primary" href="#/repaso">Repasar falladas</a>' : ''}
      <a class="btn btn-outline" href="#/practica">Nueva práctica</a>
      <a class="btn btn-ghost" href="#/">Inicio</a>
    </div>`;
  focusMain();
}

/* ---------- simulacro ---------- */
function pickExam() {
  const N = Math.min(CFG.examQuestions, DATA.questions.length);
  const by = TOPICS.map((_, i) => DATA.questions.filter(q => q.topic === i + 1).map(q => q.id));
  const total = DATA.questions.length;
  let quotas = by.map(a => Math.floor(N * a.length / total));
  let rest = N - quotas.reduce((a, b) => a + b, 0);
  const rema = by.map((a, i) => [N * a.length / total - quotas[i], i]).sort((x, y) => y[0] - x[0]);
  for (let k = 0; k < rest; k++) quotas[rema[k % rema.length][1]]++;
  let ids = [];
  by.forEach((a, i) => { ids = ids.concat(shuffle(a).slice(0, quotas[i])); });
  return shuffle(ids);
}
function renderExamIntro() {
  if (exam && !exam.done) return renderExamQuestion();
  stopTimer();
  $main.innerHTML = `
    <p><a href="#/" class="small">‹ Inicio</a></p>
    <h1>Simulacro de examen</h1>
    <p class="lead">Preguntas al azar de todos los temas, en proporción al tamaño de cada uno.</p>
    <ul>
      <li><b>${CFG.examQuestions}</b> preguntas</li>
      <li><b>${CFG.examMinutes}</b> minutos. Al terminar el tiempo el simulacro se entrega solo.</li>
      <li>Para aprobar necesitas <b>${CFG.passPercent}%</b> o más${CFG.passPerTopic ? ' en la calificación general <b>y en cada tema</b> por separado' : ''}.</li>
      <li>No verás si aciertas hasta entregar. Puedes moverte entre preguntas y marcarlas para revisar.</li>
    </ul>
    <p><button class="btn btn-primary" id="go" type="button">Empezar simulacro</button></p>`;
  document.getElementById('go').onclick = () => {
    exam = { ids: pickExam(), ans: {}, flags: [], i: 0, deadline: Date.now() + CFG.examMinutes * 60000, done: false };
    save(EXAM_KEY, exam);
    renderExamQuestion();
  };
}
function startTimer() {
  stopTimer();
  $timer.hidden = false;
  const upd = () => {
    if (!exam || exam.done) return stopTimer();
    const ms = exam.deadline - Date.now();
    if (ms <= 0) { stopTimer(); submitExam(true); return; }
    const m = Math.floor(ms / 60000), sec = Math.floor(ms % 60000 / 1000);
    $timer.textContent = `${m}:${String(sec).padStart(2, '0')}`;
    $timer.setAttribute('aria-label', `Tiempo restante ${m} minutos ${sec} segundos`);
    const low = ms < 5 * 60000;
    $timer.classList.toggle('low', low);
    if (low && !exam.warned) { exam.warned = true; announce('Quedan 5 minutos'); }
  };
  upd(); tick = setInterval(upd, 1000);
}
function stopTimer() { if (tick) clearInterval(tick); tick = null; $timer.hidden = true; }

function renderExamQuestion(keepFocus) {
  const e = exam; const q = Q[e.ids[e.i]]; const n = e.ids.length;
  const answered = Object.keys(e.ans).length;
  const flagged = e.flags.includes(q.id);
  if (!tick) startTimer();
  $main.innerHTML = `
    <div class="qhead"><span class="eyebrow">${esc(topicName(q.topic))}</span><span class="count">Simulacro · ${e.i + 1} de ${n}</span></div>
    <div class="bar progress" role="progressbar" aria-label="Preguntas respondidas" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${answered}" aria-valuetext="${answered} de ${n} respondidas"><i style="width:${pct(answered, n)}%"></i></div>
    <h1 class="qtext"><span class="sr-only">Pregunta ${e.i + 1} de ${n}. </span>${esc(q.question)}</h1>
    ${optionsHTML(q, { sel: e.ans[q.id] || null, checked: false })}
    <div class="actions">
      <div class="btn-row">
        <button class="btn btn-outline" id="prev" type="button" ${e.i ? '' : 'disabled'}>Anterior</button>
        <button class="btn btn-ghost" id="flag" type="button" aria-pressed="${flagged}">${flagged ? 'Quitar marca' : 'Marcar para revisar'}</button>
      </div>
      ${e.i + 1 < n ? '<button class="btn btn-primary" id="next" type="button">Siguiente</button>' : '<button class="btn btn-primary" id="end" type="button">Entregar</button>'}
    </div>
    <details class="nav" ${e.navOpen ? 'open' : ''} id="nav"><summary>Ver todas las preguntas (${answered} de ${n} respondidas)</summary>
      <div class="legend"><span><i class="a"></i>Respondida</span><span><i class="f"></i>Marcada</span></div>
      <div class="navgrid">${e.ids.map((id, k) => `<button type="button" data-k="${k}" class="${e.ans[id] ? 'ans' : ''} ${e.flags.includes(id) ? 'flag' : ''} ${k === e.i ? 'cur' : ''}" aria-label="Pregunta ${k + 1}${e.ans[id] ? ', respondida' : ', sin responder'}${e.flags.includes(id) ? ', marcada' : ''}" ${k === e.i ? 'aria-current="true"' : ''}>${k + 1}</button>`).join('')}</div>
      <button class="btn btn-outline" id="end2" type="button">Entregar simulacro</button>
    </details>
    <div id="confirmBox"></div>
    <p class="kbd-hint">Teclado: A, B, C o 1, 2, 3 para elegir · Enter para pasar a la siguiente</p>`;
  bindOptions(k => { e.ans[q.id] = k; save(EXAM_KEY, e); renderExamQuestion(true); focusOpt(k); });
  document.getElementById('prev').onclick = () => { e.i--; save(EXAM_KEY, e); renderExamQuestion(); };
  const nx = document.getElementById('next'); if (nx) nx.onclick = () => { e.i++; save(EXAM_KEY, e); renderExamQuestion(); };
  document.getElementById('flag').onclick = () => {
    const j = e.flags.indexOf(q.id); j < 0 ? e.flags.push(q.id) : e.flags.splice(j, 1);
    save(EXAM_KEY, e); renderExamQuestion(true); document.getElementById('flag').focus();
  };
  document.getElementById('nav').ontoggle = ev => { e.navOpen = ev.target.open; };
  $main.querySelectorAll('.navgrid button').forEach(b => b.onclick = () => { e.i = +b.dataset.k; save(EXAM_KEY, e); renderExamQuestion(); });
  const askEnd = () => {
    const left = n - Object.keys(e.ans).length;
    document.getElementById('confirmBox').innerHTML = `<div class="confirm" role="alertdialog" aria-labelledby="cm"><p id="cm">${left ? `Tienes ${left} ${left === 1 ? 'pregunta' : 'preguntas'} sin responder. ` : ''}¿Entregar el simulacro? Ya no podrás cambiar tus respuestas.</p><div class="btn-row"><button class="btn btn-primary" id="yes" type="button">Entregar</button><button class="btn btn-outline" id="no" type="button">Seguir respondiendo</button></div></div>`;
    document.getElementById('yes').onclick = () => submitExam(false);
    document.getElementById('no').onclick = () => { document.getElementById('confirmBox').innerHTML = ''; focusMain(); };
    document.getElementById('no').focus();
  };
  const en = document.getElementById('end'); if (en) en.onclick = askEnd;
  document.getElementById('end2').onclick = askEnd;
  if (!keepFocus) focusMain();
}
function submitExam(timeout) {
  const e = exam; if (!e || e.done) return;
  e.done = true; stopTimer();
  let ok = 0; const per = {};
  e.ids.forEach(id => {
    const q = Q[id]; const a = e.ans[id]; const good = a === q.answer;
    if (good) ok++;
    if (a) record(id, good); else { if (!store.failed.includes(id)) { store.failed.push(id); save(KEY, store); } }
    per[q.topic] = per[q.topic] || { ok: 0, n: 0 }; per[q.topic].n++; if (good) per[q.topic].ok++;
  });
  lastResult = { ids: e.ids, ans: e.ans, ok, n: e.ids.length, per, timeout };
  exam = null; del(EXAM_KEY);
  renderExamResult();
}
function renderExamResult() {
  const r = lastResult; if (!r) { location.hash = '#/'; return; }
  const p = pct(r.ok, r.n);
  const topicPass = t => r.per[t].ok * 100 / r.per[t].n >= CFG.passPercent;
  const failedTopics = Object.keys(r.per).filter(t => !topicPass(t));
  const passGeneral = r.ok * 100 / r.n >= CFG.passPercent;
  const pass = passGeneral && (!CFG.passPerTopic || !failedTopics.length);
  $main.innerHTML = `
    <h1>Resultado del simulacro</h1>
    ${r.timeout ? '<p class="note">Se acabó el tiempo y el simulacro se entregó automáticamente.</p>' : ''}
    <div class="result">
      <div class="score">${p}%</div>
      <p class="muted" style="margin:4px 0 8px">${r.ok} de ${r.n} correctas · mínimo para aprobar ${CFG.passPercent}%${CFG.passPerTopic ? ' general y por tema' : ''}</p>
      <span class="verdict ${pass ? 'ok' : 'ko'}">${pass ? ICON.check + ' Aprobado' : ICON.x + ' No aprobado'}</span>
      ${!pass ? `<p class="small" style="margin:12px 0 0">${!passGeneral ? `La calificación general quedó por debajo del ${CFG.passPercent}%. ` : ''}${CFG.passPerTopic && failedTopics.length ? `${failedTopics.length === 1 ? 'Un tema quedó' : failedTopics.length + ' temas quedaron'} por debajo del mínimo: ${failedTopics.map(t => esc(topicName(+t))).join(', ')}.` : ''}</p>` : ''}
    </div>
    <h2>Por tema</h2>
    <table><thead><tr><th scope="col">Tema</th><th scope="col" class="num">Correctas</th><th scope="col" class="num">%</th><th scope="col">Resultado</th></tr></thead><tbody>
      ${Object.keys(r.per).sort((a, b) => a - b).map(t => `<tr><td>${esc(topicName(+t))}</td><td class="num">${r.per[t].ok} / ${r.per[t].n}</td><td class="num">${pct(r.per[t].ok, r.per[t].n)}%</td><td class="${topicPass(t) ? 'res-ok' : 'res-ko'}">${topicPass(t) ? '✓ Aprobado' : '✗ No aprobado'}</td></tr>`).join('')}
    </tbody></table>
    <h2>Revisión</h2>
    <div class="btn-row" style="margin-bottom:16px"><label class="field" style="margin:0"><input type="checkbox" id="onlyWrong" style="width:20px;height:20px;accent-color:var(--primary)"> Mostrar solo las que fallé</label></div>
    <div id="rev">${r.ids.map((id, k) => {
      const q = Q[id]; const a = r.ans[id]; const good = a === q.answer;
      return `<details class="review-item" data-ok="${good}"><summary><span class="mark ${good ? 'ok' : 'ko'}">${good ? '✓ Correcta' : a ? '✗ Incorrecta' : '— Sin responder'}</span><span>${k + 1}. ${esc(q.question)}</span></summary>
        <div class="body">${optionsHTML(q, { sel: a || null, checked: true })}${reviewNote(q)}${explainHTML(q)}</div></details>`;
    }).join('')}</div>
    <div class="btn-row">
      ${store.failed.length ? '<a class="btn btn-primary" href="#/repaso">Repasar falladas</a>' : ''}
      <a class="btn btn-outline" href="#/simulacro">Nuevo simulacro</a>
      <a class="btn btn-ghost" href="#/">Inicio</a>
    </div>`;
  document.getElementById('onlyWrong').onchange = ev => {
    $main.querySelectorAll('.review-item').forEach(d => { d.hidden = ev.target.checked && d.dataset.ok === 'true'; });
  };
  focusMain();
  announce(`Resultado: ${p} por ciento. ${pass ? 'Aprobado' : 'No aprobado'}`);
}

/* ---------- teclado global ---------- */
document.addEventListener('keydown', ev => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
  const tag = (ev.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  const k = ev.key.toUpperCase();
  const map = { A: 'A', B: 'B', C: 'C', 1: 'A', 2: 'B', 3: 'C' };
  const inQuiz = (session && location.hash.match(/practica|repaso/)) || (exam && !exam.done && location.hash.match(/simulacro/));
  if (!inQuiz) return;
  if (map[k]) {
    const b = $main.querySelector(`.opt[data-k="${map[k]}"]`);
    if (b && b.getAttribute('aria-disabled') !== 'true') { ev.preventDefault(); b.click(); }
    return;
  }
  if (ev.key === 'Enter' && !['a', 'summary'].includes(tag) && !(tag === 'button' && !ev.target.classList.contains('opt'))) {
    const btn = document.getElementById('check') || document.getElementById('next');
    if (btn && !btn.disabled) { ev.preventDefault(); btn.click(); }
  }
});

/* ---------- tema claro / oscuro ---------- */
const $themeBtn = document.getElementById('themeBtn');
const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const isDark = () => { const t = document.documentElement.getAttribute('data-theme'); return t ? t === 'dark' : !!(mq && mq.matches); };
const SUN = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MOON = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
function paintThemeBtn() {
  const d = isDark();
  $themeBtn.innerHTML = `${d ? SUN : MOON}<span class="lbl">${d ? 'Modo claro' : 'Modo oscuro'}</span>`;
  $themeBtn.setAttribute('aria-label', d ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
}
$themeBtn.onclick = () => {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem('pca-theme', next); } catch (e) {}
  paintThemeBtn(); announce(next === 'dark' ? 'Modo oscuro activado' : 'Modo claro activado');
};
if (mq && mq.addEventListener) mq.addEventListener('change', paintThemeBtn);
paintThemeBtn();

/* ---------- instalar en el celular ---------- */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; if (location.hash.startsWith('#/instalar')) renderInstall(); });
window.addEventListener('appinstalled', () => { deferredPrompt = null; announce('App instalada'); });
const standalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
const ua = navigator.userAgent || '';
const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/i.test(ua);
const SHARE_IC = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const PLUS_IC = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const DOTS_IC = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>';
function appUrl() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
function renderInstall() {
  stopTimer();
  const url = appUrl();
  const ios = `<section class="platform ${isIOS ? 'mine' : ''}" aria-labelledby="h-ios"><h2 id="h-ios">iPhone o iPad${isIOS ? '<span class="badge-mine">Tu dispositivo</span>' : ''}</h2>
    <ol class="steps">
      <li>Abre este enlace en <b>Safari</b>. En otros navegadores de iPhone la opción puede no aparecer.</li>
      <li>Toca el botón <span class="kbd">${SHARE_IC} Compartir</span>, en la barra de abajo o al lado de la dirección.</li>
      <li>Desliza hacia abajo y toca <span class="kbd">${PLUS_IC} Agregar a inicio</span>.</li>
      <li>Confirma el nombre "Estudio PCA" y toca <b>Agregar</b>.</li>
    </ol>
    <p class="small muted" style="margin:0">En iPhone, la app instalada guarda su progreso aparte del de Safari. Estudia siempre desde el ícono para no dividir tu avance.</p></section>`;
  const android = `<section class="platform ${isAndroid ? 'mine' : ''}" aria-labelledby="h-and"><h2 id="h-and">Android${isAndroid ? '<span class="badge-mine">Tu dispositivo</span>' : ''}</h2>
    <ol class="steps">
      <li>Abre este enlace en <b>Chrome</b>.</li>
      <li>Toca el menú <span class="kbd">${DOTS_IC} Más</span>, arriba a la derecha.</li>
      <li>Toca <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>.</li>
      <li>Confirma con <b>Instalar</b>. El ícono aparece en tu pantalla de inicio.</li>
    </ol></section>`;
  const desktop = `<section class="platform ${!isIOS && !isAndroid ? 'mine' : ''}" aria-labelledby="h-pc"><h2 id="h-pc">Computador${!isIOS && !isAndroid ? '<span class="badge-mine">Tu dispositivo</span>' : ''}</h2>
    <ol class="steps">
      <li>En Chrome o Edge, busca el ícono de instalar al final de la barra de direcciones.</li>
      <li>Haz clic en <b>Instalar</b>. La app queda en tu menú de aplicaciones.</li>
    </ol></section>`;
  const order = isIOS ? [ios, android, desktop] : isAndroid ? [android, ios, desktop] : [desktop, ios, android];
  $main.innerHTML = `
    <p><a href="#/" class="small">‹ Inicio</a></p>
    <h1>Instala la app en tu celular</h1>
    <p class="lead">Queda con su propio ícono en la pantalla de inicio, abre a pantalla completa y funciona sin conexión después de la primera visita.</p>
    ${standalone() ? '<p class="note">Ya estás usando la app instalada.</p>' : ''}
    ${deferredPrompt ? '<p><button class="btn btn-primary" id="doInstall" type="button">Instalar ahora</button></p>' : ''}
    <div class="share-box">
      <div class="qr" id="qr" aria-hidden="true" hidden></div>
      <div><p class="small muted" style="margin:0 0 4px">${isIOS || isAndroid ? 'Enlace de la app' : 'Escanea el código con la cámara del celular o abre este enlace:'}</p>
        <p class="url" style="margin:0 0 12px" id="appUrl">${esc(url)}</p>
        <button class="btn btn-outline" id="copyUrl" type="button">Copiar enlace</button></div>
    </div>
    ${order.join('')}`;
  const di = document.getElementById('doInstall');
  if (di) di.onclick = async () => { deferredPrompt.prompt(); const r = await deferredPrompt.userChoice.catch(() => null); deferredPrompt = null; renderInstall(); if (r && r.outcome === 'accepted') announce('Instalando la app'); };
  document.getElementById('copyUrl').onclick = async ev => {
    const b = ev.currentTarget;
    try { await navigator.clipboard.writeText(url); b.textContent = 'Enlace copiado'; announce('Enlace copiado'); }
    catch (e) { const r = document.createRange(); r.selectNodeContents(document.getElementById('appUrl')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Enlace seleccionado, cópialo'; }
  };
  if (!isIOS && !isAndroid) drawQR(url);
}
function drawQR(url) {
  const box = document.getElementById('qr'); if (!box) return;
  const go = () => { try { const q = window.qrcode(0, 'M'); q.addData(url); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); box.hidden = false; } catch (e) {} };
  if (window.qrcode) return go();
  const s = document.createElement('script');
  s.src = 'vendor/qrcode.js';
  s.onload = go; document.head.appendChild(s);
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}

/* ---------- rutas ---------- */
function renderRoute() {
  const h = location.hash || '#/';
  if (!DATA) return;
  if (h.startsWith('#/practica')) { if (session && session.mode === 'practice') renderQuestion(); else renderPracticeSetup(); }
  else if (h.startsWith('#/repaso')) { if (session && session.mode === 'review') renderQuestion(); else startReview(); }
  else if (h.startsWith('#/instalar')) renderInstall();
  else if (h.startsWith('#/simulacro')) { if (lastResult && !exam && h === '#/simulacro/resultado') renderExamResult(); else { lastResult = null; renderExamIntro(); } }
  else { session = null; renderHome(); }
  if (!h.startsWith('#/simulacro')) stopTimer();
}
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/practica')) { if (session && session.mode === 'practice') session = null; } if (!location.hash.startsWith('#/repaso')) { if (session && session.mode === 'review') session = null; } renderRoute(); focusMain(); });

fetch('data/preguntas.json').then(r => r.json()).then(d => {
  DATA = d; TOPICS = Array.isArray(d.topics) ? d.topics : Object.values(d.topics);
  d.questions.forEach(q => { Q[q.id] = q; });
  // limpiar ids que ya no existan
  store.failed = store.failed.filter(id => Q[id]);
  const saved = load(EXAM_KEY, null);
  if (saved && !saved.done && saved.ids && saved.ids.every(id => Q[id])) {
    exam = saved;
    if (exam.deadline <= Date.now()) { submitExam(true); location.hash = '#/simulacro/resultado'; return; }
  }
  renderRoute();
}).catch(() => {
  $main.innerHTML = '<div class="empty"><h2>No se pudieron cargar las preguntas</h2><p>Revisa tu conexión y recarga la página.</p></div>';
});
})();
