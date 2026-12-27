(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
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

  addEventListener("error", e => { try { const el = document.getElementById("toast"); if (el) { el.textContent = "Ошибка: " + (e.message || "?"); el.classList.add("show"); } } catch (x) {} });
  /* ---------- storage ---------- */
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

  /* ---------- dates ---------- */
  const iso = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
  const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const today = iso(new Date());
  const addDays = (s, n) => iso(new Date(parse(s).getTime() + n * DAY + 3600e3));
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / DAY);
  const removal = parse(P.removal);
  const weekOf = s => Math.floor((parse(s) - removal) / DAY / 7) + 1;
  const effWeek = s => weekOf(s) - (S.shift || 0);
  const phaseOf = s => { const w = effWeek(s); return P.phases.find(p => w <= p.weeks[1]) || P.phases[P.phases.length - 1]; };
  const nice = s => { const d = parse(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };
  const weekDate = w => iso(new Date(removal.getTime() + (w - 1) * 7 * DAY));
  const monday = s => addDays(s, -((parse(s).getDay() + 6) % 7));
  const rel = d => { const k = diffDays(today, d); return k === 0 ? "сегодня" : k === 1 ? "завтра" : k === 2 ? "послезавтра" : k === -1 ? "вчера" : `${WD[parse(d).getDay()]}, ${nice(d)}`; };

  /* ---------- helpers ---------- */
  const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = v => { const n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : null; };
  const nf = n => (Math.round(n * 10) / 10).toString().replace(".", ",");
  const int = n => Math.round(n).toLocaleString("ru-RU");
  const roundTo = (x, q) => Math.max(0, Math.round(x / q) * q);
  function toast(t) { const el = $("#toast"); el.innerHTML = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 2600); }
  const painCls = p => p == null ? "n" : p <= 2 ? "g" : p <= 4 ? "y" : "r";
  const painColor = p => ({ g: "#34d399", y: "#fbbf24", r: "#f43f5e", n: "#64748b" })[painCls(p)];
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
  function history(id, before) {
    const out = [];
    for (const d of sessDates()) {
      if (before && d >= before) continue;
      const e = (S.sessions[d].ex || {})[id]; if (!e) continue;
      const done = doneSets(e); if (!done.length) continue;
      out.push({ d, e, done, ph: S.sessions[d].ph || 1 });
    }
    return out;
  }
  function suggest(id, item, date, ph, lt) {
    const ex = P.EX[id], sets = item[1], reps = +item[2], start = item[3] != null ? item[3] : (ex.st || 0);
    const h = history(id, date), last = h[h.length - 1], prev = h[h.length - 2];
    const deload = DELOAD.includes(effWeek(date));
    const unit = ex.t === "w" ? (ex.pk ? "кг/рука" : "кг") : ex.t === "t" ? "с" : "повт.";
    const feelsOf = r => r.done.map(x => x.f).filter(Boolean);
    const lowSleep = ((S.check[date] || {}).sleep || 9) < 6;
    let v, why, dir = 0;
    if (ex.t === "w") {
      const q = ex.step >= 2.5 ? 2.5 : 1;
      if (!last) { v = start; why = "стартовый вес"; }
      else {
        const top = Math.max(...last.done.map(x => x.kg || 0));
        const allDone = last.done.length >= sets && last.done.slice(0, sets).every(x => (x.r || 0) >= reps);
        const fe = feelsOf(last), p = last.e.pain;
        if (p != null && p >= 5) { v = roundTo(top * .8, q); why = "−20%: была боль " + p; }
        else if (p != null && p >= 3) { v = top; why = "держим: боль " + p; }
        else if (allDone) {
          if (fe.includes(3)) { v = top; why = "держим: был подход на пределе — закрепи"; }
          else if (fe.length >= sets && fe.every(f => f === 1)) { v = top + 2 * ex.step; why = `+${nf(2 * ex.step)}: всё было легко`; }
          else { v = top + ex.step; why = `+${nf(ex.step)}: прошлый раз всё чисто`; }
        } else {
          const miss = last.done.filter(x => (x.r || 0) <= reps - 2).length + Math.max(0, sets - last.done.length);
          const prevTop = prev ? Math.max(...prev.done.map(x => x.kg || 0)) : null;
          const prevAll = prev && prev.done.length >= sets && prev.done.slice(0, sets).every(x => (x.r || 0) >= reps);
          if (miss >= 2 && prevTop === top && !prevAll) { v = roundTo(top * .9, q); why = "−10%: второй раз не добираешь — сброс и снова вверх"; }
          else { v = top; why = "держим: добери повторы"; }
        }
        if (last.ph < ph.id && v < start && (p == null || p <= 2)) { v = start; why = "новый этап"; }
        dir = v > top ? 1 : v < top ? -1 : 0;
        if (ex.sh && lt === "y" && v > top) { v = top; dir = 0; why = "жёлтый светофор: на плечо без прибавки"; }
        if (lowSleep && v > top) { v = top; dir = 0; why = "сон меньше 6 ч — сегодня без прибавки"; }
      }
      if (ex.sh && lt === "r") { v = roundTo(v * .7, q); dir = -1; why = "красный светофор: −30%, только без боли"; }
      if (deload) { v = roundTo(v * .7, q); dir = -1; why = "разгрузка −30%"; }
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
    return { kcal, p, f, c: Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4)), bmr, tdee, w, g, tn, up };
  }
  const foodSum = d => (S.food[d] || []).reduce((a, x) => ({ k: a.k + (+x.k || 0), p: a.p + (+x.p || 0), f: a.f + (+x.f || 0), c: a.c + (+x.c || 0) }), { k: 0, p: 0, f: 0, c: 0 });
  const waterGoal = () => Math.round(curWeight() * 35 / 250) * 250;

  /* ---------- svg bits ---------- */
  function ring(pct, size, stroke, cls, inner) {
    const r = (size - stroke) / 2, C = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
    return `<div class="ring ${cls || ""}" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="rbg" stroke-width="${stroke}"/>` +
      `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="rfg" stroke-width="${stroke}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><div class="rin">${inner || ""}</div></div>`;
  }

  /* ---------- hero ---------- */
  function heroStats() { try { heroStatsInner(); } catch (e) { console.error(e); } }
  function heroStatsInner() {
    const t = targets(today), fs = foodSum(today);
    const wl = weekLoad();
    $("#heroRings").innerHTML =
      `<div class="hr"><div class="dwrap">${dumbbell(wl.done, wl.n)}</div><em>тренировки<br>за неделю</em></div>` +
      `<div class="hr">${ring(fs.k / t.kcal, 86, 8, "r2", `<b>${int(fs.k)}</b><span>из ${int(t.kcal)}</span>`)}<em>ккал<br>сегодня</em></div>` +
      `<div class="hr">${ring(fs.p / t.p, 86, 8, "r3", `<b>${int(fs.p)}</b><span>из ${t.p} г</span>`)}<em>белок<br>сегодня</em></div>`;
    const ws = S.waist, wDelta = ws.length > 1 ? ws[ws.length - 1][1] - ws[0][1] : null;
    $("#heroChips").innerHTML = [
      `<span>⚖️ ${nf(t.w)} → ${nf(S.profile.targetW)} кг</span>`,
      ws.length ? `<span>📏 талия ${nf(ws[ws.length - 1][1])} см${wDelta ? ` (${wDelta > 0 ? "+" : ""}${nf(wDelta)})` : ""}</span>` : "",
      `<span>🦴 неделя ${Math.max(1, weekOf(today))} после удаления</span>`,
      `<span>🏆 ${S.prs.length} ${plural(S.prs.length, "рекорд", "рекорда", "рекордов")}</span>`
    ].join("");
    $("#heroEyebrow").textContent = `${(GOALS[S.profile.goal] || GOALS.cut).n} · через день · плечо под контролем`;
    const anyData = sessDates().length || S.bw.length, bkAge = S.lastBk ? diffDays(S.lastBk, today) : null, wd = parse(today).getDay();
    $("#heroNotes").innerHTML = (anyData && (bkAge == null || bkAge >= 7) ? `<button class="hnote bk" data-note="bk">💾 ${bkAge == null ? "Копию ещё не сохранял" : `Копию не сохранял ${bkAge} ${plural(bkAge, "день", "дня", "дней")}`} — сохрани<span>›</span></button>` : "") +
      ((wd === 0 || wd === 1) && sessDates().length ? `<button class="hnote" data-note="week">📊 ${wd === 0 ? "Итог недели готов" : "Итог прошлой недели"} — посмотри<span>›</span></button>` : "");
  }

  function weekLoad() {
    const m = monday(today), sun = addDays(m, 6);
    const done = sessDates().filter(d => d >= m && d <= sun && hasWork(S.sessions[d])).length;
    let nd = hasWork(S.sessions[today]) ? addDays(today, P.gap) : plannedFor(today).due; if (nd < today) nd = today;
    let proj = 0; for (let d = nd; d <= sun; d = addDays(d, P.gap)) proj++;
    return { done, n: Math.max(3, Math.min(4, done + proj)) };
  }
  function dumbbell(done, n) {
    const R = 52, C = 2 * Math.PI * R, gap = 7, seg = C / n - gap, lit = Math.round(Math.min(1, done / n) * 4);
    let ring = "";
    for (let i = 0; i < n; i++) ring += `<circle cx="60" cy="60" r="${R}" class="dseg ${i < done ? "on" : ""}" stroke-dasharray="${seg.toFixed(1)} ${(C - seg).toFixed(1)}" stroke-dashoffset="${(-(i * C / n) - gap / 2).toFixed(1)}"/>`;
    const pl = (x, y, w, h, k) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" class="plate ${k < lit ? "on" : ""}"/>`;
    return `<svg viewBox="0 0 120 120" class="dumb ${done >= n ? "full" : ""}" role="img" aria-label="Тренировки за неделю: ${done} из ${n}">
      <g transform="rotate(-90 60 60)"><circle cx="60" cy="60" r="${R}" class="dtrack"/>${ring}</g>
      <rect x="23" y="57" width="74" height="6" rx="3" class="dbar"/><rect x="47" y="55" width="26" height="10" rx="4" class="dgrip"/>
      ${pl(36, 39, 8, 42, 0)}${pl(76, 39, 8, 42, 1)}${pl(27, 45, 7, 30, 2)}${pl(86, 45, 7, 30, 3)}
      <rect x="22" y="53" width="3" height="14" rx="1.5" class="dbar"/><rect x="95" y="53" width="3" height="14" rx="1.5" class="dbar"/>
    </svg>`;
  }
  $("#heroNotes").addEventListener("click", e => {
    const b = e.target.closest("[data-note]"); if (!b) return;
    if (b.dataset.note === "bk") { $("#backupBtn").click(); return; }
    weekView = parse(today).getDay() === 1 ? -1 : 0; openTab("prog");
  });

  /* ---------- tabs ---------- */
  const renders = {};
  $("#dock").addEventListener("click", e => { const b = e.target.closest("button"); if (b) openTab(b.dataset.t); });
  const TABS = ["today", "food", "body", "prog", "more"];
  function openTab(t) {
    const was = ($("#dock button.on") || { dataset: {} }).dataset.t, dir = TABS.indexOf(t) >= TABS.indexOf(was) ? 1 : -1;
    $$("#dock button").forEach(x => x.classList.toggle("on", x.dataset.t === t));
    $$(".tab").forEach(x => x.classList.toggle("on", x.id === "t-" + t));
    if (renders[t]) renders[t]();
    dockPill();
    const top = $("main").offsetTop - 8; if (Math.abs(window.scrollY - top) > 4) window.scrollTo({ top, behavior: was === t ? "smooth" : "instant" });
    if (was === t) return;
    fx($("#dock button.on svg"), "pop");
    const box = $("#t-" + t); slideIn(kids(box).flatMap(x => x.id === "workout" || x.classList.contains("pane") ? kids(x) : [x]), dir);
    fillUp("#t-" + t);
  }
  $("#moreSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const bs = $$("#moreSeg button"), d = bs.indexOf(b) - bs.findIndex(x => x.classList.contains("on")); openMore(b.dataset.m, Math.sign(d)); });
  function openMore(m, dir) {
    $$("#moreSeg button").forEach(x => x.classList.toggle("on", x.dataset.m === m));
    $$("#t-more .pane").forEach(x => x.classList.toggle("on", x.id === "m-" + m));
    if (renders[m]) renders[m]();
    if (dir) slideIn(kids($("#m-" + m)), dir);
  }
  renders.more = () => openMore(($("#moreSeg button.on") || {}).dataset ? $("#moreSeg button.on").dataset.m : "plan");

  /* ==================== TODAY ==================== */
  let cur = today;
  const forceTrain = {};
  $("#wDate").value = cur;
  $("#wDate").addEventListener("change", e => { const was = cur; cur = e.target.value || today; renderToday(); if (cur !== was) slideIn(kids($("#workout")), cur > was ? 1 : -1); });
  $("#wPick").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const on = $("#wPick button.on"), s = sess(true); s.w = b.dataset.w; save(); renderToday();
    if (on !== b) slideIn(kids($("#workout")), on && on.dataset.w > b.dataset.w ? -1 : 1);
  });
  function sess(create) {
    let s = S.sessions[cur];
    if (!s && create) s = S.sessions[cur] = { w: plannedFor(cur).w, ph: phaseOf(cur).id, ex: {}, warm: {}, cardio: [], done: false };
    if (s) { s.ex = s.ex || {}; s.warm = s.warm || {}; s.cardio = s.cardio || []; }
    return s;
  }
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
  function absEdit(fn) { const s = S.sessions[cur], list = fn(absItems(s, phaseOf(cur)).items.map(x => x.slice())); S.absCust = list; if (s) { if (list) s.absIt = list.map(x => x.slice()); else delete s.absIt; } save(); renderToday(); }
  function absDone(s) { return !!s && s.absL != null && (s.absIt || P.abs[s.absL].items).some(([id]) => doneSets((s.ex || {})[id]).length); }
  /* кардио: s.cd — решение на день (1/0), S.noCardio — не показывать по умолчанию. Записанное не прячем */
  const cardioData = s => ((s && s.cardio) || []).some(c => num(c.km) || num(c.min) || num(c.rounds));
  const cardioOn = s => s && s.cd != null ? !!s.cd : cardioData(s) || !S.noCardio;
  function absCountWeek(d) { const m = monday(d); return sessDates().filter(x => x >= m && x < d && absDone(S.sessions[x])).length; }
  function absDue(d) { const s = S.sessions[d]; if (s && s.absForce != null) return s.absForce; if (absDone(s)) return true; return absCountWeek(d) < 2; }

  const hm = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? h + " ч" + (r ? " " + r + " мин" : "") : r + " мин"; };
  function tennisWeek(m) { const sun = addDays(m, 6); let n = 0, min = 0; Object.entries(S.tennis).forEach(([d, a]) => { if (d >= m && d <= sun) a.forEach(x => { n++; min += +x.min || 0; }); }); return { n, min }; }
  let tnPick = { d: "", v: null };
  const tnVal = () => tnPick.d === cur ? tnPick.v : null;
  const tnOk = v => v != null && v >= 1 && v <= 600;
  function renderTennis() {
    const a = S.tennis[cur] || [], wk = tennisWeek(monday(cur)), v = tnVal();
    $("#tennis").innerHTML = `<div class="row between"><h3>🎾 Теннис</h3><span class="muted small">${cur === today ? "сегодня" : nice(cur)}</span></div>
      ${a.length ? `<div class="tn-list">${a.map((x, i) => `<div class="tn-item"><b>${hm(x.min)}</b><button class="tn-del" data-tdel="${i}" aria-label="Удалить">✕</button></div>`).join("")}</div>` : `<p class="muted small">Сыграл — выбери, сколько длилось, и нажми «Записать».</p>`}
      <div class="tn-quick">${[30, 45, 60, 90, 120].map(m => `<button class="btn ghost small" data-tmin="${m}">${hm(m)}</button>`).join("")}</div>
      <div class="fld-row"><label class="fld">Или своё время, мин<input type="number" inputmode="numeric" id="tnMin" placeholder="например 75" min="1" max="600" value="${v == null ? "" : v}"></label><button class="btn small" id="tnAdd"></button></div>
      <div class="muted small tn-wk">За эту неделю: ${wk.n ? `${wk.n} ${plural(wk.n, "раз", "раза", "раз")} · ${hm(wk.min)}` : "пока не играл"}</div>`;
    paintTennis();
  }
  function paintTennis() {
    const v = tnVal();
    $$("#tennis [data-tmin]").forEach(b => { const on = +b.dataset.tmin === v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    $("#tnAdd").textContent = tnOk(v) ? "Записать " + hm(v) : "Записать"; $("#tnAdd").classList.toggle("dim", !tnOk(v));
  }
  function setTennis(v, from) { tnPick = { d: cur, v }; if (from !== "input") $("#tnMin").value = v == null ? "" : v; paintTennis(); }
  function addTennis() {
    const v = tnVal();
    if (!tnOk(v)) { toast(v == null ? "Сначала выбери время: 30 мин, 1 ч… или впиши своё" : "Время должно быть от 1 до 600 минут"); return; }
    (S.tennis[cur] = S.tennis[cur] || []).push({ min: v }); tnPick = { d: "", v: null }; save(); renderTennis(); heroStats(); toast("🎾 Записал теннис: " + hm(v));
    fx($("#tennis .tn-item:last-child"), "pop");
  }
  $("#tennis").addEventListener("input", e => { if (e.target.id !== "tnMin") return; const v = num(e.target.value); setTennis(v == null ? null : Math.round(v), "input"); });
  $("#tennis").addEventListener("click", e => {
    const q = e.target.closest("[data-tmin]"); if (q) { const m = +q.dataset.tmin; setTennis(tnVal() === m ? null : m); fx(q, "pop"); return; }
    if (e.target.closest("#tnAdd")) { addTennis(); return; }
    const del = e.target.closest("[data-tdel]");
    if (del) { const a = S.tennis[cur] || []; a.splice(+del.dataset.tdel, 1); if (!a.length) delete S.tennis[cur]; save(); renderTennis(); toast("Удалил"); }
  });
  $("#tennis").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "tnMin") addTennis(); });
  function renderToday() {
    $("#wDate").value = cur; renderTennis();
    const s = S.sessions[cur], ph = phaseOf(cur), pl = plannedFor(cur);
    const w = s ? s.w : pl.w, lt = light(cur);
    const rest = !s && cur < pl.due && !forceTrain[cur];
    $$("#wPick button").forEach(b => b.classList.toggle("on", !rest && b.dataset.w === w));
    $("#todayKicker").textContent = `${WD[parse(cur).getDay()]}, ${nice(cur)}${cur === today ? " · сегодня" : ""}`;
    $("#todayTitle").textContent = rest ? "День отдыха" : `Тренировка ${w}`;
    $("#todayTags").innerHTML = `<span class="tag ph">Этап ${ph.id} · ${ph.name}</span><span class="tag">неделя ${weekOf(cur)}</span>` +
      (DELOAD.includes(effWeek(cur)) ? `<span class="tag dl">разгрузка −30%</span>` : "") + (s && s.done ? `<span class="tag ok">✓ закрыта</span>` : "");
    const W = $("#workout");
    if (rest) { W.innerHTML = restView(pl, ph); return; }

    const late = !s && cur > pl.due ? `<div class="note-card">Тренировка ${w} была по плану ${rel(pl.due)} — ничего, продолжаем с неё. Следующая сдвинется сама.</div>` : "";
    const list = mainList(s, ph, w);
    const warm = warmList(ph);
    const strs = strCore(ph);
    const sd = S.stretch[cur] || {};
    const cardio = (s && s.cardio && s.cardio.length) ? s.cardio : [{ type: "run", km: "", min: "" }];
    const due = absDue(cur), AB = absItems(s, ph), L = AB.L, lvl = AB.lvl;
    const g = GOALS[S.profile.goal] || GOALS.cut;
    let n = 0;
    W.innerHTML = late + checkCard(lt) + `
      <div class="block">
        <div class="bh"><span class="bn">${++n}</span><h3>Разминка и ротаторы</h3><span class="bc">${warm.filter(x => s && s.warm && s.warm[x[0]]).length}/${warm.length}</span></div>
        <div class="checks">${warm.map(x => howItem("warm", x[0], x[1], x[2], s && s.warm && s.warm[x[0]])).join("") || `<p class="muted small">Разминка пустая. Добавь упражнения кнопкой ниже.</p>`}</div>
        <button class="btn ghost full addex" id="editWarm">Изменить разминку</button>
      </div>
      <div class="block">
        <div class="bh"><span class="bn">${++n}</span><h3>Основная часть</h3><span class="bc" id="exCount"></span></div>
        <div class="exlist">${list.map((x, k) => exCard(x.it, k, s, ph, lt, "main", x.orig)).join("")}</div>
        <button class="btn ghost full addex" id="addEx">+ Добавить упражнение</button>
        ${due ? "" : `<button class="btn ghost small" data-abs="1">+ пресс сегодня</button><span class="muted small"> пресс уже был ${absCountWeek(cur)} раза на этой неделе</span>`}
      </div>
      ${due ? `<div class="block abs">
        <div class="bh"><span class="bn">${++n}</span><h3>Пресс · ${esc(AB.own ? "свой набор" : lvl.n)}</h3><button class="x-btn" data-abs="0" aria-label="Убрать пресс">убрать</button></div>
        <p class="muted small">8–10 минут, отдых ${restFor("", "abs")} с. ${absCountWeek(cur) + 1}-й раз из 2 на этой неделе. ${AB.own ? "Свой набор: уровни программы на паузе." : "Два раза подряд закроешь всё — откроется следующий уровень."}</p>
        <div class="exlist">${AB.items.map((it, k) => exCard(it, k, s, ph, lt, "abs", it[0], L)).join("") || `<p class="muted small">Набор пустой. Добавь упражнения кнопкой ниже.</p>`}</div>
        <button class="btn ghost full addex" id="absAdd">+ Добавить упражнение в пресс</button>
        ${AB.own ? `<button class="btn ghost small" id="absReset" style="margin-top:10px">↺ пресс как в программе</button>` : ""}
      </div>` : ""}
      ${!cardioOn(s) ? `<button class="btn ghost full cd-add" id="cdOn">+ Кардио сегодня</button>` : `<div class="block" id="cdBlock">
        <div class="bh"><span class="bn">${++n}</span><h3>Кардио</h3><button class="x-btn" id="cdOff" aria-label="Убрать кардио">убрать</button></div>
        <p class="plan-cardio">🎯 ${esc(ph.cardio[w])}${S.profile.goal === "cut" ? `<br><span class="muted">Сушка: если есть силы — +10 мин ходьбы в гору. Плюс ${int(g.steps)} шагов за день.</span>` : ""}</p>
        <div id="cardioRows">${cardio.map((c, i) => cardioRow(c, i)).join("")}</div>
        <button class="btn ghost small" id="addCardio">+ ещё кардио</button>
        ${S.noCardio ? `<button class="btn ghost small" id="cdAlways">показывать всегда</button>` : ""}
      </div>`}
      <div class="block">
        <div class="bh"><span class="bn">${++n}</span><h3>Растяжка · 5 минут</h3><span class="bc">${strs.filter(x => sd[x[0]]).length}/${strs.length}</span></div>
        <div class="checks">${strs.map(x => howItem("str", x[0], x[1], x[2], sd[x[0]])).join("") || `<p class="muted small">Растяжка пустая. Добавь упражнения кнопкой ниже.</p>`}</div>
        <button class="btn ghost full addex" id="editStr">Изменить растяжку</button>
      </div>
      <div class="block">
        <div class="bh"><span class="bn">${++n}</span><h3>Итог</h3></div>
        <label class="lbl">Плечо на следующее утро (заполни завтра)</label>
        <div class="painrow" data-morning="1">${painChips(s && s.morning)}</div>
        <textarea id="note" rows="2" placeholder="Заметка: сон, самочувствие, что тянуло…">${esc((s && s.note) || "")}</textarea>
        <button class="big-btn ${s && s.done ? "is-done" : ""}" id="finish">${s && s.done ? "✓ Тренировка закрыта" : "Закрыть тренировку"}</button>
      </div>`;
    exCount();
  }

  function restView(pl, ph) {
    const strs = strCore(ph), sd = S.stretch[cur] || {};
    const fs = foodSum(cur), t = targets(), st = +S.steps[cur] || 0, g = GOALS[S.profile.goal] || GOALS.cut;
    return `<div class="card glow next">
        <div class="kicker">Следующая тренировка</div>
        <div class="next-w">${pl.w}</div>
        <div class="next-when">${rel(pl.due)}${pl.last ? ` · прошлая была ${rel(pl.last)}` : ""}</div>
        <p class="muted">Мышцы растут в отдыхе. Сегодня: растяжка 5 минут, шаги и еда в норме.</p>
        <button class="btn" id="trainAnyway">Всё равно тренироваться сегодня</button>
      </div>
      <div class="kpis">
        <div class="kpi"><b>${int(fs.k)}</b><span>из ${int(t.kcal)} ккал</span></div>
        <div class="kpi"><b>${int(fs.p)}</b><span>из ${t.p} г белка</span></div>
        <div class="kpi"><b>${int(st)}</b><span>из ${int(g.steps)} шагов</span></div>
      </div>
      <div class="block">
        <div class="bh"><span class="bn">↺</span><h3>Растяжка · 5 минут</h3><span class="bc">${strs.filter(x => sd[x[0]]).length}/${strs.length}</span></div>
        <div class="checks">${strs.map(x => howItem("str", x[0], x[1], x[2], sd[x[0]])).join("") || `<p class="muted small">Растяжка пустая. Добавь упражнения кнопкой ниже.</p>`}</div>
        <button class="btn ghost full addex" id="editStr">Изменить растяжку</button>
      </div>`;
  }

  function checkCard(lt) {
    const c = S.check[cur] || {};
    const verdict = { g: "Зелёный: работаем по плану, веса растут.", y: "Жёлтый: всё, что грузит плечо, — без прибавки.", r: "Красный: на плечо −30% и только без боли, ноги по плану. Два красных подряд — к хирургу." }[lt] || "Отметь боль в покое — от этого зависят веса сегодня.";
    return `<div class="block check l-${lt || "n"}">
      <div class="bh"><span class="bn lamp"></span><h3>Плечо перед тренировкой</h3></div>
      <label class="lbl">Боль в покое прямо сейчас</label>
      <div class="painrow" data-ck="rest">${painChips(c.rest)}</div>
      <div class="yn">
        <button data-ck="night" class="${c.night ? "on" : ""}">Ночью ныло</button>
        <button data-ck="press" class="${c.press ? "on" : ""}">Верх плеча болит при нажатии</button>
      </div>
      <label class="lbl mt">Сколько спал</label>
      <div class="sleeprow">${[4, 5, 6, 7, 8, 9].map(h => `<button data-sleep="${h}" class="${c.sleep === h ? "on" : ""} ${h < 6 ? "lo" : ""}">${h === 4 ? "≤4" : h === 9 ? "9+" : h} ч</button>`).join("")}</div>
      <div class="verdict">${verdict}${c.sleep != null && c.sleep < 6 ? " Сон меньше 6 часов — сегодня без прибавок, просто качественно отработай." : ""}</div>
    </div>`;
  }

  function exCard(it, k, s, ph, lt, ctx, orig, lvl) {
    const [id, sets, reps] = it, ex = P.EX[id];
    const e = (s && s.ex && s.ex[id]) || {};
    const sg = suggest(id, it, cur, ph, lt);
    const isT = ex.t === "t", isW = ex.t === "w";
    /* e.n — сколько рабочих подходов сегодня (если меняли кнопками), e.wu — разминочные: лежат отдельно и в прогресс, тоннаж и рекорды не идут */
    const n = Math.max(1, e.n || sets), rmB = `<button class="srm" aria-label="Убрать подход">✕</button>`;
    const target = `${n} × ${reps}${isT ? " с" : ""}`;
    const mm = P.M[id] || {}, sideOk = isW && ctx === "main" && ["ch", "dl", "bi", "tri", "bk", "tr"].some(z => mm[z]), side = sideOk && !!S.sides[id];
    let rows = "", lastKg = null, lastKr = side ? lastRight(id, cur) : null;
    (e.wu || []).forEach((x, i) => {
      x = x || {};
      rows += `<div class="set wu ${x.done ? "on" : ""}" data-w="${i}">
        <span class="si">Р</span>
        ${isW ? `<label class="in"><input type="number" inputmode="decimal" step="0.5" class="kg" value="${x.kg != null ? x.kg : ""}"><em>кг</em></label>` : `<span class="in ghostin">${isT ? "время" : "свой вес"}</span>`}
        <label class="in"><input type="number" inputmode="numeric" class="r" value="${x.r != null ? x.r : ""}"><em>${isT ? "с" : "повт"}</em></label>
        <button class="tick" aria-label="Разминочный подход ${i + 1} сделан"></button>${rmB}
      </div>`;
    });
    for (let i = 0; i < n; i++) {
      const x = (e.sets || [])[i] || {};
      if (x.kg != null) lastKg = x.kg;
      const kgVal = x.kg != null ? x.kg : (isW ? (lastKg != null ? lastKg : sg.v || "") : "");
      const rVal = x.r != null ? x.r : (isW ? reps : sg.v);
      rows += `<div class="set ${x.done ? "on" : ""}" data-i="${i}">
        <span class="si">${i + 1}</span>
        ${isW ? `<label class="in"><input type="number" inputmode="decimal" step="0.5" class="kg" value="${kgVal}"><em>кг</em></label>` : `<span class="in ghostin">${isT ? "время" : "свой вес"}</span>`}
        <label class="in"><input type="number" inputmode="numeric" class="r" value="${rVal}"><em>${isT ? "с" : "повт"}</em></label>
        <button class="tick" aria-label="Подход ${i + 1} сделан"></button>${rmB}
        ${side ? (() => { if (x.kr != null) lastKr = x.kr; return `<span class="si sr">П</span><label class="in arm"><input type="number" inputmode="decimal" step="0.5" class="kgr" value="${x.kr != null ? x.kr : lastKr != null ? lastKr : ""}" placeholder="—" aria-label="Правая, кг"><em>кг</em></label><label class="in arm"><input type="number" inputmode="numeric" class="rr" value="${x.rr != null ? x.rr : ""}" placeholder="—" aria-label="Правая, повторы"><em>повт</em></label><span class="sr-t">правая</span>`; })() : ""}
        <div class="feel">${FEELS.map(([f, em, t]) => `<button data-f="${f}" class="${x.f === f ? "on" : ""}">${em} ${t}</button>`).join("")}</div>
      </div>`;
    }
    const doneN = doneSets(e).length, how = (window.HOW || {})[id];
    const alts = ctx === "main" ? (P.ALT[orig] || []) : [];
    const arrow = sg.dir > 0 ? `<i class="up">▲</i>` : sg.dir < 0 ? `<i class="dn">▼</i>` : "";
    return `<div class="ex ${doneN >= n ? "complete" : ""}" data-id="${id}" data-sets="${n}" data-reps="${reps}" data-ctx="${ctx}" data-orig="${orig}" ${lvl != null ? `data-lvl="${lvl}"` : ""}>
      <div class="exh">
        <div class="exn"><b>${esc(ex.n)}</b>${ex.sh ? `<span class="shb">плечо</span>` : ""}${s && s.swap && s.swap[orig] ? `<span class="swb">замена</span>` : ""}
          <div class="exm"><span class="tgt">${target}</span><span class="sug">${arrow}${isW ? (sg.v ? `${nf(sg.v)} ${sg.unit}` : "вес?") : `${sg.v} ${sg.unit}`}</span></div>
          <div class="why">${esc(isW && !sg.v ? "впиши рабочий вес — дальше сайт поведёт сам" : sg.why)}</div></div>
        <div class="exb">${how ? `<button class="info" data-how="1" aria-label="Как делать">?</button>` : ex.cue ? `<button class="info" aria-label="Подсказка">i</button>` : ""}${ctx === "main" ? `<button class="swap" aria-label="Заменить">⇄</button><button class="exrm" aria-label="Убрать упражнение">✕</button>` : ctx === "abs" ? `<button class="exrm" aria-label="Убрать из пресса">✕</button>` : ""}</div>
      </div>
      <div class="cue">${how ? howBody(how) : esc(ex.cue)}</div>
      ${side ? `<div class="side-h">Верхняя строка — левая рука, строка «П» — правая.</div>` : ""}
      <div class="sets">${rows}</div>
      <div class="setbar"><button data-sa="w">+ разминочный</button><button data-sa="s">+ подход</button><button data-sa="x">− убрать</button></div>
      ${sideOk ? `<button class="sidebtn ${side ? "on" : ""}" data-side="1">${side ? "✓ Правая рука отдельно" : "Правая рука отдельно"}</button>` : ""}
      <div class="painline"><span>Боль в плече</span><div class="painrow">${painChips(e.pain)}</div></div>
    </div>`;
  }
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
  function howItem(kind, id, name, dose, on) {
    const h = (window.HOW || {})[id.replace(/^ex:/, "")];
    return `<div class="witem">${chk(kind, id, name, dose, on)}${h ? `<button class="qbtn" aria-label="Как делать">?</button><div class="howbox">${howBody(h)}</div>` : ""}</div>`;
  }
  const painChips = v => Array.from({ length: 11 }, (_, n) => `<button class="pc p${painCls(n)} ${v === n ? "on" : ""}" data-p="${n}">${n}</button>`).join("");
  const chk = (kind, id, name, dose, on) => `<label class="task ${on ? "on" : ""}" data-kind="${kind}" data-id="${id}"><input type="checkbox" ${on ? "checked" : ""}><span class="box"></span><span class="t"><b>${esc(name)}</b> <span class="dose">${esc(dose)}</span></span></label>`;
  function cardioRow(c, i) {
    const t = P.cardioTypes.find(x => x[0] === c.type) || P.cardioTypes[0];
    const pace = (num(c.km) && num(c.min)) ? (num(c.min) / num(c.km)) : null;
    return `<div class="crow" data-i="${i}">
      <select class="ct">${P.cardioTypes.map(x => `<option value="${x[0]}" ${x[0] === c.type ? "selected" : ""}>${x[1]}</option>`).join("")}</select>
      ${t[2] ? `<label class="in"><input type="number" inputmode="decimal" step="0.1" class="km" value="${c.km || ""}" placeholder="0"><em>км</em></label>` : `<label class="in"><input type="number" inputmode="numeric" class="rounds" value="${c.rounds || ""}" placeholder="0"><em>раундов</em></label>`}
      <label class="in"><input type="number" inputmode="decimal" class="min" value="${c.min || ""}" placeholder="0"><em>мин</em></label>
      <span class="pace">${pace ? paceStr(pace) + " /км" : ""}</span>
    </div>`;
  }
  const paceStr = p => { const m = Math.floor(p), s = Math.round((p - m) * 60); return `${m}:${String(s === 60 ? 0 : s).padStart(2, "0")}`; };
  function exCount() {
    const cards = $$('#workout .ex[data-ctx="main"]'); const d = cards.filter(c => c.classList.contains("complete")).length;
    const el = $("#exCount"); if (el) el.textContent = `${d}/${cards.length}`;
  }

  /* ---------- PR ---------- */
  function checkPR(id, x, undo) {
    const ex = P.EX[id];
    const val = z => ex.t === "w" ? (z.kg && z.r ? z.kg * (1 + z.r / 30) : 0) : (z.r || 0);
    if (undo) { S.prs = S.prs.filter(p => !(p.d === cur && p.id === id && p.kg === x.kg && p.r === x.r)); return; }
    const cand = val(x); if (!cand) return;
    let prior = 0;
    sessDates().forEach(d => { const e = (S.sessions[d].ex || {})[id]; if (e) (e.sets || []).forEach(z => { if (z && z.done && z !== x) prior = Math.max(prior, val(z)); }); });
    if (prior > 0 && cand > prior + 1e-9) {
      S.prs = S.prs.filter(p => !(p.d === cur && p.id === id));
      S.prs.push({ d: cur, id, kg: x.kg, r: x.r });
      toast(`🏆 <b>Рекорд!</b> ${esc(ex.n)} — ${ex.t === "w" ? nf(x.kg) + " × " + x.r : x.r + (ex.t === "t" ? " с" : " повт.")}`);
      confetti(50);
    }
  }

  /* ---------- rest timer ---------- */
  const TM = { end: 0, total: 0, t: null }; let AC = null;
  function beep() {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume && AC.resume();
      [0, .22, .44].forEach((d, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = i === 2 ? 1320 : 880; o.connect(g); g.connect(AC.destination); g.gain.setValueAtTime(.0001, AC.currentTime + d); g.gain.exponentialRampToValueAtTime(.3, AC.currentTime + d + .02); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d + .18); o.start(AC.currentTime + d); o.stop(AC.currentTime + d + .2); });
    } catch (e) {}
  }
  function startTimer(sec, label) {
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume && AC.resume(); } catch (e) {}
    TM.total = sec; TM.end = Date.now() + sec * 1000; $("#tmLbl").textContent = "отдых · " + label;
    const el = $("#timer"); el.classList.remove("done"); el.classList.add("on"); clearInterval(TM.t); tickT(); TM.t = setInterval(tickT, 250);
  }
  function tickT() {
    const left = Math.max(0, Math.ceil((TM.end - Date.now()) / 1000));
    $("#tmNum").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    const C = 2 * Math.PI * 19; const r = $("#tmRing"); r.style.strokeDasharray = C; r.style.strokeDashoffset = C * (1 - left / Math.max(1, TM.total));
    if (left <= 0) {
      clearInterval(TM.t); beep(); if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      $("#timer").classList.add("done"); $("#tmLbl").textContent = "погнали — следующий подход";
      setTimeout(() => { if (Date.now() >= TM.end) $("#timer").classList.remove("on"); }, 6000);
    }
  }
  $("#timer").addEventListener("click", e => {
    const b = e.target.closest("[data-tm]"); if (!b) return;
    if (b.dataset.tm === "x") { clearInterval(TM.t); $("#timer").classList.remove("on"); return; }
    const now = Date.now(), el = $("#timer");
    if (el.classList.contains("done") || TM.end < now) TM.end = now;
    TM.end = Math.max(now, TM.end + +b.dataset.tm * 1000);
    TM.total = Math.max(TM.total, Math.ceil((TM.end - now) / 1000));
    if (TM.end > now) { el.classList.remove("done"); el.classList.add("on"); $("#tmLbl").textContent = "отдых"; clearInterval(TM.t); TM.t = setInterval(tickT, 250); }
    tickT();
  });

  /* ---------- workout events ---------- */
  const W = $("#workout");
  W.addEventListener("click", e => {
    const t = e.target;
    const qb = t.closest(".qbtn");
    if (qb) { const it = qb.closest(".witem"); it.classList.toggle("open"); qb.textContent = it.classList.contains("open") ? "×" : "?"; return; }
    const info = t.closest(".info");
    if (info) { const c = info.closest(".ex"); c.classList.toggle("open"); return; }
    const sw = t.closest(".swap");
    if (sw) { openSwap(sw.closest(".ex")); return; }
    const rmb = t.closest(".exrm");
    if (rmb) { const c = rmb.closest(".ex"); if (c.dataset.ctx === "abs") { absEdit(l => l.filter(x => x[0] !== c.dataset.id)); toast("Убрал из пресса"); return; } openRm(c); return; }
    if (t.id === "addEx") { openPick("add"); return; }
    if (t.id === "absAdd") { openPick("abs"); return; }
    if (t.id === "absReset") { absEdit(() => null); toast("Пресс снова по программе"); return; }
    if (t.id === "editWarm") { openWarm("warm"); return; }
    if (t.id === "editStr") { openWarm("str"); return; }
    if (t.id === "trainAnyway") { forceTrain[cur] = 1; renderToday(); return; }
    const ab = t.closest("[data-abs]");
    if (ab) { const s = sess(true); s.absForce = ab.dataset.abs === "1"; save(); renderToday(); return; }
    const sdb = t.closest("[data-side]");
    if (sdb) { const id = sdb.closest(".ex").dataset.id; if (S.sides[id]) delete S.sides[id]; else S.sides[id] = 1; save(); renderToday(); return; }
    const sa = t.closest("[data-sa]");
    if (sa) {
      const card = sa.closest(".ex"), id = card.dataset.id, a = sa.dataset.sa, ex = P.EX[id];
      if (a === "x") { const on = card.classList.toggle("rmode"); sa.textContent = on ? "отмена" : "− убрать"; if (on) toast("Нажми ✕ у подхода, который убрать"); return; }
      const s = sess(true), e2 = s.ex[id] = s.ex[id] || { sets: [] };
      if (a === "s") { const n = +card.dataset.sets; if (n >= 12) { toast("Больше 12 подходов не добавить"); return; } e2.n = n + 1; }
      else {
        const wu = e2.wu = e2.wu || []; if (wu.length >= 6) { toast("Больше 6 разминочных не добавить"); return; }
        /* 40% → 60% → 80% от рабочего веса, как было в разминке */
        const k = Math.min(wu.length, 2), kgEl = $(".set:not(.wu) .kg", card), top = kgEl ? num(kgEl.value) : null, reps = +card.dataset.reps || 0;
        wu.push(ex.t === "w" ? { kg: top ? roundTo(top * [.4, .6, .8][k], ex.step >= 2.5 ? 2.5 : 1) : null, r: [10, 6, 3][k] } : { r: Math.max(1, Math.round(reps / 2)) });
      }
      save(); renderToday(); return;
    }
    const srm = t.closest(".srm");
    if (srm) {
      const card = srm.closest(".ex"), row = srm.closest(".set"), id = card.dataset.id, s = sess(true), e2 = s.ex[id] = s.ex[id] || { sets: [] };
      if (row.dataset.w != null) (e2.wu || []).splice(+row.dataset.w, 1);
      else {
        const n = +card.dataset.sets, i = +row.dataset.i;
        if (n <= 1) { toast(card.dataset.ctx === "main" ? "Это последний подход. Упражнение целиком убирается кнопкой ✕ вверху" : "Последний подход убрать нельзя"); return; }
        e2.sets = e2.sets || []; const x = e2.sets[i];
        if (x && x.done) checkPR(id, x, true);
        if (i < e2.sets.length) e2.sets.splice(i, 1);
        e2.n = n - 1;
      }
      save(); renderToday(); heroStats(); toast("Подход убран"); return;
    }
    const tick = t.closest(".tick");
    if (tick) {
      const card = tick.closest(".ex"), row = tick.closest(".set"), id = card.dataset.id, i = +row.dataset.i, sets = +card.dataset.sets;
      const s = sess(true); s.ph = phaseOf(cur).id;
      if (card.dataset.ctx === "abs" && s.absL == null) { s.absL = +card.dataset.lvl; if (S.absCust) s.absIt = S.absCust.map(x => x.slice()); }
      const e2 = s.ex[id] = s.ex[id] || { sets: [] };
      if (row.dataset.w != null) {
        const wu = e2.wu = e2.wu || [], z = wu[+row.dataset.w] = wu[+row.dataset.w] || {};
        z.done = !z.done; const k2 = $(".kg", row); if (k2) z.kg = num(k2.value); z.r = num($(".r", row).value);
        row.classList.toggle("on", z.done); row.classList.toggle("just", z.done);
        if (z.done && navigator.vibrate) navigator.vibrate(15);
        save(); return;
      }
      const x = e2.sets[i] = e2.sets[i] || {};
      x.done = !x.done;
      const kg = $(".kg", row); if (kg) x.kg = num(kg.value);
      x.r = num($(".r", row).value);
      const kr = $(".kgr", row), rr = $(".rr", row); if (kr && kr.value !== "") x.kr = num(kr.value); if (rr && rr.value !== "") x.rr = num(rr.value);
      row.classList.toggle("on", x.done); row.classList.toggle("just", x.done);
      if (x.done) {
        if (navigator.vibrate) navigator.vibrate(15);
        checkPR(id, x);
        const left = sets - doneSets(e2).length;
        startTimer(restFor(id, card.dataset.ctx), left > 0 ? P.EX[id].n : "дальше следующее упражнение");
      } else checkPR(id, x, true);
      const dn = doneSets(e2).length;
      const was = card.classList.contains("complete"); card.classList.toggle("complete", dn >= sets);
      if (!was && dn >= sets) { card.classList.remove("sweep"); card.offsetWidth; card.classList.add("sweep"); }
      if (x.done && dn >= sets && e2.pain == null && P.EX[id].sh) toast("Отметь боль в плече для этого упражнения");
      save(); exCount(); heroStats(); return;
    }
    const fb = t.closest(".feel button");
    if (fb) {
      const card = fb.closest(".ex"), row = fb.closest(".set"), id = card.dataset.id, i = +row.dataset.i, s = sess(true);
      const e2 = s.ex[id] = s.ex[id] || { sets: [] }, x = e2.sets[i] = e2.sets[i] || {};
      const f = +fb.dataset.f; x.f = x.f === f ? null : f;
      $$("button", fb.parentNode).forEach(b => b.classList.toggle("on", +b.dataset.f === x.f)); save(); return;
    }
    const yn = t.closest(".yn [data-ck]");
    if (yn) { const c = S.check[cur] = S.check[cur] || {}; c[yn.dataset.ck] = c[yn.dataset.ck] ? 0 : 1; save(); renderToday(); heroStats(); return; }
    const slb = t.closest("[data-sleep]");
    if (slb) { const c = S.check[cur] = S.check[cur] || {}; const h = +slb.dataset.sleep; c.sleep = c.sleep === h ? null : h; save(); renderToday(); heroStats(); return; }
    const pc = t.closest(".pc");
    if (pc) {
      const v = +pc.dataset.p, rowEl = pc.closest(".painrow");
      if (rowEl.dataset.ck) { const c = S.check[cur] = S.check[cur] || {}; c.rest = c.rest === v ? null : v; save(); renderToday(); return; }
      const s = sess(true);
      if (rowEl.dataset.morning) { s.morning = s.morning === v ? null : v; $$(".pc", rowEl).forEach(b => b.classList.toggle("on", +b.dataset.p === s.morning)); save(); return; }
      const id = pc.closest(".ex").dataset.id; const e2 = s.ex[id] = s.ex[id] || { sets: [] };
      e2.pain = e2.pain === v ? null : v;
      if (e2.pain >= 5) toast("Красная зона: на сегодня это упражнение стоп. Дальше −20%");
      else if (e2.pain >= 3) toast("Жёлтая зона: вес в следующий раз тот же");
      $$(".pc", rowEl).forEach(b => b.classList.toggle("on", +b.dataset.p === e2.pain)); save(); return;
    }
    if (t.id === "cdOff") { $("#cdNote").textContent = cardioData(S.sessions[cur]) ? "То, что ты записал в кардио за этот день, сотрётся." : "Вернуть можно в любой момент кнопкой «+ Кардио сегодня»."; $("#cdDlg").showModal(); return; }
    if (t.id === "cdOn") { sess(true).cd = 1; save(); renderToday(); fx($("#cdBlock"), "grow"); return; }
    if (t.id === "cdAlways") { S.noCardio = false; save(); renderToday(); toast("Кардио снова в каждой тренировке"); return; }
    if (t.id === "addCardio") {
      const s = sess(true); if (!s.cardio.length) s.cardio.push({ type: "run" });
      s.cardio.push({ type: s.cardio.length === 1 ? "rope" : "row" }); save(); renderToday(); return;
    }
    if (t.id === "finish") {
      const s = sess(true); s.done = !s.done; s.ph = phaseOf(cur).id; s.note = $("#note").value;
      if (s.done) {
        const sets = Object.values(s.ex).reduce((a, e) => a + doneSets(e).length, 0);
        const ton = Object.entries(s.ex).reduce((a, [id, e]) => a + doneSets(e).reduce((b, x) => b + (x.kg || 0) * (x.r || 0) * (P.EX[id] && P.EX[id].pk ? 2 : 1), 0), 0);
        const prs = S.prs.filter(p => p.d === cur).length;
        const up = absLevelUp();
        save();
        showDone({ w: s.w, sets, ton, prs, up: up ? P.abs[S.absLevel].n : "", next: `${CYC[(CYC.indexOf(s.w) + 1) % 3]}, ${rel(addDays(cur, P.gap))}` });
      } else save();
      heroStats(); renderToday();
    }
  });
  W.addEventListener("change", e => {
    const t = e.target, s = () => sess(true);
    if (t.closest(".task")) {
      const l = t.closest(".task"), id = l.dataset.id;
      if (l.dataset.kind === "warm") { const x = s(); x.warm[id] = t.checked ? 1 : 0; }
      else { const d = S.stretch[cur] = S.stretch[cur] || {}; d[id] = t.checked ? 1 : 0; strMark(cur); }
      const k = l.dataset.kind; save(); renderToday(); fx($$(`#workout .task[data-kind="${k}"]`).find(x => x.dataset.id === id), "pop"); return;
    }
    if (t.closest(".set")) {
      const card = t.closest(".ex"), row = t.closest(".set"), id = card.dataset.id, i = +row.dataset.i, x = s();
      const e2 = x.ex[id] = x.ex[id] || { sets: [] };
      if (row.dataset.w != null) { const wu = e2.wu = e2.wu || [], z = wu[+row.dataset.w] = wu[+row.dataset.w] || {}; if (t.classList.contains("kg")) z.kg = num(t.value); else z.r = num(t.value); save(); return; }
      const st = e2.sets[i] = e2.sets[i] || {};
      if (t.classList.contains("kgr") || t.classList.contains("rr")) {
        const v = t.value === "" ? null : num(t.value);
        if (t.classList.contains("kgr")) { if (v == null) delete st.kr; else st.kr = v; $$(".set", card).forEach(r2 => { if (+r2.dataset.i > i && !r2.classList.contains("on")) { const k = $(".kgr", r2); if (k) k.value = t.value; } }); }
        else if (v == null) delete st.rr; else st.rr = v;
        save(); return;
      }
      if (t.classList.contains("kg")) st.kg = num(t.value); else st.r = num(t.value);
      // заполнить вес в следующих неотмеченных подходах
      if (t.classList.contains("kg")) $$(".set", card).forEach(r2 => { if (+r2.dataset.i > i && !r2.classList.contains("on")) { const k = $(".kg", r2); if (k) k.value = t.value; } });
      save(); return;
    }
    if (t.closest(".crow")) {
      const i = +t.closest(".crow").dataset.i, x = s();
      while (x.cardio.length <= i) x.cardio.push({ type: "run" });
      const c = x.cardio[i];
      if (t.classList.contains("ct")) { c.type = t.value; save(); renderToday(); return; }
      ["km", "min", "rounds"].forEach(k => { if (t.classList.contains(k)) c[k] = t.value; });
      save(); heroStats();
      const row = t.closest(".crow"), pace = (num(c.km) && num(c.min)) ? num(c.min) / num(c.km) : null;
      $(".pace", row).textContent = pace ? paceStr(pace) + " /км" : "";
      return;
    }
    if (t.id === "note") { const x = s(); x.note = t.value; save(); }
  });

  function absLevelUp() {
    const L = S.absLevel, lvl = P.abs[L], next = P.abs[L + 1]; if (!next || S.absCust) return false;
    if ((next.from || 1) > phaseOf(cur).id) return false;
    const ds = sessDates().filter(d => d <= cur && S.sessions[d].absL === L && !S.sessions[d].absIt && absDone(S.sessions[d])).slice(-2);
    if (ds.length < 2) return false;
    const ok = ds.every(d => lvl.items.every(([id, sets, reps]) => { const dn = doneSets(S.sessions[d].ex[id]); return dn.length >= sets && dn.every(x => (x.r || 0) >= +reps); }));
    if (ok) { S.absLevel = L + 1; return true; }
    return false;
  }

  /* ---------- swap ---------- */
  let swapCard = null;
  function openSwap(card) {
    swapCard = card; const orig = card.dataset.orig, s = S.sessions[cur];
    const curId = card.dataset.id, alts = P.ALT[orig] || [];
    $("#swapTitle").textContent = "Заменить: " + P.EX[orig].n;
    $("#swapSub").textContent = "Тренажёр занят или упражнение не идёт — выбери аналог. Вес сайт подберёт по истории замены.";
    $("#swapList").innerHTML = [orig, ...alts].filter((x, i, a) => a.indexOf(x) === i).map(id => {
      const h = history(id); const last = h[h.length - 1];
      return `<button class="swap-item ${id === curId ? "on" : ""}" data-sw="${id}"><b>${esc(P.EX[id].n)}</b><span>${id === orig ? "по программе" : last ? "было: " + (P.EX[id].t === "w" ? nf(Math.max(...last.done.map(x => x.kg || 0))) + " кг" : Math.max(...last.done.map(x => x.r || 0))) : "ещё не делал"}${P.EX[id].sh ? " · плечо" : ""}</span></button>`;
    }).join("");
    $("#swapList").insertAdjacentHTML("beforeend", `<button class="swap-item any" data-any="1"><b>🔍 Любое другое упражнение</b><span>поиск по всей базе</span></button>`);
    $("#swapDlg").showModal();
  }
  $("#swapList").addEventListener("click", e => {
    if (e.target.closest("[data-any]")) { $("#swapDlg").close(); openPick("swap"); return; }
    const b = e.target.closest("[data-sw]"); if (!b || !swapCard) return;
    const s = sess(true), orig = swapCard.dataset.orig; s.swap = s.swap || {};
    if (b.dataset.sw === orig) delete s.swap[orig]; else s.swap[orig] = b.dataset.sw;
    save(); $("#swapDlg").close(); renderToday(); toast("Заменено");
  });
  $("#swapClose").addEventListener("click", () => $("#swapDlg").close());

  /* ---------- add / remove exercises ---------- */
  let pickMode = "add", pickGroup = "all", pickSel = null, rmCard = null;
  const normTxt = t => String(t || "").toLowerCase().replace(/ё/g, "е");
  const MW = { q: "квадрицепс бедро ноги", gl: "ягодицы", hm: "бицепс бедра задняя поверхность", ca: "икры голень", lb: "поясница спина", ch: "грудь", dl: "дельты плечи", bi: "бицепс руки", tri: "трицепс руки", ab: "пресс кор", ob: "косые пресс", tr: "трапеция", bk: "широчайшие спина" };
  const ALIAS = { rear_fly: "задняя дельта", facepull: "задняя дельта ротаторы", rear_db: "задняя дельта", rear_cable: "задняя дельта", band_pa: "задняя дельта", lateral: "средняя дельта", lat_cable: "средняя дельта", lat_mach: "средняя дельта", lat_lean: "средняя дельта", front_raise: "передняя дельта", ext_rot: "ротаторы", int_rot: "ротаторы", ytw: "ротаторы", hammer: "брахиалис", calf: "икроножные", calf_s: "камбаловидная" };
  const HAY = {};
  const hay = id => HAY[id] || (HAY[id] = normTxt([P.EX[id].n, P.GROUPS[P.EX[id].g], ALIAS[id], ...Object.keys(P.M[id] || {}).map(k => MW[k])].join(" ")));
  function lastTop(id) { const h = history(id), l = h[h.length - 1]; if (!l) return ""; return P.EX[id].t === "w" ? "было " + nf(Math.max(...l.done.map(x => x.kg || 0))) + " кг" : "было " + Math.max(...l.done.map(x => x.r || 0)) + (P.EX[id].t === "t" ? " с" : " повт."); }
  function renderPick() {
    const q = normTxt($("#pkQ").value).split(/\s+/).filter(Boolean);
    const s = S.sessions[cur], ph = phaseOf(cur), w = s ? s.w : plannedFor(cur).w;
    const inList = new Set(pickMode === "warm" ? warmList(ph).map(x => x[0].replace(/^ex:/, "")) : pickMode === "abs" ? absItems(s, ph).items.map(x => x[0]) : mainList(s, ph, w).map(x => x.it[0]));
    const ids = Object.keys(P.EX).filter(id => {
      const ex = P.EX[id]; if (!ex.g || (ex.g === "warm" && pickMode !== "warm")) return false;
      if (pickGroup !== "all" && ex.g !== pickGroup) return false;
      const n = hay(id); return q.every(x => n.includes(x));
    }).sort((a, b) => (pickMode === "warm" ? (P.EX[b].g === "warm") - (P.EX[a].g === "warm") : 0) || (history(b).length > 0) - (history(a).length > 0) || P.EX[a].n.localeCompare(P.EX[b].n, "ru"));
    $("#pkList").innerHTML = ids.slice(0, 200).map(id => { const ex = P.EX[id], had = inList.has(id), lt = lastTop(id);
      return `<button class="pk-item ${pickSel === id ? "on" : ""} ${had ? "had" : ""}" data-pk="${id}"><b>${esc(ex.n)}</b><span>${P.GROUPS[ex.g] || "Разминка"}${ex.sh ? " · плечо" : ""}${lt ? " · " + lt : ""}${had ? (pickMode === "warm" ? " · уже в разминке" : pickMode === "abs" ? " · уже в прессе" : " · уже в тренировке") : ""}</span></button>`; }).join("") ||
      `<p class="muted small">Ничего не нашёл — попробуй другое слово.</p>`;
    $("#pkCnt").textContent = ids.length;
  }
  function openPick(mode) {
    pickMode = mode; pickSel = null; pickGroup = mode === "abs" && P.GROUPS.abs ? "abs" : "all"; $("#pkQ").value = "";
    const s = S.sessions[cur], w = s ? s.w : plannedFor(cur).w;
    $("#pkTitle").textContent = mode === "swap" ? "Заменить: " + P.EX[swapCard.dataset.orig].n : mode === "warm" ? "Добавить в разминку" : mode === "abs" ? "Добавить в пресс" : "Добавить упражнение";
    $("#pickDlg .pk-keep").hidden = mode === "warm" || mode === "abs"; $("#pkSets").value = mode === "warm" ? 2 : 3;
    $("#pkOpts").hidden = mode === "swap"; $("#pkKeepW").textContent = w;
    $("#pkGroups").innerHTML = [["all", "Все"], ...(mode === "warm" ? [["warm", "Разминка"]] : []), ...Object.entries(P.GROUPS)].map(([k, n]) => `<button data-g="${k}" class="${k === pickGroup ? "on" : ""}">${n}</button>`).join("");
    $("#pkGo").disabled = true; $("#pkGo").textContent = mode === "swap" ? "Заменить" : "Добавить";
    renderPick(); $("#pickDlg").showModal();
  }
  $("#pkQ").addEventListener("input", renderPick);
  $("#pkGroups").addEventListener("click", e => { const b = e.target.closest("[data-g]"); if (!b) return; pickGroup = b.dataset.g; $$("#pkGroups button").forEach(x => x.classList.toggle("on", x === b)); renderPick(); });
  $("#pkList").addEventListener("click", e => {
    const b = e.target.closest("[data-pk]"); if (!b) return; pickSel = b.dataset.pk;
    $$("#pkList .pk-item").forEach(x => x.classList.toggle("on", x === b));
    const ex = P.EX[pickSel]; $("#pkReps").value = ex.min ? 5 : ex.t === "t" ? 30 : ex.t === "b" ? 12 : 10; $("#pkSets").disabled = !!ex.min; $("#pkRepsU").textContent = ex.min ? "мин" : ex.t === "t" ? "сек" : "повт";
    $("#pkGo").disabled = false; $("#pkGo").textContent = (pickMode === "swap" ? "Заменить на: " : "Добавить: ") + ex.n;
  });
  $("#pkGo").addEventListener("click", () => {
    if (!pickSel) return;
    if (pickMode === "warm") {
      const id = "ex:" + pickSel, ex = P.EX[pickSel], c = S.wcfg, n = Math.max(1, Math.min(10, +$("#pkSets").value || 2)), k = Math.max(1, +$("#pkReps").value || 10);
      const dose = ex.min ? `${k} мин` : `${n} × ${k}${ex.t === "t" ? " с" : ""}`;
      c.add = c.add.filter(x => x[0] !== id); c.add.push([id, ex.n, dose]); delete c.off[id]; delete c.edit[id];
      save(); $("#pickDlg").close(); renderToday(); openWarm("warm"); toast("В разминке: " + esc(ex.n)); return;
    }
    if (pickMode === "abs") {
      const id = pickSel, n = Math.max(1, Math.min(10, +$("#pkSets").value || 3)), k = Math.max(1, +$("#pkReps").value || 10);
      $("#pickDlg").close(); absEdit(l => [...l.filter(x => x[0] !== id), [id, n, k]]); toast("В прессе: " + esc(P.EX[id].n));
      setTimeout(() => { const c = $(`#workout .ex[data-ctx="abs"][data-id="${id}"]`); if (c) { c.scrollIntoView({ behavior: "smooth", block: "center" }); fx(c, "grow"); } }, 60); return;
    }
    const s = sess(true), ph = phaseOf(cur);
    if (pickMode === "swap") { const orig = swapCard.dataset.orig; s.swap = s.swap || {}; if (pickSel === orig) delete s.swap[orig]; else s.swap[orig] = pickSel; save(); $("#pickDlg").close(); renderToday(); toast("Заменено"); return; }
    const sets = Math.max(1, Math.min(10, +$("#pkSets").value || 3)), reps = Math.max(1, +$("#pkReps").value || 10), it = [pickSel, sets, reps];
    if (s.rm) delete s.rm[pickSel];
    if ($("#pkKeep").checked) { const c = custOf(ph, s.w); delete c.rm[pickSel]; c.add = c.add.filter(x => x[0] !== pickSel); c.add.push(it); }
    else { s.add = (s.add || []).filter(x => x[0] !== pickSel); s.add.push(it); }
    save(); $("#pickDlg").close(); renderToday(); toast("Добавлено: " + esc(P.EX[pickSel].n));
    setTimeout(() => { const c = $(`#workout .ex[data-id="${pickSel}"]`); if (c) { c.scrollIntoView({ behavior: "smooth", block: "center" }); fx(c, "grow"); } }, 60);
  });
  $("#pkClose").addEventListener("click", () => { $("#pickDlg").close(); if (pickMode === "warm") openWarm("warm"); });

  /* ---------- warm-up editor ---------- */
  let warmOpen = null, wmMode = "warm";
  /* один редактор на два списка: разминка и минимум растяжки */
  const WM = {
    warm: {
      title: "Разминка", hint: "Нажми на упражнение, чтобы поменять название или подходы. Разминка одна для A, B и C.", pl: "2 × 15", poolLbl: "Убранные", lib: true,
      all: ph => warmAll(ph), list: ph => warmList(ph), pool: ph => warmAll(ph).filter(x => S.wcfg.off[x[0]]),
      off(id) { const c = S.wcfg; if (id.startsWith("my:") || id.startsWith("ex:")) { c.add = c.add.filter(x => x[0] !== id); delete c.edit[id]; c.ord = c.ord.filter(x => x !== id); } else c.off[id] = 1; },
      order(ids) { S.wcfg.ord = ids; }, edit(id, v) { S.wcfg.edit[id] = v; }, back(id) { delete S.wcfg.off[id]; },
      own(id) { S.wcfg.add.push([id, "Моё упражнение", "2 × 10"]); },
      reset() { S.wcfg = { off: {}, edit: {}, add: [], ord: [] }; return "Разминка снова как в программе"; }
    },
    str: {
      title: "Растяжка", hint: "Это минимум: он стоит после тренировки и на вкладке растяжки. Нажми на упражнение, чтобы поменять название или время.", pl: "2 × 30 с", poolLbl: "Дополнительно · нажми, чтобы добавить в минимум", lib: false,
      all: ph => strAll(ph), list: ph => strCore(ph), pool: ph => strExtra(ph),
      off(id) { const c = S.scfg; c.core = strCore(phaseOf(cur)).map(x => x[0]).filter(x => x !== id); if (id.startsWith("my:")) { c.add = c.add.filter(x => x[0] !== id); delete c.edit[id]; } },
      order(ids) { S.scfg.core = ids; }, edit(id, v) { S.scfg.edit[id] = v; }, back(id) { S.scfg.core = [...strCore(phaseOf(cur)).map(x => x[0]), id]; },
      own(id) { const c = S.scfg; c.core = [...strCore(phaseOf(cur)).map(x => x[0]), id]; c.add.push([id, "Моё упражнение", "2 × 30 с"]); },
      reset() { S.scfg = { core: null, edit: {}, add: [] }; return "Растяжка снова как в программе"; }
    }
  };
  function openWarm(mode) { wmMode = mode; warmOpen = null; const m = WM[mode]; $("#warmDlg h3").textContent = m.title; $("#warmDlg p").textContent = m.hint; $("#wmLib").hidden = !m.lib; renderWarm(); if (!$("#warmDlg").open) $("#warmDlg").showModal(); }
  function renderWarm() {
    const m = WM[wmMode], ph = phaseOf(cur), on = m.list(ph), off = m.pool(ph);
    $("#wmList").innerHTML = on.map((x, i) => `<div class="wm ${warmOpen === x[0] ? "open" : ""}" data-id="${esc(x[0])}">
        <div class="wm-r"><button class="wm-t" data-wm="open" aria-label="Изменить: ${esc(x[1])}"><b>${esc(x[1])}</b><span>${esc(x[2])}</span></button>
        <button class="wm-b" data-wm="up" ${i ? "" : "disabled"} aria-label="Выше">↑</button><button class="wm-b" data-wm="down" ${i < on.length - 1 ? "" : "disabled"} aria-label="Ниже">↓</button><button class="wm-b x" data-wm="off" aria-label="Убрать">✕</button></div>
        ${warmOpen === x[0] ? `<div class="wm-e"><label class="fld">Название<input data-f="0" maxlength="80" value="${esc(x[1])}"></label><label class="fld">Сколько<input data-f="1" maxlength="80" value="${esc(x[2])}" placeholder="${m.pl}"></label></div>` : ""}
      </div>`).join("") || `<p class="muted small">Пусто. Добавь ${m.lib ? "из базы или впиши своё" : "своё или верни из списка ниже"}.</p>`;
    $("#wmOff").innerHTML = off.length ? `<div class="sublbl">${m.poolLbl}</div>` + off.map(x => `<button class="wm-back" data-back="${esc(x[0])}">+ ${esc(x[1])}</button>`).join("") : "";
  }
  const warmSaved = () => { if (wmMode === "str") { strMark(cur); strMark(today); } save(); renderToday(); if (wmMode === "str") renders.str(); };
  $("#wmList").addEventListener("click", e => {
    const b = e.target.closest("[data-wm]"); if (!b) return;
    const id = b.closest(".wm").dataset.id, m = WM[wmMode], k = b.dataset.wm;
    if (k === "open") { warmOpen = warmOpen === id ? null : id; renderWarm(); return; }
    if (k === "off") m.off(id);
    else { const ids = m.list(phaseOf(cur)).map(x => x[0]), i = ids.indexOf(id), j = i + (k === "up" ? -1 : 1); if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; m.order(ids); }
    warmSaved(); renderWarm();
  });
  $("#wmList").addEventListener("input", e => {
    const f = e.target.dataset.f; if (f == null) return;
    const id = e.target.closest(".wm").dataset.id, m = WM[wmMode], x = m.all(phaseOf(cur)).find(y => y[0] === id); if (!x) return;
    const v = [x[1], x[2]]; v[+f] = e.target.value.trim(); if (!v[0]) return;
    m.edit(id, v); save();
    const t = e.target.closest(".wm").querySelector(".wm-t"); t.children[0].textContent = v[0]; t.children[1].textContent = v[1];
  });
  $("#wmOff").addEventListener("click", e => { const b = e.target.closest("[data-back]"); if (!b) return; WM[wmMode].back(b.dataset.back); warmSaved(); renderWarm(); });
  $("#wmLib").addEventListener("click", () => { $("#warmDlg").close(); openPick("warm"); });
  $("#wmOwn").addEventListener("click", () => {
    const id = "my:" + Date.now().toString(36); WM[wmMode].own(id); warmOpen = id; warmSaved(); renderWarm();
    const i = $("#wmList .wm.open input"); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); i.select(); }
  });
  $("#wmReset").addEventListener("click", () => { const t = WM[wmMode].reset(); warmOpen = null; warmSaved(); renderWarm(); toast(t); });
  $("#wmClose").addEventListener("click", () => { $("#warmDlg").close(); });
  $("#warmDlg").addEventListener("close", () => { renderToday(); if (wmMode === "str") renders.str(); });
  function openRm(card) {
    rmCard = card; const s = S.sessions[cur], w = s ? s.w : plannedFor(cur).w;
    $("#rmTitle").textContent = "Убрать: " + P.EX[card.dataset.id].n; $("#rmForeverW").textContent = w; $("#rmDlg").showModal();
  }
  $("#rmDlg").addEventListener("click", e => {
    const b = e.target.closest("[data-rm]"); if (!b) return;
    if (b.dataset.rm === "x") { $("#rmDlg").close(); return; }
    const s = sess(true), ph = phaseOf(cur), orig = rmCard.dataset.orig, id = rmCard.dataset.id;
    s.add = (s.add || []).filter(x => x[0] !== orig);
    if (b.dataset.rm === "all") { const c = custOf(ph, s.w); const was = c.add.length; c.add = c.add.filter(x => x[0] !== orig); if (c.add.length === was) c.rm[orig] = 1; }
    else { s.rm = s.rm || {}; s.rm[orig] = 1; }
    if (s.swap) delete s.swap[orig];
    save(); $("#rmDlg").close(); collapse($$("#workout .ex").find(x => x.dataset.orig === orig && x.dataset.ctx === "main"), renderToday); toast(b.dataset.rm === "all" ? `Убрал из тренировки ${s.w} насовсем` : "Убрал на сегодня");
  });
  $("#resetCust").addEventListener("click", () => {
    const s = S.sessions[cur], ph = phaseOf(cur), w = s ? s.w : plannedFor(cur).w;
    delete S.cust[custKey(ph, w)]; if (s) { delete s.rm; delete s.add; delete s.swap; } save(); $("#rmDlg").close(); renderToday(); toast(`Тренировка ${w} — как в программе`);
  });

  $("#cdDlg").addEventListener("click", e => {
    const b = e.target.closest("[data-cd]"); if (!b) return; $("#cdDlg").close(); if (b.dataset.cd === "x") return;
    const s = sess(true); s.cd = 0; s.cardio = []; if (b.dataset.cd === "all") S.noCardio = true;
    save(); heroStats(); collapse($("#cdBlock"), renderToday); toast(b.dataset.cd === "all" ? "Кардио больше не показываю" : "Сегодня без кардио");
  });

  /* ==================== FOOD ==================== */
  let fday = today;
  $("#fDate").value = fday;
  $("#fDate").addEventListener("change", e => { fday = e.target.value || today; renders.food(); fillUp("#t-food"); });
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
  const g1 = v => nf(Math.round(v * 10) / 10), bju = x => `Б ${int(x.p)} · Ж ${int(x.f)} · У ${int(x.c)}`;
  renders.food = function () {
    const t = targets(fday), sum = foodSum(fday), list = S.food[fday] || [], g = t.g;
    $("#foodTitle").textContent = fday === today ? "Сегодня" : `${WD[parse(fday).getDay()]}, ${nice(fday)}`;
    $$("#fGoal button").forEach(b => b.classList.toggle("on", b.dataset.g === S.profile.goal));
    $("#kcalRing").innerHTML = ring(sum.k / t.kcal, 150, 13, sum.k > t.kcal * 1.05 ? "over" : "r2", `<b>${int(sum.k)}</b><span>из ${int(t.kcal)} ккал</span>`);
    const bar = (lbl, v, max, cls) => `<div class="mb"><div class="mbh"><span>${lbl}</span><b>${int(v)} / ${int(max)} г</b></div><div class="bar ${cls}"><i style="width:${Math.min(100, v / max * 100)}%"></i></div></div>`;
    $("#macroBars").innerHTML = bar("Белки", sum.p, t.p, "p") + bar("Жиры", sum.f, t.f, "f") + bar("Углеводы", sum.c, t.c, "c");
    const R = { k: t.kcal - sum.k, p: t.p - sum.p, f: t.f - sum.f, c: t.c - sum.c }, old = list.some(x => x.f == null && x.c == null);
    $("#foodLeft").innerHTML = !list.length ? `Цель на день для «${g.n.toLowerCase()}»: <b>${int(t.kcal)} ккал</b> · белки <b>${t.p} г</b> · жиры <b>${t.f} г</b> · углеводы <b>${t.c} г</b>.` :
      R.k < -t.kcal * .05 ? `Перебор <b>${int(-R.k)} ккал</b>. Не страшно: смотрим среднее за неделю.` :
        R.k <= 50 && R.p <= 10 ? "Норма на сегодня закрыта 💪" :
          `Осталось <b>${int(Math.max(0, R.k))} ккал</b> · белки <b>${int(Math.max(0, R.p))} г</b> · жиры <b>${int(Math.max(0, R.f))} г</b> · углеводы <b>${int(Math.max(0, R.c))} г</b>`;
    let plan = "";
    if (list.length && R.k >= -t.kcal * .05 && !(R.k <= 50 && R.p <= 10)) {
      if (R.k < 110 && R.p > 10) plan = `<div class="fp-h">Чем добрать</div><div class="fp-n">Калорий почти не осталось, а белка не хватает ${int(R.p)} г. Самое лёгкое: протеин на воде или 100–150 г куриной грудки.</div>`;
      else { const pl = fillPlan(R); if (pl.out.length) plan = `<div class="fp-h">Чем добрать</div>` + pl.out.map(x => `<div class="fp"><span>${x.n}<em>${x.u === "г" ? `${x.q} г${x.hint ? ` · ${x.hint}` : ""}` : `${x.q} ${x.u === "шт" ? "шт" : plural(x.q, "порция", "порции", "порций")}`}</em></span><b>${int(x.k)} ккал</b><i>${bju(x)}</i></div>`).join("") +
        `<div class="fp-n">После этого останется около ${int(Math.max(0, pl.left.k))} ккал${pl.left.p > 12 ? ` и ${int(pl.left.p)} г белка` : ""}. Цифры средние, смотри по упаковке.</div>`; }
    }
    if (t.tn) plan += `<div class="fp-n">🎾 Теннис ${hm(t.tn.min)}: примерно ${int(t.tn.kcal)} ккал. ${t.up ? "Норма на этот день поднята на столько же." : "На сушке норму не поднимаю: пусть идёт в дефицит."}</div>`;
    $("#foodPlan").innerHTML = plan + (old ? `<div class="fp-n">В старых записях за этот день нет жиров и углеводов, поэтому эти полоски занижены.</div>` : "");
    $("#fList").innerHTML = list.map((x, i) => `<div class="li fd"><span>${esc(x.n || "Запись " + (i + 1))}<em>${x.f == null && x.c == null ? `Б ${int(x.p)}` : bju({ p: +x.p || 0, f: +x.f || 0, c: +x.c || 0 })}</em></span><b>${int(x.k)} ккал</b><button class="del" data-del="${i}" aria-label="Удалить">×</button></div>`).join("");
    $("#fSteps").value = S.steps[fday] || "";
    $("#stepsGoal").textContent = `цель ${int(g.steps)}`;
    $("#stepsBar").style.width = Math.min(100, (+S.steps[fday] || 0) / g.steps * 100) + "%";
    const wg = waterGoal(), wv = +S.water[fday] || 0, cups = Math.ceil(wg / 250);
    $("#waterGoal").textContent = `${int(wv)} / ${int(wg)} мл`;
    $("#water").innerHTML = Array.from({ length: cups }, (_, i) => `<i class="${i < Math.round(wv / 250) ? "on" : ""}"></i>`).join("");
    drawFoodWeek(targets()); renderDishes();
  };
  $("#t-food").addEventListener("click", e => {
    const b = e.target.closest("[data-wt]"); if (!b) return;
    S.water[fday] = Math.max(0, (+S.water[fday] || 0) + +b.dataset.wt); if (!S.water[fday]) delete S.water[fday];
    save(); renders.food(); if (+b.dataset.wt > 0 && S.water[fday] >= waterGoal() && S.water[fday] - +b.dataset.wt < waterGoal()) { confetti(40); toast("💧 Норма воды на сегодня"); }
  });

  /* ---------- мои блюда: всё, что записано с названием; тап добавляет на день ---------- */
  let dishEdit = false;
  function renderDishes() {
    if (!S.dishes.length) dishEdit = false;
    const a = S.dishes.map((x, i) => ({ x, i })).sort((p, q) => (q.x.u || 0) - (p.x.u || 0) || String(q.x.t || "").localeCompare(String(p.x.t || "")));
    $("#fDishes").innerHTML = !a.length ? "" : `<div class="row between"><span class="fp-h">Мои блюда</span><button class="dz-ed" data-dzed="1">${dishEdit ? "готово" : "убрать лишние"}</button></div>
      <div class="dz ${dishEdit ? "ed" : ""}">${a.map(({ x, i }) => `<button class="rchip" data-dish="${i}">${dishEdit ? "✕ " : ""}${esc(x.n)}<em>${int(x.k)} ккал</em></button>`).join("")}</div>
      <div class="fp-n">${dishEdit ? "Тап по блюду убирает его из списка. Записи за прошлые дни останутся." : "Тап по блюду сразу записывает его на этот день."}</div>`;
  }
  function keepDish(e) {
    if (!e.n) return; const key = e.n.toLowerCase(), d = S.dishes.find(x => String(x.n).toLowerCase() === key);
    if (d) { Object.assign(d, { k: e.k, p: e.p, f: e.f, c: e.c, t: today, u: (d.u || 0) + 1 }); return; }
    S.dishes.push({ n: e.n, k: e.k, p: e.p, f: e.f, c: e.c, t: today, u: 1 });
    if (S.dishes.length > 24) { const worst = S.dishes.slice(0, -1).sort((a, b) => (a.u || 0) - (b.u || 0) || String(a.t || "").localeCompare(String(b.t || "")))[0]; S.dishes.splice(S.dishes.indexOf(worst), 1); }
  }
  $("#fDishes").addEventListener("click", e => {
    if (e.target.closest("[data-dzed]")) { dishEdit = !dishEdit; renderDishes(); return; }
    const b = e.target.closest("[data-dish]"); if (!b) return; const x = S.dishes[+b.dataset.dish]; if (!x) return;
    if (dishEdit) { S.dishes.splice(+b.dataset.dish, 1); save(); renderDishes(); return; }
    (S.food[fday] = S.food[fday] || []).push({ n: x.n, k: +x.k || 0, p: +x.p || 0, f: +x.f || 0, c: +x.c || 0 }); x.u = (x.u || 0) + 1; x.t = today;
    save(); renders.food(); heroStats(); toast(`Записал: ${esc(x.n)} 🍽`);
  });

  /* ---------- запись еды: за порцию или на 100 г ---------- */
  let fMode = "t", fromPhoto = false;
  const FF = ["#fK", "#fP", "#fF", "#fC"];
  function setFMode(m) { fMode = m; $$("#fMode button").forEach(b => b.classList.toggle("on", b.dataset.fm === m)); $("#fWRow").hidden = m !== "h"; foodTotal(); }
  function foodForm() {
    const v = FF.map(id => num($(id).value)), w = num($("#fW").value), m = fMode === "h" ? (w || 0) / 100 : 1;
    const r1 = x => Math.round((x || 0) * m * 10) / 10;
    return { raw: v, w, k: Math.round((v[0] || 0) * m), p: r1(v[1]), f: r1(v[2]), c: r1(v[3]) };
  }
  function foodTotal() {
    const x = foodForm(), any = x.raw.some(v => v);
    $("#fTotal").innerHTML = fMode === "h" && any ? (x.w ? `Итого за ${g1(x.w)} г: <b>${int(x.k)} ккал</b> · ${bju(x)}` : "Впиши, сколько граммов съел — посчитаю итог.") : "";
  }
  $("#fMode").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setFMode(b.dataset.fm); });
  $("#fPhotoBtn").closest(".card").addEventListener("input", e => { if (e.target.matches("input[type=number]")) { e.target.classList.remove("miss"); foodTotal(); } });
  function clearFood() { [...FF, "#fW", "#fN"].forEach(id => { $(id).value = ""; $(id).classList.remove("miss"); }); foodTotal(); }
  $("#fAdd").addEventListener("click", () => {
    const x = foodForm(); let [k, p, f, c] = x.raw;
    const hole = fromPhoto && [...FF, "#fW"].map(id => $(id)).find(el => el.classList.contains("miss") && el.value.trim() === "" && (el.id !== "fW" || fMode === "h"));
    if (hole) { hole.focus(); toast("Заполни жёлтое поле. Если там ноль, впиши 0"); return; }
    if (!k && (p || f || c)) { $("#fK").value = Math.round(4 * (p || 0) + 9 * (f || 0) + 4 * (c || 0)); foodTotal(); toast("Калории посчитал по БЖУ — проверь и жми ещё раз"); return; }
    if (!k) { $("#fK").focus(); toast("Впиши калории"); return; }
    if (fMode === "h" && !x.w) { $("#fW").focus(); toast("Впиши, сколько граммов съел"); return; }
    if (x.k > 5000 || x.p > 400 || x.f > 400 || x.c > 800) { toast("Слишком большие цифры — проверь, нет ли опечатки"); return; }
    const rec = { n: $("#fN").value.trim().slice(0, 40), k: x.k, p: x.p, f: x.f, c: x.c };
    (S.food[fday] = S.food[fday] || []).push(rec); keepDish(rec);
    clearFood(); fromPhoto = false; $("#fScan").className = "fscan"; $("#fScan").textContent = SCAN0;
    save(); renders.food(); heroStats(); toast("Записал 🍽");
  });

  /* ---------- фото этикетки: текст читается прямо в телефоне, фото никуда не уходит ---------- */
  const SCAN0 = $("#fScan").textContent;
  const OCR = { src: "https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js", sri: "sha256-AAwn2c0N72Vfd7NscqOJwKsTeTqjHLTXqrVtCcCvvH4=", worker: null };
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
  async function ocrText(file, say) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("img")); i.src = url; });
      const sc = Math.min(1, 2200 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      if (!window.Tesseract) { say("Загружаю чтение текста, первый раз это до минуты…"); await new Promise((res, rej) => { const el = document.createElement("script"); el.src = OCR.src; el.integrity = OCR.sri; el.crossOrigin = "anonymous"; el.onload = res; el.onerror = () => { el.remove(); rej(new Error("net")); }; document.head.appendChild(el); }); }
      if (!OCR.worker) OCR.worker = await window.Tesseract.createWorker("rus", 1, { logger: m => { if (m.status === "recognizing text") say(`Читаю этикетку… ${Math.round((m.progress || 0) * 100)}%`); else if (/load/.test(m.status || "")) say("Загружаю чтение текста, первый раз это до минуты…"); } });
      say("Читаю этикетку…");
      const d = (await OCR.worker.recognize(c)).data; return { text: d.text, conf: d.confidence };
    } finally { URL.revokeObjectURL(url); }
  }
  function applyLabel(r) {
    const scan = $("#fScan"), nm = { k: "калории", p: "белки", f: "жиры", c: "углеводы" };
    if (!r.found) { if (fromPhoto) { clearFood(); fromPhoto = false; } scan.className = "fscan bad"; scan.textContent = "Не нашёл цифры на фото. Сними наклейку ближе, без бликов и так, чтобы строчки шли ровно, — или впиши цифры руками."; return; }
    clearFood(); fromPhoto = true; setFMode(r.per100 ? "h" : "t");
    if (r.k == null && r.p != null && r.f != null && r.c != null) { r.k = Math.round(4 * r.p + 9 * r.f + 4 * r.c); r.kCalc = 1; }
    [["#fK", "k"], ["#fP", "p"], ["#fF", "f"], ["#fC", "c"]].forEach(([id, key]) => { $(id).value = r[key] == null ? "" : r[key]; $(id).classList.toggle("miss", r[key] == null); });
    if (r.per100) { $("#fW").value = r.w || ""; $("#fW").classList.toggle("miss", !r.w); }
    $("#fN").value = r.n || "";
    const miss = ["k", "p", "f", "c"].filter(key => r[key] == null).map(key => nm[key]), odd = r.odd, shaky = r.conf != null && r.conf < 80;
    [r.fixed, r.guess].forEach(key => { if (key) $({ p: "#fP", f: "#fF", c: "#fC" }[key]).classList.add("miss"); });
    scan.className = "fscan " + (miss.length || odd || shaky || r.fixed || r.guess || (r.per100 && !r.w) ? "warn" : "ok");
    scan.textContent = `Прочитал ${r.per100 ? "на 100 г" : "за порцию"}. ` + (miss.length ? `Не разобрал: ${miss.join(", ")} — впиши сам. ` : "") + (r.kCalc ? "Калории посчитал по БЖУ. " : "") + (r.guess ? `Цифру «${nm[r.guess]}» не разобрал, посчитал по калориям: ${g1(r[r.guess])} — сверь. ` : "") +
      (r.fixed ? `Похоже, в цифре «${nm[r.fixed]}» потерялась запятая — поправил на ${g1(r[r.fixed])}, сверь. ` : "") + (odd ? "Калории не сходятся с БЖУ — сверь каждую цифру с наклейкой. " : shaky ? "Фото читается неуверенно — сверь каждую цифру с наклейкой. " : "") + (r.per100 && !r.w ? "Вес не нашёл — впиши, сколько граммов съел. " : "") + "Проверь цифры и жми «Записать».";
    foodTotal(); (r.per100 && !r.w ? $("#fW") : $("#fAdd")).scrollIntoView({ behavior: "smooth", block: "center" });
  }
  $("#fPhoto").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    const scan = $("#fScan"), btn = $("#fPhotoBtn"), say = t => { scan.className = "fscan run"; scan.textContent = t; };
    if (btn.classList.contains("busy")) return; btn.classList.add("busy");
    try { say("Открываю фото…"); const res = await ocrText(f, say), r = parseLabel(res.text); r.conf = res.conf; applyLabel(r); }
    catch (err) { scan.className = "fscan bad"; scan.textContent = err && err.message === "img" ? "Не смог открыть это фото. Попробуй снять ещё раз." : navigator.onLine === false || (err && err.message === "net") ? "Чтобы прочитать фото, нужен интернет. Или впиши цифры руками." : "Не получилось прочитать фото. Попробуй ещё раз или впиши цифры руками."; if (OCR.worker && !(err && err.message === "img")) { try { OCR.worker.terminate(); } catch (x) {} OCR.worker = null; } }
    finally { btn.classList.remove("busy"); }
  });
  $("#fList").addEventListener("click", e => { const b = e.target.closest("[data-del]"); if (!b) return; S.food[fday].splice(+b.dataset.del, 1); save(); renders.food(); heroStats(); });
  $("#fSteps").addEventListener("change", e => { const v = num(e.target.value); if (v) S.steps[fday] = v; else delete S.steps[fday]; save(); renders.food(); });
  function drawFoodWeek(t) {
    const svg = $("#foodChart"), Wd = Math.max(300, svg.clientWidth || 700), H = 190, L = 40, R = 10, T = 22, B = 24; svg.setAttribute("viewBox", `0 0 ${Wd} ${H}`);
    const days = Array.from({ length: 7 }, (_, i) => addDays(fday, i - 6)), vals = days.map(d => foodSum(d));
    const mx = Math.max(t.kcal * 1.25, ...vals.map(v => v.k)), bw = (Wd - L - R) / 7, Y = v => T + (1 - v / mx) * (H - T - B);
    let g = `<line x1="${L}" x2="${Wd - R}" y1="${Y(t.kcal)}" y2="${Y(t.kcal)}" class="goalline"/><text x="${L - 6}" y="${Y(t.kcal) + 4}" text-anchor="end" class="ax">${int(t.kcal)}</text>`;
    days.forEach((d, i) => {
      const v = vals[i], x = L + i * bw, h = H - B - Y(v.k);
      g += `<rect x="${x + bw * .18}" y="${Y(v.k)}" width="${bw * .64}" height="${Math.max(h, 1)}" rx="6" class="${v.k > t.kcal * 1.05 ? "bar-over" : v.k ? "bar-ok" : "bar-empty"}"><title>${nice(d)}: ${int(v.k)} ккал, ${int(v.p)} г белка</title></rect>`;
      if (v.k) g += `<circle cx="${x + bw / 2}" cy="${T - 10}" r="5" class="${v.p >= t.p * .95 ? "pdot on" : "pdot"}"/>`;
      g += `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" class="ax ${d === fday ? "cur" : ""}">${WD[parse(d).getDay()]}</text>`;
    });
    svg.innerHTML = g;
  }

  /* ==================== BODY ==================== */
  $("#actSeg").innerHTML = ACTS.map(([v, n]) => `<button data-a="${v}">${n}</button>`).join("");
  renders.body = function () {
    const pr = S.profile, t = targets(), tr = trend(), g = t.g;
    $$("#goalSeg button").forEach(b => b.classList.toggle("on", b.dataset.g === pr.goal));
    $$("#actSeg button").forEach(b => b.classList.toggle("on", +b.dataset.a === +pr.act));
    $("#pH").value = pr.h; $("#pAge").value = pr.age; $("#pTW").value = pr.targetW;
    renderPhotos();
    $("#calcOut").innerHTML = `<div class="co"><b>${int(t.bmr)}</b><span>обмен в покое</span></div><div class="co"><b>${int(t.tdee)}</b><span>расход за день</span></div>` +
      `<div class="co hl"><b>${int(t.kcal)}</b><span>твоя норма ккал${S.adj ? ` (${S.adj > 0 ? "+" : ""}${S.adj} от алгоритма)` : ""}</span></div><div class="co hl"><b>${t.p} г</b><span>белок</span></div>`;
    // adaptive
    let ad = "";
    if (tr && tr.span >= 13 && tr.n >= 8 && (!S.adjDate || diffDays(S.adjDate, today) >= 14)) {
      let d = 0, why = "";
      if (pr.goal === "cut") { if (tr.rate > -0.25) { d = -150; why = `вес почти стоит (${nf(tr.rate)} кг/нед)`; } else if (tr.rate < -1.0) { d = 150; why = `уходит слишком быстро (${nf(tr.rate)} кг/нед) — так теряются мышцы`; } }
      if (pr.goal === "mass") { if (tr.rate < 0.1) { d = 150; why = `вес не растёт (${nf(tr.rate)} кг/нед)`; } else if (tr.rate > 0.5) { d = -150; why = `растёт слишком быстро (+${nf(tr.rate)} кг/нед) — это жир`; } }
      if (d) ad = `<div class="adapt"><b>🤖 Алгоритм:</b> ${why}. Предлагаю ${d > 0 ? "+" : ""}${d} ккал к норме.<button class="btn small" data-adj="${d}">Применить</button></div>`;
    }
    $("#adapt").innerHTML = ad;
    // forecast
    const w = t.w, tw = +pr.targetW, rate = tr && Math.sign(tr.rate) === Math.sign(tw - w) && Math.abs(tr.rate) > .05 ? tr.rate : g.rate;
    const weeks = (tw - w) / rate, fdate = weeks > 0 && isFinite(weeks) ? addDays(today, Math.round(weeks * 7)) : null;
    const ws = S.waist, wsd = ws.length > 1 ? ws[ws.length - 1][1] - ws[0][1] : null;
    $("#forecast").innerHTML = `<div class="fc">
      <div><span class="kicker">Сейчас</span><b>${nf(w)} кг</b><em>${S.bw.length ? "среднее за 7 дней" : "впиши вес ниже"}</em></div>
      <div class="arrow">→</div>
      <div><span class="kicker">Цель</span><b>${nf(tw)} кг</b><em>${fdate ? "≈ " + nice(fdate) + " " + parse(fdate).getFullYear() : Math.abs(tw - w) < .5 ? "ты на месте 🎯" : "задай цель ниже"}</em></div>
    </div>
    <div class="fc-sub">${tr ? `Темп: <b>${tr.rate > 0 ? "+" : ""}${nf(tr.rate)} кг/нед</b> по последним замерам.` : `Темп по плану: ${nf(g.rate)} кг/нед. Реальный появится после 4 замеров за неделю.`}${wsd != null ? ` Талия: <b>${wsd > 0 ? "+" : ""}${nf(wsd)} см</b> с первого замера.` : ""}</div>`;
    // weight chart + list
    drawLine($("#bwChart"), S.bw.map(([d, v]) => ({ d, v })), { color: "#fb923c", pad: 1.5, avg: 7, goal: tw, unit: "кг" });
    $("#bwList").innerHTML = S.bw.slice(-6).reverse().map(([d, v]) => `<div class="li"><span>${nice(d)}</span><b>${nf(v)} кг</b><button class="del" data-bwdel="${d}" aria-label="Удалить">×</button></div>`).join("");
    drawLine($("#wsChart"), ws.map(([d, v]) => ({ d, v })), { color: "#22d3ee", pad: 1, dots: false });
    $("#wsList").innerHTML = ws.slice(-4).reverse().map(([d, v]) => `<div class="li"><span>${nice(d)}</span><b>${nf(v)} см</b><button class="del" data-wsdel="${d}" aria-label="Удалить">×</button></div>`).join("");
  };
  const setGoal = e => { const b = e.target.closest("button"); if (!b || b.dataset.g === S.profile.goal) return; S.profile.goal = b.dataset.g; S.adj = 0; save(); renders.body(); renders.food(); heroStats(); };
  $("#goalSeg").addEventListener("click", setGoal); $("#fGoal").addEventListener("click", setGoal);
  $("#actSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; S.profile.act = +b.dataset.a; save(); renders.body(); heroStats(); });
  [["#pH", "h"], ["#pAge", "age"], ["#pTW", "targetW"]].forEach(([id, k]) => $(id).addEventListener("change", e => { const v = num(e.target.value); if (v) { S.profile[k] = v; save(); renders.body(); heroStats(); } }));
  $("#adapt").addEventListener("click", e => { const b = e.target.closest("[data-adj]"); if (!b) return; S.adj += +b.dataset.adj; S.adjDate = today; save(); renders.body(); heroStats(); toast("Норма обновлена"); });
  const addMeasure = (arr, v) => { const i = arr.findIndex(x => x[0] === today); if (i >= 0) arr.splice(i, 1); arr.push([today, v]); arr.sort((a, b) => a[0] < b[0] ? -1 : 1); };
  $("#bwAdd").addEventListener("click", () => { const v = num($("#bwIn").value); if (!v || v < 40 || v > 200) { toast("Проверь вес"); return; } addMeasure(S.bw, v); $("#bwIn").value = ""; save(); renders.body(); heroStats(); toast("Вес записан"); });
  $("#wsAdd").addEventListener("click", () => { const v = num($("#wsIn").value); if (!v || v < 50 || v > 160) { toast("Проверь талию"); return; } addMeasure(S.waist, v); $("#wsIn").value = ""; save(); renders.body(); heroStats(); toast("Талия записана"); });
  $("#bwList").addEventListener("click", e => { const b = e.target.closest("[data-bwdel]"); if (!b) return; S.bw = S.bw.filter(x => x[0] !== b.dataset.bwdel); save(); renders.body(); heroStats(); });
  $("#wsList").addEventListener("click", e => { const b = e.target.closest("[data-wsdel]"); if (!b) return; S.waist = S.waist.filter(x => x[0] !== b.dataset.wsdel); save(); renders.body(); heroStats(); });

  /* ==================== PROGRESS ==================== */
  function bestOf(id) { const ex = P.EX[id]; let best = null; history(id).forEach(h => h.done.forEach(x => { const v = ex.t === "w" ? x.kg : x.r; if (v != null && (best == null || v > best.v)) best = { v, r: x.r, d: h.d }; })); return best; }
  function bestWithReps(id, reps) { let best = 0; history(id).forEach(h => h.done.forEach(x => { if ((x.r || 0) >= reps && (x.kg || 0) > best) best = x.kg; })); return best; }
  function weekMuscles() {
    const m = {}; sessDates().filter(d => diffDays(d, today) < 7 && diffDays(d, today) >= 0).forEach(d => Object.entries(S.sessions[d].ex || {}).forEach(([id, e]) => {
      const n = doneSets(e).length; Object.entries(P.M[id] || {}).forEach(([k, f]) => { m[k] = (m[k] || 0) + n * f; });
    })); return m;
  }
  renders.prog = function () {
    renderWeekSum();
    const ds7 = sessDates().filter(d => diffDays(d, today) < 7 && diffDays(d, today) >= 0 && hasWork(S.sessions[d]));
    const sets7 = ds7.reduce((a, d) => a + Object.values(S.sessions[d].ex || {}).reduce((b, e) => b + doneSets(e).length, 0), 0);
    const ton7 = ds7.reduce((a, d) => a + Object.entries(S.sessions[d].ex || {}).reduce((b, [id, e]) => b + doneSets(e).reduce((c, x) => c + (x.kg || 0) * (x.r || 0) * (P.EX[id] && P.EX[id].pk ? 2 : 1), 0), 0), 0);
    const km7 = ds7.reduce((a, d) => a + (S.sessions[d].cardio || []).reduce((b, c) => b + (num(c.km) || 0), 0), 0);
    $("#weekKpi").innerHTML = [[ds7.length, "тренировок за 7 дней"], [sets7, "рабочих подходов"], [nf(ton7 / 1000) + " т", "тоннаж"], [nf(km7), "км кардио"]].map(([k, t]) => `<div class="kpi"><b>${k}</b><span>${t}</span></div>`).join("");
    $("#bodyMap").innerHTML = bodyMap(weekMuscles());
    const sd = sideStats(), sdIds = Object.keys(sd);
    $("#sideCard").hidden = !sdIds.length;
    $("#sideList").innerHTML = sdIds.map(id => { const a = sd[id], l = a[a.length - 1], f = a[0]; return `<div class="sd"><div class="li fd"><span>${esc(P.EX[id].n)}<em>Л ${nf(l.L.kg)} × ${l.L.r} · П ${nf(l.R.kg)} × ${l.R.r}${a.length > 1 ? ` · было ${f.pct}%` : ""}</em></span><b>${l.pct}%</b></div><div class="bar c"><i style="width:${Math.min(100, l.pct)}%"></i></div></div>`; }).join("");
    $("#prList").innerHTML = S.prs.length ? S.prs.slice(-8).reverse().map(p => { const ex = P.EX[p.id]; return `<div class="li pr"><span>🏆 ${esc(ex.n)}</span><b>${ex.t === "w" ? nf(p.kg) + " × " + p.r : p.r + (ex.t === "t" ? " с" : " повт.")}</b><em>${nice(p.d)}</em></div>`; }).join("") : `<div class="muted">Пока пусто. Побьёшь свой лучший подход — он появится тут с салютом.</div>`;
    $("#goals").innerHTML = P.goals.map(([id, name, target, reps]) => {
      const ex = P.EX[id]; let c = 0, lbl;
      if (ex.t === "w") { c = bestWithReps(id, reps); lbl = `${nf(c)} / ${target} кг × ${reps}`; } else { const b = bestOf(id); c = b ? b.v : 0; lbl = `${c} / ${target} раз`; }
      return `<div class="goal">${ring(c / target, 84, 7, "r1", `<b>${Math.round(Math.min(1, c / target) * 100)}%</b>`)}<b>${name}</b><span>${lbl}</span></div>`;
    }).join("");
    const used = Object.keys(P.EX).filter(id => history(id).length);
    const sel = $("#exSel"), prev = sel.value;
    sel.innerHTML = (used.length ? used : ["squat"]).map(id => `<option value="${id}">${esc(P.EX[id].n)}</option>`).join("");
    if (prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
    drawEx(sel.value);
    const all = []; sessDates().forEach(d => (S.sessions[d].cardio || []).forEach(c => all.push({ d, ...c })));
    const km = all.reduce((a, c) => a + (num(c.km) || 0), 0), min = all.reduce((a, c) => a + (num(c.min) || 0), 0);
    const runs = all.filter(c => c.type === "run" && num(c.km) >= 1 && num(c.min));
    const bestPace = runs.length ? Math.min(...runs.map(c => num(c.min) / num(c.km))) : null;
    $("#cardioKpi").innerHTML = [[nf(km), "км всего"], [Math.round(min), "минут"], [bestPace ? paceStr(bestPace) : "–", "лучший темп /км"]].map(([k, t]) => `<div class="kpi"><b>${k}</b><span>${t}</span></div>`).join("");
    const wk = {}; all.forEach(c => { const w = weekOf(c.d); wk[w] = (wk[w] || 0) + (num(c.km) || 0); });
    drawBars($("#kmChart"), wk);
    const pts = sessDates().map(d => { const ps = Object.values(S.sessions[d].ex || {}).map(e => e.pain).filter(p => p != null); return ps.length ? { d, v: Math.max(...ps) } : null; }).filter(Boolean);
    drawLine($("#painChart"), pts, { min: 0, max: 10, zones: true, color: "#f43f5e" });
    renderLog();
  };
  $("#exSel").addEventListener("change", e => drawEx(e.target.value));
  function drawEx(id) {
    const ex = P.EX[id], h = history(id);
    const pts = h.map(x => ({ d: x.d, v: Math.max(...x.done.map(z => (ex.t === "w" ? z.kg : z.r) || 0)), p: x.e.pain }));
    const goal = P.goals.find(g => g[0] === id);
    drawLine($("#exChart"), pts, { color: "#fb923c", dots: true, goal: goal && ex.t === "w" ? goal[2] : null, unit: ex.t === "w" ? "кг" : "" });
    if (!pts.length) { $("#exStats").innerHTML = `<span class="muted">Пока нет записей.</span>`; return; }
    const first = pts[0].v, last = pts[pts.length - 1].v, best = Math.max(...pts.map(p => p.v));
    let e1 = 0; if (ex.t === "w") h.forEach(x => x.done.forEach(z => { if (z.kg && z.r) e1 = Math.max(e1, z.kg * (1 + z.r / 30)); }));
    $("#exStats").innerHTML = [["Первая", first], ["Последняя", last], ["Лучшая", best]].map(([t, v]) => `<div><span>${t}</span><b>${nf(v)}${ex.t === "w" ? " кг" : ""}</b></div>`).join("") +
      (ex.t === "w" ? `<div><span>1ПМ ≈</span><b>${nf(Math.round(e1))} кг</b></div>` : "") + `<div><span>Рост</span><b>${last >= first ? "+" : ""}${nf(last - first)}</b></div>`;
  }
  function renderLog() {
    const ds = sessDates().filter(d => hasWork(S.sessions[d])).reverse();
    if (!ds.length) { $("#logList").innerHTML = `<div class="muted">Пока пусто.</div>`; return; }
    $("#logList").innerHTML = ds.map(d => {
      const s = S.sessions[d], ph = P.phases.find(p => p.id === s.ph) || phaseOf(d);
      const exs = Object.entries(s.ex || {}).filter(([, e]) => doneSets(e).length);
      const ton = exs.reduce((a, [id, e]) => a + doneSets(e).reduce((b, x) => b + (x.kg || 0) * (x.r || 0) * (P.EX[id].pk ? 2 : 1), 0), 0);
      const pains = exs.map(([, e]) => e.pain).filter(p => p != null), mp = pains.length ? Math.max(...pains) : null;
      const km = (s.cardio || []).reduce((a, c) => a + (num(c.km) || 0), 0);
      return `<div class="logc ${s.done ? "done" : ""}" data-d="${d}">
        <div class="lw">${s.w}</div>
        <div class="lb"><b>${WD[parse(d).getDay()]}, ${nice(d)}</b><span>Этап ${ph.id} · нед. ${weekOf(d)}${s.done ? " · ✓" : ""}${absDone(s) ? " · пресс" : ""}</span>
          <div class="lchips">${exs.map(([id, e]) => { const top = Math.max(...doneSets(e).map(x => x.kg || x.r || 0)); return `<span class="lc p${painCls(e.pain)}">${esc(P.EX[id].n)} · ${nf(top)}</span>`; }).join("")}</div></div>
        <div class="lr">${ton ? `<b>${nf(ton / 1000)} т</b>` : ""}${km ? `<b>${nf(km)} км</b>` : ""}${mp != null ? `<span class="pb p${painCls(mp)}">боль ${mp}</span>` : ""}</div>
      </div>`;
    }).join("");
  }
  $("#logList").addEventListener("click", e => { const c = e.target.closest(".logc"); if (!c) return; cur = c.dataset.d; openTab("today"); renderToday(); });

  /* ---------- body map ---------- */
  function bodyMap(m) {
    const lv = k => { const v = m[k] || 0; return v >= 10 ? 3 : v >= 5 ? 2 : v > 0 ? 1 : 0; };
    const sh = (k, inner) => `<g class="mz m${lv(k)}"><title>${({ ch: "Грудь", dl: "Дельты", bi: "Бицепс", tri: "Трицепс", ab: "Пресс", ob: "Косые", q: "Квадрицепс", ca: "Икры", tr: "Трапеция", bk: "Широчайшие", lb: "Поясница", gl: "Ягодицы", hm: "Бицепс бедра" })[k]}: ${nf(m[k] || 0)} подх.</title>${inner}</g>`;
    const base = `<g class="mbase"><circle cx="100" cy="30" r="17"/><rect x="92" y="44" width="16" height="12" rx="4"/>
      <path d="M62,62 Q100,52 138,62 L146,110 Q140,150 132,192 L68,192 Q60,150 54,110 Z"/>
      <rect x="36" y="70" width="20" height="104" rx="10"/><rect x="144" y="70" width="20" height="104" rx="10"/>
      <rect x="30" y="168" width="16" height="44" rx="8"/><rect x="154" y="168" width="16" height="44" rx="8"/>
      <path d="M68,188 L132,188 L130,214 L70,214 Z"/>
      <rect x="68" y="204" width="30" height="148" rx="14"/><rect x="102" y="204" width="30" height="148" rx="14"/></g>`;
    const front = `<svg viewBox="0 0 200 360" class="bm">${base}
      ${sh("dl", `<ellipse cx="58" cy="76" rx="15" ry="13"/><ellipse cx="142" cy="76" rx="15" ry="13"/>`)}
      ${sh("ch", `<path d="M72,72 Q86,66 98,72 L98,104 Q84,110 72,100 Z"/><path d="M128,72 Q114,66 102,72 L102,104 Q116,110 128,100 Z"/>`)}
      ${sh("bi", `<ellipse cx="46" cy="114" rx="8" ry="20"/><ellipse cx="154" cy="114" rx="8" ry="20"/>`)}
      ${sh("ab", `<rect x="88" y="112" width="11" height="16" rx="4"/><rect x="101" y="112" width="11" height="16" rx="4"/><rect x="88" y="131" width="11" height="16" rx="4"/><rect x="101" y="131" width="11" height="16" rx="4"/><rect x="88" y="150" width="11" height="18" rx="4"/><rect x="101" y="150" width="11" height="18" rx="4"/>`)}
      ${sh("ob", `<path d="M72,114 Q80,116 84,120 L84,166 Q76,162 72,150 Z"/><path d="M128,114 Q120,116 116,120 L116,166 Q124,162 128,150 Z"/>`)}
      ${sh("q", `<ellipse cx="83" cy="252" rx="14" ry="40"/><ellipse cx="117" cy="252" rx="14" ry="40"/>`)}
      ${sh("ca", `<ellipse cx="82" cy="318" rx="9" ry="24"/><ellipse cx="118" cy="318" rx="9" ry="24"/>`)}
      <text x="100" y="356" text-anchor="middle" class="bml">спереди</text></svg>`;
    const back = `<svg viewBox="0 0 200 360" class="bm">${base}
      ${sh("tr", `<path d="M100,54 L130,66 L112,98 L100,104 L88,98 L70,66 Z"/>`)}
      ${sh("dl", `<ellipse cx="58" cy="76" rx="15" ry="13"/><ellipse cx="142" cy="76" rx="15" ry="13"/>`)}
      ${sh("bk", `<path d="M70,92 L96,108 L96,152 Q80,150 70,132 Z"/><path d="M130,92 L104,108 L104,152 Q120,150 130,132 Z"/>`)}
      ${sh("tri", `<ellipse cx="46" cy="112" rx="8" ry="20"/><ellipse cx="154" cy="112" rx="8" ry="20"/>`)}
      ${sh("lb", `<rect x="88" y="154" width="24" height="30" rx="8"/>`)}
      ${sh("gl", `<ellipse cx="85" cy="206" rx="16" ry="15"/><ellipse cx="115" cy="206" rx="16" ry="15"/>`)}
      ${sh("hm", `<ellipse cx="83" cy="256" rx="13" ry="32"/><ellipse cx="117" cy="256" rx="13" ry="32"/>`)}
      ${sh("ca", `<ellipse cx="83" cy="314" rx="11" ry="25"/><ellipse cx="117" cy="314" rx="11" ry="25"/>`)}
      <text x="100" y="356" text-anchor="middle" class="bml">сзади</text></svg>`;
    return front + back;
  }

  /* ---------- charts ---------- */
  function drawLine(svg, pts, o) {
    const H = +svg.getAttribute("viewBox").split(" ")[3], Wd = Math.max(300, svg.clientWidth || 700), L = 38, R = 12, T = 14, B = 22; svg.setAttribute("viewBox", `0 0 ${Wd} ${H}`);
    if (!pts.length) { svg.innerHTML = `<text x="${Wd / 2}" y="${H / 2}" text-anchor="middle" class="empty">Здесь появится график</text>`; return; }
    const xs = pts.map(p => parse(p.d).getTime());
    let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x1 - x0 < 7 * DAY) { x0 -= 3 * DAY; x1 += 4 * DAY; }
    let lo = o.min != null ? o.min : Math.min(...pts.map(p => p.v)), hi = o.max != null ? o.max : Math.max(...pts.map(p => p.v));
    if (o.goal && o.min == null) { lo = Math.min(lo, o.goal); hi = Math.max(hi, o.goal); }
    if (o.min == null) { const pad = o.pad || Math.max(2, (hi - lo) * .15); lo = Math.max(0, lo - pad); hi += pad; }
    if (hi === lo) hi = lo + 1;
    const X = t => L + (t - x0) / (x1 - x0) * (Wd - L - R), Y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    let g = `<defs><linearGradient id="gr-${svg.id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${o.color}" stop-opacity=".35"/><stop offset="1" stop-color="${o.color}" stop-opacity="0"/></linearGradient></defs>`;
    if (o.zones) g += `<rect x="${L}" y="${Y(2)}" width="${Wd - L - R}" height="${Y(0) - Y(2)}" class="z-g"/><rect x="${L}" y="${Y(4)}" width="${Wd - L - R}" height="${Y(2) - Y(4)}" class="z-y"/><rect x="${L}" y="${Y(10)}" width="${Wd - L - R}" height="${Y(4) - Y(10)}" class="z-r"/>`;
    for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; g += `<line x1="${L}" x2="${Wd - R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" class="ax">${nf(Math.round(v * 10) / 10)}</text>`; }
    if (o.goal) g += `<line x1="${L}" x2="${Wd - R}" y1="${Y(o.goal)}" y2="${Y(o.goal)}" class="goalline"/><text x="${Wd - R}" y="${Y(o.goal) - 5}" text-anchor="end" class="ax goalt">цель ${nf(o.goal)} ${o.unit || ""}</text>`;
    let line = pts;
    if (o.avg) line = pts.map((p, i) => { const win = pts.filter(q => diffDays(q.d, p.d) >= 0 && diffDays(q.d, p.d) < o.avg); return { d: p.d, v: win.reduce((a, q) => a + q.v, 0) / win.length }; });
    const lx = line.map(p => parse(p.d).getTime());
    const path = line.map((p, i) => `${i ? "L" : "M"}${X(lx[i]).toFixed(1)},${Y(p.v).toFixed(1)}`).join("");
    g += `<path d="${path} L${X(lx[lx.length - 1])},${H - B} L${X(lx[0])},${H - B}Z" fill="url(#gr-${svg.id})"/><path d="${path}" fill="none" stroke="${o.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" class="draw"/>`;
    pts.forEach((p, i) => { g += `<circle cx="${X(xs[i])}" cy="${Y(p.v)}" r="${o.dots ? 6 : o.avg ? 3.5 : 4.5}" fill="${o.dots ? painColor(p.p) : o.avg ? "#e5e7eb" : o.color}" class="pt"><title>${nice(p.d)}: ${nf(p.v)}</title></circle>`; });
    const n = Math.min(pts.length, 6); for (let k = 0; k < n; k++) { const i = Math.round(k * (pts.length - 1) / Math.max(1, n - 1)); const an = pts.length > 1 && i === pts.length - 1 ? "end" : i === 0 && pts.length > 1 ? "start" : "middle"; g += `<text x="${X(xs[i])}" y="${H - 5}" text-anchor="${an}" class="ax">${nice(pts[i].d)}</text>`; }
    svg.innerHTML = g;
  }
  function drawBars(svg, wk) {
    const Wd = Math.max(300, svg.clientWidth || 700), H = 170, L = 30, B = 22, T = 10, from = 3, to = 30, n = to - from + 1, bw = (Wd - L - 10) / n; svg.setAttribute("viewBox", `0 0 ${Wd} ${H}`);
    const mx = Math.max(5, ...Object.values(wk)); let g = ""; const nowW = weekOf(today);
    for (let w = from; w <= to; w++) {
      const v = wk[w] || 0, h = v / mx * (H - B - T), x = L + (w - from) * bw;
      g += `<rect x="${x + 2}" y="${H - B - h}" width="${bw - 4}" height="${Math.max(h, 2)}" rx="3" class="${w === nowW ? "bar-cur" : v ? "bar-ok" : "bar-empty"}"><title>Неделя ${w}: ${nf(v)} км</title></rect>`;
      if ((w - from) % (Wd < 500 ? 5 : 3) === 0) g += `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" class="ax">н${w}</text>`;
    }
    g += `<text x="${L - 6}" y="${T + 8}" text-anchor="end" class="ax">${nf(mx)}</text>`;
    svg.innerHTML = g;
  }

  /* ==================== MORE: plan / stretch ==================== */
  let openPh = null;
  renders.plan = function () {
    const cp = phaseOf(today);
    $("#route").innerHTML = P.phases.map(p => `<div class="stage ${p.id === cp.id ? "now" : ""}" data-p="${p.id}" style="--bgimg:url(${p.img})">
      <span class="n">Этап ${p.id}${p.id === cp.id ? " · сейчас" : ""}</span><h4>${p.name}</h4><p>${esc(p.goal)}</p>
      <span class="when">нед. ${p.weeks[0]}–${p.weeks[1]} · ${nice(weekDate(p.weeks[0] + S.shift))} – ${nice(addDays(weekDate(p.weeks[1] + 1 + S.shift), -1))}</span></div>`).join("");
    showPhase(openPh || cp.id);
  };
  function showPhase(id) {
    openPh = id; const p = P.phases.find(x => x.id === id);
    $$("#route .stage").forEach(x => x.classList.toggle("sel", +x.dataset.p === id));
    const g = S.gates[id] || {};
    const tbl = w => `<div class="wk"><div class="wkh"><b>${w}</b><span>${({ A: "всё тело · присед", B: "всё тело · тяга", C: "всё тело · жим ногами" })[w]}</span></div>
      ${p[w].map(([eid, s, r, st]) => { const ex = P.EX[eid]; return `<div class="wr"><span>${esc(ex.n)}</span><b>${s}×${r}${ex.t === "t" ? " с" : ""}</b><em>${ex.t === "w" ? nf(st) + (ex.pk ? " кг/р" : " кг") : ex.t === "b" ? "свой вес" : ""}</em></div>`; }).join("")}
      <div class="wr cardio"><span>🏃 ${esc(p.cardio[w])}</span></div></div>`;
    $("#phaseDetail").innerHTML = `<div class="card">
      <div class="row between"><h3>Этап ${p.id} · ${p.name}</h3><span class="tag">недели ${p.weeks[0]}–${p.weeks[1]}</span></div>
      <p class="muted">${esc(p.goal)} Через день по кругу A → B → C, пресс 2 раза в неделю.</p>
      <div class="wks">${["A", "B", "C"].map(tbl).join("")}</div>
      <h3 class="mt">Допуск на следующий этап</h3>
      <div class="checks">${p.gate.map((t, i) => `<label class="task ${g[i] ? "on" : ""}" data-gate="${i}"><input type="checkbox" ${g[i] ? "checked" : ""}><span class="box"></span><span class="t">${esc(t)}</span></label>`).join("")}</div>
      <div class="row shift"><span class="muted">Не прошёл допуск — сдвинь программу:</span><button class="btn small" data-sh="1">+1 неделя</button>${S.shift ? `<button class="btn ghost small" data-sh="-1">−1 неделя</button><span class="tag">сейчас +${S.shift}</span>` : ""}</div>
    </div>`;
  }
  $("#route").addEventListener("click", e => { const st = e.target.closest(".stage"); if (st) { showPhase(+st.dataset.p); $("#phaseDetail").scrollIntoView({ behavior: "smooth", block: "start" }); } });
  $("#phaseDetail").addEventListener("change", e => {
    const l = e.target.closest("[data-gate]"); if (!l) return;
    const g = S.gates[openPh] = S.gates[openPh] || {}; g[l.dataset.gate] = e.target.checked ? 1 : 0; l.classList.toggle("on", e.target.checked); save();
    const p = P.phases.find(x => x.id === openPh);
    if (p.gate.every((_, i) => g[i])) { confetti(90); toast("Допуск пройден — следующий этап открыт 🔓"); }
  });
  $("#phaseDetail").addEventListener("click", e => {
    const b = e.target.closest("[data-sh]"); if (!b) return;
    S.shift = Math.max(0, S.shift + +b.dataset.sh); save(); renders.plan(); toast(S.shift ? `Программа сдвинута на ${S.shift} нед.` : "Сдвиг снят");
  });

  renders.str = function () {
    const ph = phaseOf(today), d = S.stretch[today] || {};
    const core = strCore(ph), extra = strExtra(ph);
    const done = core.filter(x => d[x[0]]).length;
    $("#strTitle").textContent = `Сегодня · минимум ${done}/${core.length}`;
    $("#strBar").style.width = (core.length ? Math.round(done / core.length * 100) : 0) + "%";
    $("#strList").innerHTML = `<div class="sublbl">Минимум · 5 минут · каждый день</div>` + (core.map(x => howItem("strd", x[0], x[1], x[2], d[x[0]])).join("") || `<p class="muted small">Минимум пустой. Добавь упражнения кнопкой ниже.</p>`) +
      (extra.length ? `<div class="sublbl">Дополнительно · когда есть время</div>` + extra.map(x => howItem("strd", x[0], x[1], x[2], d[x[0]])).join("") : "") +
      `<button class="btn ghost full addex" data-stred="1">Изменить растяжку</button>`;
    let st = 0; for (let k = 0; k < 400; k++) { if (strDone(addDays(today, -k))) st++; else if (k > 0) break; }
    $("#streak").textContent = st ? `🔥 ${st} ${plural(st, "день", "дня", "дней")} подряд` : "серия начнётся сегодня";
    const start = addDays(monday(today), -77);
    let h = ""; for (let k = 0; k < 84; k++) { const dd = addDays(start, k); const r = S.stretch[dd] || {}; const c = Object.values(r).filter(Boolean).length; h += `<i class="${strDone(dd) ? "f" : c ? "p" : ""} ${dd === today ? "td" : ""}" title="${nice(dd)}: ${c}"></i>`; }
    $("#strHeat").innerHTML = h;
  };
  $("#strList").addEventListener("click", e => {
    if (e.target.closest("[data-stred]")) { openWarm("str"); return; }
    const qb = e.target.closest(".qbtn"); if (!qb) return;
    const it = qb.closest(".witem"); it.classList.toggle("open"); qb.textContent = it.classList.contains("open") ? "×" : "?";
  });
  $("#strList").addEventListener("change", e => {
    const l = e.target.closest(".task"); if (!l) return;
    const was = strDone(today), d = S.stretch[today] = S.stretch[today] || {}; d[l.dataset.id] = e.target.checked ? 1 : 0; strMark(today); save();
    if (!was && strDone(today) && e.target.checked) { confetti(60); toast("Минимум растяжки закрыт 🧘"); }
    renders.str();
  });

  /* ---------- week summary ---------- */
  let weekView = 0;
  function weekSummary(m) {
    const sun = addDays(m, 6), inW = d => d >= m && d <= sun, t = targets();
    const ds = sessDates().filter(d => inW(d) && hasWork(S.sessions[d]));
    let sets = 0, ton = 0, pmax = null;
    ds.forEach(d => Object.entries(S.sessions[d].ex || {}).forEach(([id, e]) => { const dn = doneSets(e); sets += dn.length; ton += dn.reduce((b, x) => b + (x.kg || 0) * (x.r || 0) * (P.EX[id] && P.EX[id].pk ? 2 : 1), 0); if (e.pain != null) pmax = Math.max(pmax == null ? 0 : pmax, e.pain); }));
    const avg = a => a.length ? a.reduce((s2, x) => s2 + x, 0) / a.length : null;
    const bw = avg(S.bw.filter(x => inW(x[0])).map(x => x[1])), bwP = avg(S.bw.filter(x => x[0] >= addDays(m, -7) && x[0] < m).map(x => x[1]));
    const ws = S.waist.filter(x => inW(x[0])), wsP = S.waist.filter(x => x[0] < m);
    let pDays = 0, kS = [], sl = [], stp = [], days = 0;
    for (let i = 0; i < 7; i++) { const d = addDays(m, i); if (d > today) break; days++; const f = foodSum(d); if (f.k) kS.push(f.k); if (f.p && f.p >= t.p * .95) pDays++; const c = S.check[d]; if (c && c.sleep) sl.push(c.sleep); if (S.steps[d]) stp.push(+S.steps[d]); }
    return { m, sun, n: ds.length, sets, ton, pmax, prs: S.prs.filter(p => inW(p.d)).length, bw, bwD: bw != null && bwP != null ? bw - bwP : null,
      wsD: ws.length && wsP.length ? ws[ws.length - 1][1] - wsP[wsP.length - 1][1] : null, pDays, days, kcal: avg(kS), sleep: avg(sl), steps: avg(stp), t };
  }
  function weekTips(w) {
    const out = [], goal = S.profile.goal;
    if (w.pmax != null && w.pmax >= 3) out.push("Плечо было в жёлтой зоне — веса на плечо держим, разминку ротаторов не пропускай.");
    if (w.n < 3 && w.days >= 6) out.push("Тренировок меньше трёх — держи ритм через день, даже коротко.");
    if (w.pDays < Math.min(5, w.days)) out.push(`Белок добран ${w.pDays} из ${w.days} дней — добавь творог или протеин на перекус.`);
    if (goal === "cut" && w.bwD != null && w.bwD > 0.1) out.push("Средний вес вырос — проверь калории и шаги, на сушке он должен идти вниз.");
    if (w.sleep != null && w.sleep < 7) out.push("Сна в среднем меньше 7 часов — мышцы растут во сне, ложись раньше.");
    if (w.steps != null && w.steps < w.t.g.steps * .8) out.push(`Шагов в среднем ${int(w.steps)} — добери до ${int(w.t.g.steps)}, это самый лёгкий способ жечь жир.`);
    if (!out.length) out.push("Неделя чистая. Так держать — следующая будет такой же 💪");
    return out.slice(0, 3);
  }
  function renderWeekSum() {
    const m = addDays(monday(today), weekView * 7), w = weekSummary(m), dl = (v, u, inv) => v == null || Math.abs(v) < .05 ? "" : `<em class="${(inv ? v < 0 : v > 0) ? "good" : "bad"}">${v > 0 ? "+" : ""}${nf(v)} ${u}</em>`;
    const cell = (v, l, extra = "") => `<div class="ws"><b>${v}</b><span>${l}</span>${extra}</div>`;
    $("#weekSum").innerHTML = `<div class="row between"><h3>Итог недели</h3><div class="wsnav"><button data-wv="-1" ${weekView <= -8 ? "disabled" : ""}>‹</button><span>${nice(w.m)} – ${nice(w.sun)}</span><button data-wv="1" ${weekView >= 0 ? "disabled" : ""}>›</button></div></div>
      <div class="wsgrid">
        ${cell(w.n, "тренировок")}${cell(w.sets, "подходов")}${cell(nf(w.ton / 1000) + " т", "тоннаж")}${cell(w.prs, "рекордов")}
        ${cell(w.bw != null ? nf(w.bw) : "–", "ср. вес, кг", dl(w.bwD, "кг", S.profile.goal === "cut"))}${cell(w.wsD != null ? (w.wsD > 0 ? "+" : "") + nf(w.wsD) : "–", "талия, см")}
        ${cell(`${w.pDays}/${w.days}`, "дней с белком")}${cell(w.sleep != null ? nf(w.sleep) : "–", "сон, ч")}
      </div>
      ${(() => { const tw = tennisWeek(w.m); return tw.n ? `<div class="ws-tn">🎾 Теннис: <b>${tw.n} ${tw.n === 1 ? "раз" : tw.n < 5 ? "раза" : "раз"}</b> · ${hm(tw.min)}</div>` : ""; })()}
      <div class="tips">${weekTips(w).map(x => `<div>→ ${esc(x)}</div>`).join("")}</div>`;
  }
  $("#weekSum").addEventListener("click", e => { const b = e.target.closest("[data-wv]"); if (!b || b.disabled) return; weekView += +b.dataset.wv; renderWeekSum(); });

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
  let phUrls = [], phList = [], cmpA = null, cmpB = null;
  async function renderPhotos() {
    if (!window.indexedDB) { $("#phGrid").innerHTML = `<div class="muted small">Этот браузер не умеет хранить фото.</div>`; return; }
    let list = []; try { list = (await PH.all()) || []; } catch (e) { $("#phGrid").innerHTML = `<div class="muted small">Фото недоступны в приватном режиме.</div>`; return; }
    phUrls.forEach(u => URL.revokeObjectURL(u)); phUrls = [];
    phList = list.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.id - b.id).map(x => { const u = URL.createObjectURL(x.blob); phUrls.push(u); return Object.assign({ u }, x); });
    const last = phList[phList.length - 1], age = last ? diffDays(last.d, today) : null;
    $("#phGrid").innerHTML = (age != null && age >= 14 ? `<div class="remind-in">Последнее фото ${age} ${plural(age, "день", "дня", "дней")} назад — пора новое 📸</div>` : "") +
      phList.slice().reverse().map(x => `<figure><img src="${x.u}" alt="Фото ${nice(x.d)}" loading="lazy"><figcaption>${nice(x.d)}</figcaption><button class="del" data-phdel="${x.id}" aria-label="Удалить фото">×</button></figure>`).join("");
    if (phList.length < 2) { $("#phCompare").innerHTML = phList.length ? `<div class="muted small mt">Добавь второе фото через пару недель — появится сравнение «было / стало».</div>` : ""; return; }
    if (!phList.some(x => x.id === cmpA)) cmpA = phList[0].id; if (!phList.some(x => x.id === cmpB)) cmpB = phList[phList.length - 1].id;
    const opt = sel => phList.map(x => `<option value="${x.id}" ${x.id === sel ? "selected" : ""}>${nice(x.d)}</option>`).join("");
    const A = phList.find(x => x.id === cmpA), B = phList.find(x => x.id === cmpB);
    $("#phCompare").innerHTML = `<h3 class="mt">Было / стало</h3><div class="fld-row"><label class="fld">Было<select id="cmpA">${opt(cmpA)}</select></label><label class="fld">Стало<select id="cmpB">${opt(cmpB)}</select></label></div>
      <div class="cmp" id="cmpBox"><img src="${B.u}" alt="Стало"><div class="cmp-a" id="cmpClip"><img src="${A.u}" alt="Было"></div><div class="cmp-line" id="cmpLine"></div><span class="cmp-l">${nice(A.d)}</span><span class="cmp-r">${nice(B.d)}</span>
      <input type="range" min="0" max="100" value="50" id="cmpRange" aria-label="Сдвинь, чтобы сравнить"></div>`;
  }
  $("#phIn").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    try { const blob = await shrink(f); await PH.put({ id: Date.now(), d: today, blob }); toast("Фото сохранено 📸"); renderPhotos(); }
    catch (err) { toast("Не получилось сохранить фото"); }
  });
  $("#t-body").addEventListener("click", async e => {
    const b = e.target.closest("[data-phdel]"); if (!b) return;
    if (!confirm("Удалить это фото? Вернуть не получится.")) return;
    await PH.del(+b.dataset.phdel); renderPhotos();
  });
  $("#t-body").addEventListener("change", e => { if (e.target.id === "cmpA") { cmpA = +e.target.value; renderPhotos(); } if (e.target.id === "cmpB") { cmpB = +e.target.value; renderPhotos(); } });
  $("#t-body").addEventListener("input", e => { if (e.target.id !== "cmpRange") return; const v = e.target.value; $("#cmpClip").style.clipPath = `inset(0 ${100 - v}% 0 0)`; $("#cmpLine").style.left = v + "%"; });

  /* ---------- backup ---------- */
  const dlg = $("#backup");
  $("#backupBtn").addEventListener("click", () => { $("#bkText").value = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); dlg.showModal(); prepBackup(); });
  /* Файл готовим заранее, пока окно открыто: «Поделиться» на айфоне срабатывает только сразу по нажатию. */
  let bkReady = null;
  const toURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
  const fromURL = u => { const i = u.indexOf(","), bin = atob(u.slice(i + 1)), a = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k); return new Blob([a], { type: (u.slice(0, i).match(/data:([^;]+)/) || [])[1] || "image/jpeg" }); };
  const dataSize = o => ["sessions", "food", "bw", "tennis", "steps", "water", "waist", "stretch"].reduce((n, k) => n + Object.keys(o[k] || {}).length, 0);
  async function buildBackup() {
    let ph = []; try { ph = await PH.all(); } catch (e) {}
    const photos = []; for (const p of ph) { try { photos.push({ id: p.id, d: p.d, u: await toURL(p.blob) }); } catch (e) {} }
    const txt = JSON.stringify({ app: "comeback", v: 1, made: today, data: S, photos });
    return { file: new File([txt], `comeback-kopiya-${today}.txt`, { type: "text/plain" }), photos: photos.length };
  }
  function prepBackup() {
    const b = $("#bkFile"); b.disabled = true; b.textContent = "Готовлю файл…"; bkReady = null;
    buildBackup().then(r => { bkReady = r; b.disabled = false; b.textContent = "Сохранить файлом"; }, () => { b.textContent = "Файл не собрался"; });
  }
  $("#bkFile").addEventListener("click", () => {
    if (!bkReady) return; const { file, photos } = bkReady;
    const done = () => { S.lastBk = today; save(); heroStats(); toast(`Копия сохранена${photos ? `, фото в ней: ${photos}` : ""}`); };
    const dl = () => { const a = document.createElement("a"), u = URL.createObjectURL(file); a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); done(); };
    let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) {}
    if (can) navigator.share({ files: [file] }).then(done, e => { if (!e || e.name !== "AbortError") dl(); }); else dl();
  });
  async function adopt(o, photos, what) {
    S = o; norm(); save(); heroStats(); renderToday();
    let kept = false; try { kept = localStorage.getItem(KEY) === JSON.stringify(S); } catch (e) {}
    if (!kept) { toast("Не сохранилось: открой сайт не в приватном режиме"); return; }
    let np = 0; for (const p of photos || []) { try { await PH.put({ id: p.id, d: p.d, blob: fromURL(p.u) }); np++; } catch (e) {} }
    if (np) { try { renderPhotos(); } catch (e) {} }
    dlg.close(); $("#bkText").value = "";
    const ds = sessDates().filter(d => hasWork(S.sessions[d])), n = ds.length;
    toast((n ? `Загружено ✓ ${n} ${plural(n, "тренировка", "тренировки", "тренировок")}, последняя ${nice(ds[n - 1])}` : `Загружено ✓ Тренировок в ${what} нет`) + (np ? `, фото: ${np}` : ""));
  }
  $("#bkPick").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    let txt = ""; try { txt = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result || "")); r.onerror = rej; r.readAsText(f); }); } catch (err) { toast("Не смог прочитать файл"); return; }
    let o = null, photos = [];
    try { const j = JSON.parse(txt); if (j && j.app === "comeback" && j.data && j.data.sessions) { o = j.data; photos = Array.isArray(j.photos) ? j.photos : []; } else if (j && j.sessions) o = j; } catch (err) {}
    if (!o) { const r = readCode(txt); if (r) o = r.o; }
    if (!o) { toast("Это не файл копии Comeback"); return; }
    if (!dataSize(o) && !photos.length) { toast("В этом файле нет записей. Ничего не менял"); return; }
    adopt(o, photos, "файле");
  });
  $("#bkClose").addEventListener("click", () => dlg.close());
  $("#bkCopy").addEventListener("click", () => { S.lastBk = today; save(); heroStats(); const t = $("#bkText"); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => toast("Скопировано — сохрани в Заметки"), () => { document.execCommand("copy"); toast("Скопировано"); }); });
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
  $("#bkLoad").addEventListener("click", () => {
    const r = readCode($("#bkText").value);
    if (!r) { toast("Код обрезан. Скопируй его целиком: Телеграм делит длинный код на 2 сообщения"); return; }
    if (!r.n) { toast("В этом коде нет записей. Ничего не менял"); return; }
    adopt(r.o, [], "коде");
  });

  /* ---------- confetti ---------- */
  function confetti(n = 70) {
    const cs = ["#ff7a1a", "#ffb703", "#22d3ee", "#a3e635", "#f43f5e", "#ffffff"];
    for (let i = 0; i < n; i++) { const c = document.createElement("i"); c.className = "confetti"; c.style.left = Math.random() * 100 + "vw"; c.style.background = cs[i % cs.length]; c.style.animationDuration = 1.6 + Math.random() * 1.6 + "s"; c.style.animationDelay = Math.random() * .3 + "s"; (document.querySelector("dialog[open]") || document.body).appendChild(c); setTimeout(() => c.remove(), 3800); }
  }

  /* ---------- workout finished ---------- */
  function showDone(d) {
    const pl = (x, h, k) => `<rect x="${x}" y="${50 - h / 2}" width="13" height="${h}" rx="3" class="bp" style="--i:${k};--d:${x < 160 ? -1 : 1}"/>`;
    $("#dnArt").innerHTML = `<svg viewBox="0 0 320 100" aria-hidden="true"><rect x="8" y="47" width="304" height="6" rx="3" class="brod"/>${pl(78, 84, 0)}${pl(229, 84, 0)}${pl(62, 66, 1)}${pl(245, 66, 1)}${pl(46, 46, 2)}${pl(261, 46, 2)}</svg>`;
    $("#dnTitle").textContent = `Тренировка ${d.w} закрыта`;
    const cells = [[d.sets, plural(d.sets, "подход", "подхода", "подходов")], ...(d.ton ? [[Math.round(d.ton), "кг поднято"]] : []), ...(d.prs ? [[d.prs, plural(d.prs, "рекорд", "рекорда", "рекордов")]] : [])];
    $("#dnStats").innerHTML = cells.map(([v, n]) => `<div><b data-v="${v}">${int(v)}</b><span>${n}</span></div>`).join("");
    $("#dnNext").textContent = `Следующая: ${d.next}.${d.up ? ` Пресс: открыт ${d.up}.` : ""}`;
    $("#doneDlg").showModal(); $$("#dnStats b").forEach(b => countUp(b, +b.dataset.v, 1100));
    setTimeout(() => { if ($("#doneDlg").open) confetti(80); }, 600);
    if (navigator.vibrate) navigator.vibrate([30, 60, 30]);
  }
  const calm = () => false; /* анимации попросил хозяин сайта: работают и при системном «Уменьшить движение» */
  function countUp(el, end, ms) {
    if (calm() || end < 2) return; const t0 = performance.now();
    const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); el.textContent = int(end * (1 - Math.pow(1 - k, 3))); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  $("#dnOk").addEventListener("click", () => $("#doneDlg").close());

  /* ---------- движение: только transform и opacity, чтобы телефон не тормозил ---------- */
  const EASE = "cubic-bezier(.2,.85,.25,1)";
  const canFx = () => !!Element.prototype.animate && !calm();
  function fx(el, kind) {
    if (!el || !canFx()) return;
    const K = {
      pop: [[{ transform: "scale(.86)" }, { transform: "scale(1.07)", offset: .55 }, { transform: "none" }], 340],
      grow: [[{ opacity: 0, transform: "translateY(26px) scale(.94)" }, { opacity: 1, transform: "none" }], 460]
    }[kind];
    el.animate(K[0], { duration: K[1], easing: EASE });
  }
  /* карточка уезжает, соседние подтягиваются, потом перерисовка */
  function collapse(el, done) {
    if (!el || !canFx()) { done(); return; }
    const hgt = el.offsetHeight, mb = getComputedStyle(el).marginBottom; let once = false; const end = () => { if (!once) { once = true; done(); } };
    el.style.overflow = "hidden"; el.style.pointerEvents = "none";
    el.animate([{ height: hgt + "px", opacity: 1, transform: "none", marginBottom: mb }, { height: hgt + "px", opacity: 0, transform: "translateX(-60px)", marginBottom: mb, offset: .5 }, { height: 0, opacity: 0, transform: "translateX(-60px)", marginBottom: 0, paddingTop: 0, paddingBottom: 0 }], { duration: 380, easing: "ease-in-out", fill: "forwards" });
    setTimeout(end, 380);
  }
  /* лесенкой: dir 1 — приезжает справа, −1 — слева */
  function slideIn(els, dir) {
    if (!canFx()) return;
    els.filter(x => { const b = x.getBoundingClientRect(); return b.height && b.top < innerHeight * 1.3 && b.bottom > -50; }).slice(0, 9).forEach((el, i) =>
      el.animate([{ opacity: 0, transform: `translateX(${dir * 70}px) scale(.96)` }, { opacity: 1, transform: "none" }], { duration: 440, delay: 50 * i, easing: EASE, fill: "backwards" }));
  }
  const kids = el => el ? [...el.children] : [];
  /* кольца и полоски заполняются с нуля */
  function fillUp(root) {
    if (!canFx()) return;
    $$(root + " .rfg").forEach(c => { const C = +c.getAttribute("stroke-dasharray"), to = +c.getAttribute("stroke-dashoffset"); if (C) c.animate([{ strokeDashoffset: C }, { strokeDashoffset: to }], { duration: 1000, delay: 120, easing: EASE, fill: "backwards" }); });
    $$(root + " .bar i").forEach(b => { b.style.transformOrigin = "0 50%"; b.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 900, delay: 160, easing: EASE, fill: "backwards" }); });
    $$(root + " .rin b, " + root + " .kpi b, " + root + " .ws b").forEach(b => { const t = b.textContent.replace(/\s/g, ""); if (/^\d+$/.test(t)) countUp(b, +t, 800); });
  }
  function dockPill() {
    const d = $("#dock"), on = $("button.on", d); if (!on) return;
    let p = $(".pill", d); if (!p) { p = document.createElement("i"); p.className = "pill"; d.prepend(p); }
    p.style.width = on.offsetWidth + "px"; p.style.transform = `translateX(${on.offsetLeft}px)`;
  }
  addEventListener("resize", dockPill);
  /* переключатели A/B/C, Программа/Растяжка, Сушка/Масса: подсветка переезжает */
  addEventListener("click", e => {
    const seg = e.target.closest && e.target.closest(".seg"); if (!seg || !e.target.closest("button") || !canFx()) return;
    const old = $("button.on", seg); if (!old) return;
    const from = { x: old.offsetLeft, w: old.offsetWidth }, cs = getComputedStyle(old), bg = cs.background, r = cs.borderRadius;
    requestAnimationFrame(() => {
      const now = $("button.on", seg); if (!now || (now.offsetLeft === from.x)) return;
      $$(".segpill", seg).forEach(x => x.remove());
      const g = document.createElement("i"); g.className = "segpill"; g.style.cssText = `left:${now.offsetLeft}px;top:${now.offsetTop}px;width:${now.offsetWidth}px;height:${now.offsetHeight}px;border-radius:${r};background:${bg}`;
      seg.prepend(g); seg.classList.add("moving");
      const an = g.animate([{ transform: `translateX(${from.x - now.offsetLeft}px)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.3,1.3,.45,1)" });
      const end = () => { g.remove(); if (!$(".segpill", seg)) seg.classList.remove("moving"); };
      an.onfinish = end; an.oncancel = end; setTimeout(end, 600);
    });
  }, true);

  function motion() {
    try {
      if (!canFx()) return;
      const all = q => Array.prototype.slice.call(document.querySelectorAll(q));
      all("#heroRings b").forEach(b => {
        const m = b.textContent.match(/^(\d+)(.*)$/); if (!m || +m[1] < 2) return;
        const end = +m[1], rest = m[2], t0 = performance.now();
        const step = t => { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(end * e) + rest; if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
      all("#heroRings .hr, #heroChips > *").forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: 80 * i, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }));
      if (!("IntersectionObserver" in window)) return;
      const io = new IntersectionObserver(es => es.forEach(en => {
        if (!en.isIntersecting) return; io.unobserve(en.target);
        en.target.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,.7,.2,1)" });
      }), { rootMargin: "0px 0px -8% 0px" });
      const vh = innerHeight;
      all("main .card, main .block").forEach(el => { if (el.getBoundingClientRect().top > vh) io.observe(el); });
    } catch (e) {}
  }

  /* ---------- start ---------- */
  heroStats(); renderToday(); dockPill(); motion();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
