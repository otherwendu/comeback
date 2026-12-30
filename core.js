/* Comeback Season: данные и расчёты. Ни одной кнопки здесь нет, экраны лежат в screens.js.
   Правила прогрессии, светофор плеча, этапы, нормы и формат записей те же, что и в прежней версии:
   ключ comeback.v1 в localStorage, фото в IndexedDB comeback-photos. Новые поля только добавляются. */
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let toastT; const toast = t => { const e = $("#to"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2400); };
addEventListener("error", e => { try { toast("Ошибка: " + (e.message || "?")); } catch (x) {} });
const KEY = "comeback.v1";
const DAY = 864e5;
const DELOAD = [9, 15, 21];
const CYC = ["A", "B", "C"];
const WD = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const MON = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const GOALS = {
  cut: { n: "Сушка", f: .8, fat: .8, p: 2.0, rate: -0.6, steps: 10000 },
  recomp: { n: "Рекомпозиция", f: .92, fat: .9, p: 2.0, rate: -0.2, steps: 9000 },
  mass: { n: "Масса", f: 1.1, fat: 1, p: 1.8, rate: 0.25, steps: 7000 }
};
const ACTS = [[1.4, "Сидячая работа"], [1.55, "На ногах"], [1.7, "Тяжёлый труд"]];
const REST = { cut: [120, 60, 40], recomp: [120, 75, 45], mass: [150, 90, 45] };
const COMPOUND = new Set(["squat", "fsquat", "legpress", "hack", "deadlift", "rdl", "rdl_db", "bench", "db_bench", "incl_db", "chest_mach", "ohp", "db_ohp", "bb_row", "tbar", "row_cable", "db_row", "pulldown_n", "pulldown_w", "pullup", "pullup_w", "dips", "lunge", "bulgar", "pushup"]);
const FEELS = [[1, "😌", "легко"], [2, "💪", "норм"], [3, "🥵", "предел"]];

/* ---------- хранение ---------- */
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
function norm() {
  S.sessions = S.sessions || {}; S.stretch = S.stretch || {}; S.bw = S.bw || []; S.gates = S.gates || {}; S.shift = S.shift || 0;
  S.profile = Object.assign({}, P.profile, S.profile || {}); S.waist = S.waist || []; S.food = S.food || {}; S.steps = S.steps || {};
  S.prs = S.prs || []; S.check = S.check || {}; S.absLevel = S.absLevel || 0; S.adj = S.adj || 0; S.water = S.water || {}; S.cust = S.cust || {}; S.tennis = S.tennis || {}; S.dishes = S.dishes || []; S.sides = S.sides || {};
  S.wcfg = S.wcfg || {}; ["off", "edit"].forEach(k => S.wcfg[k] = S.wcfg[k] || {}); ["add", "ord"].forEach(k => S.wcfg[k] = S.wcfg[k] || []);
  S.scfg = S.scfg || {}; S.scfg.edit = S.scfg.edit || {}; S.scfg.add = S.scfg.add || []; S.scfg.core = S.scfg.core || null; S.strOk = S.strOk || {}; S.absCust = Array.isArray(S.absCust) ? S.absCust : null;
}
norm();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Не сохранилось: открой сайт не в приватном режиме"); } };
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* ---------- даты ---------- */
const iso = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
let today = iso(new Date());
const addDays = (s, n) => iso(new Date(parse(s).getTime() + n * DAY + 3600e3));
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / DAY);
const removal = parse(P.removal);
const weekOf = s => Math.floor((parse(s) - removal) / DAY / 7) + 1;
const effWeek = s => weekOf(s) - (S.shift || 0);
const calPhase = s => { const w = effWeek(s); return P.phases.find(p => w <= p.weeks[1]) || P.phases[P.phases.length - 1]; };
/* Новый этап начинается не по календарю, а после допуска: все проверки прошлого этапа отмечены или нажато «Начать этап» (S.okPh).
   Первые два этапа уже идут, с них назад не возвращаем. */
const okPh = () => Math.max(2, S.okPh || 0, ...Object.values(S.sessions).map(x => x.ph || 0));
const gateDone = id => P.phases.find(p => p.id === id).gate.every((_, k) => (S.gates[id] || {})[k]);
const phaseOf = s => { const c = calPhase(s); let id = Math.min(c.id, okPh()); while (id < c.id && gateDone(id)) id++; return P.phases.find(p => p.id === id); };
/* этап, который по календарю уже должен идти, но ждёт допуска */
const heldPh = () => { const id = phaseOf(today).id; return calPhase(today).id > id ? P.phases.find(p => p.id === id + 1) : null; };
/* начать ждавший этап сегодня: программа сдвигается на столько недель, сколько он ждал */
function passPh(nx) { S.okPh = nx.id; S.shift = Math.max(0, (S.shift || 0) + effWeek(today) - nx.weeks[0]); }
const nice = s => { const d = parse(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const weekDate = w => iso(new Date(removal.getTime() + (w - 1) * 7 * DAY));
const monday = s => addDays(s, -((parse(s).getDay() + 6) % 7));
const rel = d => { const k = diffDays(today, d); return k === 0 ? "сегодня" : k === 1 ? "завтра" : k === 2 ? "послезавтра" : k === -1 ? "вчера" : `${WD[parse(d).getDay()]}, ${nice(d)}`; };

/* ---------- мелочи ---------- */
const num = v => { const n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : null; };
const int = n => Math.round(n).toLocaleString("ru-RU");
const roundTo = (x, q) => Math.max(0, Math.round(x / q) * q);
const painCls = p => p == null ? "n" : p <= 2 ? "g" : p <= 4 ? "y" : "r";
const sessDates = () => Object.keys(S.sessions).sort();
const doneSets = e => ((e && e.sets) || []).filter(x => x && x.done);
const hasWork = s => !!s && (s.done || Object.values(s.ex || {}).some(e => doneSets(e).length) || (s.cardio || []).some(c => num(c.km) || num(c.min)));
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };

/* ---------- schedule: через день ---------- */
function lastTrained(before) { const ds = sessDates().filter(d => d < before && hasWork(S.sessions[d])); return ds[ds.length - 1] || null; }
function plannedFor(date) {
  const l = lastTrained(date);
  if (!l) return { w: "A", due: date };
  return { w: CYC[(CYC.indexOf(S.sessions[l].w) + 1) % 3], due: addDays(l, P.gap), last: l };
}

/* ---------- shoulder light ---------- */
function light(d) {
  const c = S.check[d]; if (!c || c.rest == null) return null;
  if (c.night || c.rest >= 5) return "r";
  if (c.rest >= 3 || c.press) return "y";
  return "g";
}

/* ---------- engine ---------- */
function logOf(id, before) {
  const out = [];
  for (const d of sessDates()) {
    if (before && d >= before) continue;
    const e = (S.sessions[d].ex || {})[id]; if (!e) continue;
    const done = doneSets(e); if (!done.length) continue;
    out.push({ d, e, done, ph: S.sessions[d].ph || 1 });
  }
  return out;
}
/* облегчённая тренировка: разгрузка или красный светофор. Новые подходы помнят это сами (e.lo), старые считаем по дате */
const easyDay = (id, d) => DELOAD.includes(effWeek(d)) || (!!P.EX[id].sh && light(d) === "r");
const wasEasy = (id, r) => r.e.lo != null ? !!r.e.lo : easyDay(id, r.d);
const topKg = r => Math.max(...r.done.map(x => x.kg || 0));
function suggest(id, item, date, ph, lt) {
  const ex = P.EX[id], sets = item[1], reps = +item[2], start = item[3] != null ? item[3] : (ex.st || 0);
  const h = logOf(id, date), last = h[h.length - 1], full = h.slice(0, -1).filter(r => !wasEasy(id, r)), prev = full[full.length - 1];
  const deload = DELOAD.includes(effWeek(date));
  const unit = ex.t === "w" ? (ex.pk ? "кг/рука" : "кг") : ex.t === "t" ? "с" : "повт.";
  const feelsOf = r => r.done.map(x => x.f).filter(Boolean);
  const lowSleep = ((S.check[date] || {}).sleep || 9) < 6;
  let v, why, dir = 0;
  if (ex.t === "w") {
    const q = ex.step >= 2.5 ? 2.5 : 1;
    if (!last) { v = start; why = "стартовый вес"; }
    else {
      const top = topKg(last), ref = prev && wasEasy(id, last) && topKg(prev) > top ? prev : null; /* ref: последняя полная тренировка до облегчённой */
      let base = top;
      const allDone = last.done.length >= sets && last.done.slice(0, sets).every(x => (x.r || 0) >= reps);
      const fe = feelsOf(last), p = last.e.pain;
      if (p != null && p >= 5) { v = roundTo(top * .8, q); why = "−20%: была боль " + p; }
      else if (p != null && p >= 3) { v = top; why = "держим: боль " + p; }
      else if (ref && !fe.includes(3) && last.done.every(x => (x.r || 0) >= reps - 2)) {
        const rp = ref.e.pain, red = !!ex.sh && (light(last.d) === "r" || (rp != null && rp >= 5));
        base = v = red ? Math.max(top, roundTo(topKg(ref) * (rp != null && rp >= 5 ? .8 : .9), q)) : topKg(ref);
        why = red ? "после красного дня: чуть легче прежнего" : "возвращаемся к весу до разгрузки";
      }
      else if (allDone) {
        if (fe.includes(3)) { v = top; why = "держим: был подход на пределе — закрепи"; }
        else if (fe.length >= sets && fe.every(f => f === 1)) { v = top + 2 * ex.step; why = `+${nf(2 * ex.step)}: всё было легко`; }
        else { v = top + ex.step; why = `+${nf(ex.step)}: прошлый раз всё чисто`; }
      } else {
        const miss = last.done.filter(x => (x.r || 0) <= reps - 2).length + Math.max(0, sets - last.done.length);
        const prevTop = prev ? topKg(prev) : null;
        const prevAll = prev && prev.done.length >= sets && prev.done.slice(0, sets).every(x => (x.r || 0) >= reps);
        if (miss >= 2 && prevTop === top && !prevAll) { v = roundTo(top * .9, q); why = "−10%: второй раз не добираешь — сброс и снова вверх"; }
        else { v = top; why = "держим: добери повторы"; }
      }
      dir = v > top ? 1 : v < top ? -1 : 0;
      if (ex.sh && lt === "y" && v > top) { v = top; dir = 0; why = "жёлтый светофор: на плечо без прибавки"; }
      if (lowSleep && v > base) { v = base; dir = 0; why = "сон меньше 6 ч — сегодня без прибавки"; }
    }
    /* вес уже был снижен в прошлый раз и держится: второй раз не режем */
    const cut = () => last && wasEasy(id, last) && v <= topKg(last) ? v : roundTo(v * .7, q);
    if (ex.sh && lt === "r") { v = cut(); dir = -1; why = "красный светофор: −30%, только без боли"; }
    else if (deload) { v = cut(); dir = -1; why = "разгрузка −30%"; }
    return { v, why, unit, dir };
  }
  if (!last) return { v: reps, why: "цель", unit, dir: 0 };
  const best = Math.max(...last.done.map(x => x.r || 0)), p = last.e.pain, fe = feelsOf(last);
  const allDone = last.done.length >= sets && last.done.every(x => (x.r || 0) >= Math.min(best, reps));
  const inc = ex.t === "t" ? 5 : 1;
  if (p != null && p >= 5) { v = Math.max(1, Math.round(best * .8)); why = "полегче: была боль " + p; dir = -1; }
  else if (p != null && p >= 3) { v = best; why = "держим: боль " + p; }
  else if (fe.includes(3)) { v = Math.max(reps, best); why = "держим: был предел"; }
  else if (allDone && fe.length >= sets && fe.every(f => f === 1)) { v = Math.max(reps, best + 2 * inc); why = "легко — шаг шире"; dir = 1; }
  else { v = Math.max(reps, best + inc); why = "чуть больше, чем прошлый раз"; dir = 1; }
  if (lowSleep && dir > 0) { v = Math.max(reps, best); dir = 0; why = "сон меньше 6 ч — сегодня без прибавки"; }
  if (ex.sh && lt === "r") { v = Math.max(1, Math.round(v * .7)); why = "красный светофор: полегче"; dir = -1; }
  return { v, why, unit, dir };
}
function restFor(id, ctx) { const r = REST[S.profile.goal] || REST.cut; return ctx === "abs" ? r[2] : (COMPOUND.has(id) || (P.EX[id] && P.EX[id].c)) ? r[0] : r[1]; }

/* ---------- body / nutrition math ---------- */
function curWeight() {
  const b = S.bw; if (!b.length) return 90;
  const lastD = b[b.length - 1][0], win = b.filter(x => diffDays(x[0], lastD) < 7);
  return win.reduce((a, x) => a + x[1], 0) / win.length;
}
function trend() {
  const b = S.bw; if (b.length < 4) return null;
  const lastD = b[b.length - 1][0], pts = b.filter(x => diffDays(x[0], lastD) < 21);
  if (pts.length < 4 || diffDays(pts[0][0], lastD) < 7) return null;
  const xs = pts.map(x => diffDays(pts[0][0], x[0])), ys = pts.map(x => x[1]);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let n = 0, d = 0; xs.forEach((x, i) => { n += (x - mx) * (ys[i] - my); d += (x - mx) ** 2; });
  return { rate: d ? n / d * 7 : 0, span: diffDays(pts[0][0], lastD), n: pts.length };
}
/* Теннис: считаем с запасом вниз, около 0,06 ккал на кг веса в минуту с учётом пауз. */
function tennisBurn(d) { const min = (S.tennis[d] || []).reduce((a, x) => a + (+x.min || 0), 0), w = curWeight(); return min ? { min, kcal: Math.round(min * .06 * w / 10) * 10 } : null; }
function targets(d) {
  const pr = S.profile, g = GOALS[pr.goal] || GOALS.cut, w = curWeight(), tn = d ? tennisBurn(d) : null, up = tn && pr.goal !== "cut" ? tn.kcal : 0;
  const bmr = 10 * w + 6.25 * (+pr.h || 178) - 5 * (+pr.age || 27) + 5, tdee = bmr * (+pr.act || 1.55);
  const kcal = Math.round((tdee * g.f + S.adj) / 10) * 10 + up, p = Math.round(w * g.p), f = Math.round(w * (g.fat || .8));
  const auto = { kcal, p, f, c: Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4)), steps: g.steps, water: autoWater() }, n = S.norms || {};
  /* свои нормы (S.norms) перекрывают расчёт, пустые поля считаются как раньше */
  const K = n.k || auto.kcal, Pr = n.p || auto.p, F = n.f || auto.f;
  return { kcal: K, p: Pr, f: F, c: n.c != null ? n.c : Math.max(0, Math.round((K - Pr * 4 - F * 9) / 4)), bmr, tdee, w, g: n.st ? Object.assign({}, g, { steps: n.st }) : g, tn, up: n.k ? 0 : up, auto };
}
const foodSum = d => (S.food[d] || []).reduce((a, x) => ({ k: a.k + (+x.k || 0), p: a.p + (+x.p || 0), f: a.f + (+x.f || 0), c: a.c + (+x.c || 0) }), { k: 0, p: 0, f: 0, c: 0 });
const autoWater = () => Math.round(curWeight() * 35 / 250) * 250, waterGoal = () => (S.norms || {}).wa || autoWater(), sleepGoal = () => (S.norms || {}).sl || 7;

/* ---------- состав тренировки, разминка, растяжка, пресс ---------- */
const custKey = (ph, w) => ph.id + ":" + w;
function custOf(ph, w) { const c = S.cust[custKey(ph, w)] = S.cust[custKey(ph, w)] || {}; c.rm = c.rm || {}; c.add = c.add || []; return c; }
/* разминка: программа + свои правки. off — убрано, edit — своё название/доза, add — добавлено, ord — порядок */
function warmAll(ph) {
  const c = S.wcfg, base = P.warm.filter(x => x[3] <= ph.id).map(x => [x[0], x[1], x[2]]);
  const all = [...base, ...c.add.map(x => [x[0], x[1], x[2]])].map(x => c.edit[x[0]] ? [x[0], c.edit[x[0]][0] || x[1], c.edit[x[0]][1]] : x);
  const pos = id => { const i = c.ord.indexOf(id); return i < 0 ? 999 : i; };
  return all.map((x, i) => [x, i]).sort((p, q) => pos(p[0][0]) - pos(q[0][0]) || p[1] - q[1]).map(p => p[0]);
}
const warmList = ph => warmAll(ph).filter(x => !S.wcfg.off[x[0]]);
/* растяжка: программа + свои правки. core — свой список минимума по порядку (null — как в программе), edit — своё название/доза, add — добавлено своё */
function strAll(ph) { const c = S.scfg; return [...P.stretch.filter(x => x[4] <= ph.id), ...c.add].map(x => c.edit[x[0]] ? [x[0], c.edit[x[0]][0] || x[1], c.edit[x[0]][1]] : [x[0], x[1], x[2]]); }
function strCore(ph) { const all = strAll(ph), c = S.scfg.core; return c ? c.map(id => all.find(x => x[0] === id)).filter(Boolean) : all.filter(x => P.core.includes(x[0])); }
function strExtra(ph) { const ids = new Set(strCore(ph).map(x => x[0])); return strAll(ph).filter(x => !ids.has(x[0])); }
/* закрыт ли минимум за день: запоминаем в момент отметки, чтобы правка списка не ломала серию за прошлые дни */
function strMark(d) { const r = S.stretch[d]; if (!r) return; const c = strCore(phaseOf(d)); S.strOk[d] = c.length && c.every(x => r[x[0]]) ? 1 : 0; }
const strDone = d => { const r = S.stretch[d] || {}; return S.strOk[d] != null ? !!S.strOk[d] : P.core.every(id => r[id]); };
function mainList(s, ph, w) {
  const cu = S.cust[custKey(ph, w)] || { rm: {}, add: [] }, srm = (s && s.rm) || {}, sadd = (s && s.add) || [];
  const base = ph[w].filter(it => !(cu.rm || {})[it[0]] && !srm[it[0]]);
  const seen = new Set(base.map(it => it[0]));
  const extra = [...(cu.add || []), ...sadd].filter(it => P.EX[it[0]] && !srm[it[0]] && !seen.has(it[0]) && seen.add(it[0]));
  return [...base, ...extra].map(it => {
    const sw = s && s.swap && s.swap[it[0]];
    if (!sw) return { it, orig: it[0] };
    const ex = P.EX[sw]; return { it: [sw, it[1], it[2], ex.st != null ? ex.st : it[3]], orig: it[0] };
  });
}
function absLevelFor(ph) { let L = Math.min(S.absLevel, P.abs.length - 1); while (L > 0 && (P.abs[L].from || 1) > ph.id) L--; return L; }
/* пресс: S.absCust — свой набор [[id, подходы, повторы]] вместо уровня программы (null — по программе), s.absIt — каким набор был в эту тренировку */
function absItems(s, ph) { const L = s && s.absL != null ? s.absL : absLevelFor(ph), lvl = P.abs[L], items = (s && s.absL != null ? s.absIt : S.absCust) || lvl.items; return { L, lvl, items: items.filter(it => P.EX[it[0]]), own: items !== lvl.items }; }
function absDone(s) { return !!s && s.absL != null && (s.absIt || P.abs[s.absL].items).some(([id]) => doneSets((s.ex || {})[id]).length); }
/* кардио: s.cd — решение на день (1/0), S.noCardio — не показывать по умолчанию. Записанное не прячем */
const cardioData = s => ((s && s.cardio) || []).some(c => num(c.km) || num(c.min) || num(c.rounds));
const cardioOn = s => s && s.cd != null ? !!s.cd : cardioData(s) || !S.noCardio;
function absCountWeek(d) { const m = monday(d); return sessDates().filter(x => x >= m && x < d && absDone(S.sessions[x])).length; }
function absDue(d) { const s = S.sessions[d]; if (s && s.absForce != null) return s.absForce; if (absDone(s)) return true; return absCountWeek(d) < 2; }
const hm = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? h + " ч" + (r ? " " + r + " мин" : "") : r + " мин"; };
function tennisWeek(m) { const sun = addDays(m, 6); let n = 0, min = 0; Object.entries(S.tennis).forEach(([d, a]) => { if (d >= m && d <= sun) a.forEach(x => { n++; min += +x.min || 0; }); }); return { n, min }; }
function lastRight(id, before) {
  const ds = sessDates().filter(d => d < before).reverse();
  for (const d of ds) { const st = ((S.sessions[d].ex || {})[id] || {}).sets || []; for (let i = st.length - 1; i >= 0; i--) if (st[i] && st[i].kr != null) return st[i].kr; }
  return null;
}
function sideStats() {
  const e1 = (kg, r) => kg * (1 + r / 30), out = {};
  sessDates().forEach(d => Object.entries(S.sessions[d].ex || {}).forEach(([id, e]) => {
    if (!P.EX[id]) return; let L = null, R = null;
    doneSets(e).forEach(x => { if (x.kr != null && x.rr && x.kg != null && x.r) { const l = e1(x.kg, x.r), r = e1(x.kr, x.rr); if (!L || l > L.v) L = { v: l, kg: x.kg, r: x.r }; if (!R || r > R.v) R = { v: r, kg: x.kr, r: x.rr }; } });
    if (L && R && L.v > 0) (out[id] = out[id] || []).push({ d, L, R, pct: Math.round(R.v / L.v * 100) });
  }));
  return out;
}
function howBody(h) {
  return `${h.svg || ""}<ol>${h.steps.map(t => `<li>${esc(t)}</li>`).join("")}</ol>` +
    (h.feel ? `<div class="hw feel-h"><b>Где чувствуешь</b>${esc(h.feel)}</div>` : "") +
    (h.err && h.err.length ? `<div class="hw err-h"><b>Ошибки</b><ul>${h.err.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>` : "") +
    (h.fix ? `<div class="hw fix-h"><b>Если колет</b>${esc(h.fix)}</div>` : "");
}
const paceStr = p => { const m = Math.floor(p), s = Math.round((p - m) * 60); return `${m}:${String(s === 60 ? 0 : s).padStart(2, "0")}`; };

/* ---------- рекорды ---------- */
function checkPR(date, id, x, undo) {
  const ex = P.EX[id];
  const val = z => ex.t === "w" ? (z.kg && z.r ? z.kg * (1 + z.r / 30) : 0) : (z.r || 0);
  if (undo) { S.prs = S.prs.filter(p => !(p.d === date && p.id === id && p.kg === x.kg && p.r === x.r)); return; }
  const cand = val(x); if (!cand) return;
  let prior = 0;
  sessDates().forEach(d => { const e = (S.sessions[d].ex || {})[id]; if (e) (e.sets || []).forEach(z => { if (z && z.done && z !== x) prior = Math.max(prior, val(z)); }); });
  if (prior > 0 && cand > prior + 1e-9) {
    S.prs = S.prs.filter(p => !(p.d === date && p.id === id));
    S.prs.push({ d: date, id, kg: x.kg, r: x.r });
    toast(`Рекорд! ${ex.n}: ${ex.t === "w" ? nf(x.kg) + " × " + x.r : x.r + (ex.t === "t" ? " с" : " повт.")}`);
    confetti(50);
  }
}

/* ---------- звук конца отдыха ---------- */
let AC = null;
function beep() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume && AC.resume();
    [0, .22, .44].forEach((d, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = i === 2 ? 1320 : 880; o.connect(g); g.connect(AC.destination); g.gain.setValueAtTime(.0001, AC.currentTime + d); g.gain.exponentialRampToValueAtTime(.3, AC.currentTime + d + .02); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d + .18); o.start(AC.currentTime + d); o.stop(AC.currentTime + d + .2); });
  } catch (e) {}
}

function absLevelUp(date) {
  const L = S.absLevel, lvl = P.abs[L], next = P.abs[L + 1]; if (!next || S.absCust) return false;
  if ((next.from || 1) > phaseOf(date).id) return false;
  const ds = sessDates().filter(d => d <= date && S.sessions[d].absL === L && !S.sessions[d].absIt && absDone(S.sessions[d])).slice(-2);
  if (ds.length < 2) return false;
  const ok = ds.every(d => lvl.items.every(([id, sets, reps]) => { const dn = doneSets(S.sessions[d].ex[id]); return dn.length >= sets && dn.every(x => (x.r || 0) >= +reps); }));
  if (ok) { S.absLevel = L + 1; return true; }
  return false;
}

/* ---------- поиск по базе упражнений ---------- */
const normTxt = t => String(t || "").toLowerCase().replace(/ё/g, "е");
const MW = { q: "квадрицепс бедро ноги", gl: "ягодицы", hm: "бицепс бедра задняя поверхность", ca: "икры голень", lb: "поясница спина", ch: "грудь", dl: "дельты плечи", bi: "бицепс руки", tri: "трицепс руки", ab: "пресс кор", ob: "косые пресс", tr: "трапеция", bk: "широчайшие спина" };
const ALIAS = { rear_fly: "задняя дельта", facepull: "задняя дельта ротаторы", rear_db: "задняя дельта", rear_cable: "задняя дельта", band_pa: "задняя дельта", lateral: "средняя дельта", lat_cable: "средняя дельта", lat_mach: "средняя дельта", lat_lean: "средняя дельта", front_raise: "передняя дельта", ext_rot: "ротаторы", int_rot: "ротаторы", ytw: "ротаторы", hammer: "брахиалис", calf: "икроножные", calf_s: "камбаловидная" };
let HAY = {};
const hay = id => HAY[id] || (HAY[id] = normTxt([P.EX[id].n, P.GROUPS[P.EX[id].g], ALIAS[id], ...Object.keys(P.M[id] || {}).map(k => MW[k])].join(" ")));

/* Чем добрать остаток: продукты на 100 г или на штуку. */
const FILL = {
  breast: { n: "Куриная грудка готовая", u: "г", k: 165, p: 31, f: 3.6, c: 0, step: 50, min: 100, max: 300 },
  tuna: { n: "Тунец в своём соку", u: "г", k: 96, p: 21, f: 1.2, c: 0, step: 65, min: 130, max: 260, hint: "банка" },
  whey: { n: "Протеин на воде", u: "порц", k: 120, p: 24, f: 1.5, c: 3, step: 1, min: 1, max: 2 },
  cott: { n: "Творог 5%", u: "г", k: 121, p: 17, f: 5, c: 1.8, step: 100, min: 100, max: 300 },
  eggs: { n: "Яйца варёные", u: "шт", k: 78, p: 6.3, f: 5.3, c: .4, step: 1, min: 2, max: 4 },
  buck: { n: "Гречка варёная", u: "г", k: 110, p: 4.2, f: 1.1, c: 21, step: 50, min: 150, max: 350 },
  rice: { n: "Рис варёный", u: "г", k: 130, p: 2.7, f: .3, c: 28, step: 50, min: 150, max: 300 },
  banana: { n: "Банан", u: "шт", k: 105, p: 1.3, f: .4, c: 27, step: 1, min: 1, max: 2 },
  nuts: { n: "Миндаль", u: "г", k: 580, p: 19, f: 50, c: 10, step: 15, min: 15, max: 45 }
};
function fillPlan(R) {
  const L = { k: R.k, p: R.p, f: R.f, c: R.c }, out = [];
  const take = (id, want, key) => {
    const it = FILL[id], per = it.u === "г" ? 100 : 1; if (out.some(x => x.id === id)) return;
    let q = Math.min(want / it[key], L.k / it.k) * per; q = Math.min(it.max, Math.round(q / it.step) * it.step); if (q < it.min) return;
    const m = q / per, x = { id, n: it.n, q, u: it.u, hint: it.hint, k: it.k * m, p: it.p * m, f: it.f * m, c: it.c * m };
    out.push(x); ["k", "p", "f", "c"].forEach(z => L[z] -= x[z]);
  };
  if (L.p >= 12) { const tight = L.k / L.p < 7; (tight ? ["breast", "tuna", "whey"] : ["breast", "cott", "eggs"]).forEach(id => { if (L.p >= 12 && out.length < 2) take(id, L.p, "p"); }); }
  if (L.c >= 25 && L.k >= 120) take(L.c >= 45 && L.k >= 220 ? (S.profile.goal === "mass" ? "rice" : "buck") : "banana", L.c, "c");
  if (L.c >= 25 && L.k >= 100 && out.length < 3) take("banana", L.c, "c");
  if (L.f >= 9 && L.k >= 90) take("nuts", L.f, "f");
  return { out, left: L };
}

function keepDish(e) {
  if (!e.n) return; const key = e.n.toLowerCase(), d = S.dishes.find(x => String(x.n).toLowerCase() === key);
  if (d) { Object.assign(d, { k: e.k, p: e.p, f: e.f, c: e.c, t: today, u: (d.u || 0) + 1 }); return; }
  S.dishes.push({ n: e.n, k: e.k, p: e.p, f: e.f, c: e.c, t: today, u: 1 });
  if (S.dishes.length > 24) { const worst = S.dishes.slice(0, -1).sort((a, b) => (a.u || 0) - (b.u || 0) || String(a.t || "").localeCompare(String(b.t || "")))[0]; S.dishes.splice(S.dishes.indexOf(worst), 1); }
}

/* ---------- разбор текста этикетки ---------- */
function parseLabel(text) {
  let t = " " + String(text || "").toLowerCase().replace(/ё/g, "е").replace(/(\d)\s*[,·]\s*(\d)/g, "$1.$2").replace(/[|_]/g, " ").replace(/\s+/g, " ") + " ";
  t = t.replace(/(\d)[оo](?=[\d.\s])/g, "$10").replace(/(^|[^а-яa-z])(?:кк?[аa][лпn]|kk?a[ln]|kca[l1])(?![а-яa-z])/g, "$1ккал");
  const N = "(\\d{1,4}(?:\\.\\d{1,2})?)", z = t.search(/пищев|питательн|энергетическ|(?:на|в) 100 ?(?:г|гр|мл)|белк/), H = /(?:на|в) 100 ?(?:г|гр|мл)(?![а-я])/g, zone = (z >= 0 ? t.slice(z) : t).replace(H, " "), tn = t.replace(H, " ");
  const one = (re, src) => { const m = (src || zone).match(re) || tn.match(re); return m ? +m[1] : null; };
  const r = { p: null, f: null, c: null, k: null, w: null, per100: true, n: "" };
  const tri = zone.match(new RegExp("белк[а-я]*\\s*[/,;]\\s*жир[а-я]*\\s*[/,;]\\s*углевод[а-я]*\\D{0,20}?" + N + "\\D{1,6}?" + N + "\\D{1,6}?" + N)) || zone.match(new RegExp("\\bб\\s*/\\s*ж\\s*/\\s*у\\D{0,12}?" + N + "\\D{1,6}?" + N + "\\D{1,6}?" + N));
  if (tri) { r.p = +tri[1]; r.f = +tri[2]; r.c = +tri[3]; }
  else {
    r.p = one(new RegExp("белк[а-я]*\\D{0,22}?" + N));
    r.f = one(new RegExp("жир(?!н)[а-я]*\\D{0,22}?" + N));
    r.c = one(new RegExp("углевод[а-я]*\\D{0,22}?" + N));
  }
  r.k = one(new RegExp(N + " ?ккал")) || one(new RegExp("ккал\\D{0,8}?" + N)) || one(new RegExp("калорийност[а-я]*\\D{0,12}?" + N));
  const wm = t.match(new RegExp("(?:масса нетто|масса порции|вес порции|масса|нетто|вес)\\D{0,14}?" + N + " ?(кг|гр|г)(?![а-я])"));
  if (wm) r.w = wm[2] === "кг" ? +wm[1] * 1000 : +wm[1];
  if (r.w === 100) r.w = null;
  r.per100 = /(?:на|в) 100 ?(?:г|гр|мл)/.test(t) || !/(?:на|в) (?:1 )?порци/.test(t);
  [["p", 100], ["f", 100], ["c", 100], ["k", 950]].forEach(([key, mx]) => { if (r[key] != null && r.per100 && r[key] > mx) r[key] = null; });
  if (r.w != null && (r.w < 20 || r.w > 2500)) r.w = null;
  const line = String(text || "").split(/\n/).map(x => x.trim()).find(x => x.length >= 4);
  if (line && line.length <= 40 && !/состав|пищев|ценност|масса|ккал|белк|годен|срок/i.test(line) && (line.match(/[а-яё]/gi) || []).length / line.length > .7) r.n = line[0].toUpperCase() + line.slice(1).toLowerCase();
  r.found = ["k", "p", "f", "c"].filter(key => r[key] != null).length;
  const kc = x => 4 * x.p + 9 * x.f + 4 * x.c, off = x => Math.abs(kc(x) - x.k) > Math.max(15, x.k * .12);
  if (r.found === 4 && off(r)) {
    const fix = ["p", "f", "c"].filter(key => r[key] >= 10 && !off(Object.assign({}, r, { [key]: r[key] / 10 })));
    if (fix.length === 1) { r[fix[0]] = r[fix[0]] / 10; r.fixed = fix[0]; } else r.odd = true;
  }
  const gone = ["p", "f", "c"].filter(key => r[key] == null);
  if (r.k != null && gone.length === 1) {
    const key = gone[0], rest = 4 * (r.p || 0) + 9 * (r.f || 0) + 4 * (r.c || 0), v = Math.round((r.k - rest) / (key === "f" ? 9 : 4) * 10) / 10;
    if (v >= 0 && v <= 100) { r[key] = v; r.guess = key; }
  }
  return r;
}

/* ---------- прогресс ---------- */
function bestOf(id) { const ex = P.EX[id]; let best = null; logOf(id).forEach(h => h.done.forEach(x => { const v = ex.t === "w" ? x.kg : x.r; if (v != null && (best == null || v > best.v)) best = { v, r: x.r, d: h.d }; })); return best; }
function bestWithReps(id, reps) { let best = 0; logOf(id).forEach(h => h.done.forEach(x => { if ((x.r || 0) >= reps && (x.kg || 0) > best) best = x.kg; })); return best; }
function weekMuscles() {
  const m = {}; sessDates().filter(d => diffDays(d, today) < 7 && diffDays(d, today) >= 0).forEach(d => Object.entries(S.sessions[d].ex || {}).forEach(([id, e]) => {
    const n = doneSets(e).length; Object.entries(P.M[id] || {}).forEach(([k, f]) => { m[k] = (m[k] || 0) + n * f; });
  })); return m;
}

/* ---------- week summary ---------- */
function weekSummary(m) {
  const sun = addDays(m, 6), inW = d => d >= m && d <= sun, t = targets();
  const ds = sessDates().filter(d => inW(d) && hasWork(S.sessions[d]));
  let sets = 0, ton = 0, pmax = null;
  ds.forEach(d => Object.entries(S.sessions[d].ex || {}).forEach(([id, e]) => { const dn = doneSets(e); sets += dn.length; ton += dn.reduce((b, x) => b + setV(id, x), 0); if (e.pain != null) pmax = Math.max(pmax == null ? 0 : pmax, e.pain); }));
  const avg = a => a.length ? a.reduce((s2, x) => s2 + x, 0) / a.length : null;
  const bw = avg(S.bw.filter(x => inW(x[0])).map(x => x[1])), bwP = avg(S.bw.filter(x => x[0] >= addDays(m, -7) && x[0] < m).map(x => x[1]));
  const ws = S.waist.filter(x => inW(x[0])), wsP = S.waist.filter(x => x[0] < m);
  let pDays = 0, fDays = 0, kS = [], sl = [], stp = [], days = 0;
  for (let i = 0; i < 7; i++) { const d = addDays(m, i); if (d > today) break; days++; const f = foodSum(d); if (f.k) kS.push(f.k); const pOk = f.p && f.p >= t.p * .95; if (pOk) pDays++; if (pOk || (f.k && d < today)) fDays++; /* сегодняшний день ещё не закончен, пустые дни не считаем */ const c = S.check[d]; if (c && c.sleep) sl.push(c.sleep); if (S.steps[d]) stp.push(+S.steps[d]); }
  return { m, sun, n: ds.length, sets, ton, pmax, prs: S.prs.filter(p => inW(p.d)).length, bw, bwD: bw != null && bwP != null ? bw - bwP : null,
    wsD: ws.length && wsP.length ? ws[ws.length - 1][1] - wsP[wsP.length - 1][1] : null, pDays, fDays, days, kcal: avg(kS), sleep: avg(sl), steps: avg(stp), t };
}
function weekTips(w) {
  const out = [], goal = S.profile.goal;
  if (w.pmax != null && w.pmax >= 3) out.push("Плечо было в жёлтой зоне — веса на плечо держим, разминку ротаторов не пропускай.");
  if (w.n < 3 && w.days >= 6) out.push("Тренировок меньше трёх — держи ритм через день, даже коротко.");
  if (w.fDays >= 2 && w.pDays < Math.min(5, w.fDays)) out.push(`Белок добран в ${w.pDays} из ${w.fDays} дней с записями — добавь творог или протеин на перекус.`);
  if (goal === "cut" && w.bwD != null && w.bwD > 0.1) out.push("Средний вес вырос — проверь калории и шаги, на сушке он должен идти вниз.");
  if (w.sleep != null && w.sleep < 7) out.push("Сна в среднем меньше 7 часов — мышцы растут во сне, ложись раньше.");
  if (w.steps != null && w.steps < w.t.g.steps * .8) out.push(`Шагов в среднем ${int(w.steps)} — добери до ${int(w.t.g.steps)}, это самый лёгкий способ жечь жир.`);
  if (!out.length && !w.n && !w.fDays) out.push("Записей за неделю пока мало. Впиши еду и вес, тогда появятся советы.");
  if (!out.length) out.push("Неделя чистая. Так держать — следующая будет такой же 💪");
  return out.slice(0, 3);
}

/* ---------- photos (IndexedDB, только на этом устройстве) ---------- */
const PH = {
  db: null,
  open() { return this.db || (this.db = new Promise((res, rej) => { const r = indexedDB.open("comeback-photos", 1); r.onupgradeneeded = () => r.result.createObjectStore("p", { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction("p", mode), rq = fn(t.objectStore("p")); t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); }); },
  all() { return this.tx("readonly", st => st.getAll()); },
  put(o) { return this.tx("readwrite", st => st.put(o)); },
  del(id) { return this.tx("readwrite", st => st.delete(id)); }
};
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(res => c.toBlob(res, "image/jpeg", .84));
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- резервная копия ---------- */
const toURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
const fromURL = u => { const i = u.indexOf(","), bin = atob(u.slice(i + 1)), a = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k); return new Blob([a], { type: (u.slice(0, i).match(/data:([^;]+)/) || [])[1] || "image/jpeg" }); };
const dataSize = o => ["sessions", "food", "bw", "tennis", "steps", "water", "waist", "stretch"].reduce((n, k) => n + Object.keys(o[k] || {}).length, 0);
async function buildBackup() {
  let ph = []; try { ph = await PH.all(); } catch (e) {}
  const photos = []; for (const p of ph) { try { photos.push({ id: p.id, d: p.d, u: await toURL(p.blob) }); } catch (e) {} }
  const txt = JSON.stringify({ app: "comeback", v: 1, made: today, data: S, photos });
  return { file: new File([txt], `comeback-kopiya-${today}.txt`, { type: "text/plain" }), photos: photos.length };
}
/* Код мог вставиться рядом со старым или с переносами: ищем в поле все коды и берём тот, где больше записей. */
function readCode(raw) {
  const t = raw.replace(/[^A-Za-z0-9+/=]/g, ""), MARK = "eyJzZXNzaW9ucyI6", from = [0], found = [];
  for (let i = t.indexOf(MARK, 1); i > 0; i = t.indexOf(MARK, i + 1)) from.push(i);
  from.forEach((st, k) => {
    const part = t.slice(st), own = t.slice(st, from[k + 1]);
    for (const c of [part, own]) {
      try {
        const b = c.replace(/=+[\s\S]*$/, ""), bin = atob(b.slice(0, b.length - (b.length % 4 === 1 ? 1 : 0)));
        const js = new TextDecoder().decode(Uint8Array.from(bin, x => x.charCodeAt(0)));
        let dep = 0, str = false, end = -1;
        for (let i = 0; i < js.length; i++) { const ch = js[i]; if (str) { if (ch === "\\") i++; else if (ch === '"') str = false; } else if (ch === '"') str = true; else if (ch === "{") dep++; else if (ch === "}" && --dep === 0) { end = i + 1; break; } }
        const o = JSON.parse(js.slice(0, end)); if (o && o.sessions) { found.push(o); break; }
      } catch (e) {}
    }
  });
  const size = o => ["sessions", "food", "bw", "tennis", "steps", "water", "waist", "stretch"].reduce((n, k) => n + Object.keys(o[k] || {}).length, 0);
  return found.map(o => ({ o, n: size(o) })).sort((x, y) => y.n - x.n)[0] || null;
}

/* ---------- confetti ---------- */
function confetti(n = 70) {
  const cs = ["#ff7a1a", "#ffb703", "#22d3ee", "#a3e635", "#f43f5e", "#ffffff"];
  for (let i = 0; i < n; i++) { const c = document.createElement("i"); c.className = "confetti"; c.style.left = Math.random() * 100 + "vw"; c.style.background = cs[i % cs.length]; c.style.animationDuration = 1.6 + Math.random() * 1.6 + "s"; c.style.animationDelay = Math.random() * .3 + "s"; (document.querySelector("dialog[open]") || document.body).appendChild(c); setTimeout(() => c.remove(), 3800); }
}
