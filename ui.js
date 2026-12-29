/* Comeback Season: кирпичики интерфейса (иконки, карточки, графики) и чтение записей для экранов.
   Внутри экранов день задаётся смещением o от сегодня: 0 сегодня, -1 вчера. D(o) даёт дату, O(d) смещение. */
"use strict";
const nf=(n,d=1)=>(+(+n||0).toFixed(d)).toLocaleString('ru-RU',{maximumFractionDigits:d}).replace('-','−'),sg=(n,d=1)=>(+n.toFixed(d)>0?'+':'')+nf(n,d);
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),sum=a=>a.reduce((x,y)=>x+y,0),avg=a=>a.length?sum(a)/a.length:null,esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const D = o => addDays(today, o), O = d => diffDays(today, d), pl = plural;
const wd = o => WD[parse(D(o)).getDay()].toLowerCase(), nd = o => nice(D(o)), dayN = o => parse(D(o)).getDate();
const WDF = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"], MONF = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"], MONN = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : "", dlong = d => `${parse(d).getDate()} ${MONF[parse(d).getMonth()]}`;
const IC={home:'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',food:'M6 3v6a3 3 0 0 0 6 0V3M9 3v18M18 3c-2 1.500-3 4-3 7h3zm0 7v11',train:'M3 10v4M6.500 7v10M17.500 7v10M21 10v4M6.500 12h11',stats:'M4 20V11M10 20V5M16 20v-7M22 20H2',more:'M5 12h.01M12 12h.01M19 12h.01',back:'M15 5l-7 7 7 7',fwd:'M9 5l7 7-7 7',plus:'M12 5v14M5 12h14',minus:'M5 12h14',x:'M6 6l12 12M18 6L6 18',ok:'M5 12.500l4.500 4.500L19 7.500',rec:'M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z',hab:'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4',body:'M12 6.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 9.500h14M12 9.500V15M8.500 21l3.500-6 3.500 6',plan:'M5 21V4M5 5h12l-2.500 4L17 13H5',swap:'M4 8h14l-4-4M20 16H6l4 4',play:'M8 5l11 7-11 7z',star:'M12 4l2.400 5 5.500.700-4 3.800 1 5.500-4.900-2.700L7.100 19l1-5.500-4-3.800 5.500-.700z',list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',set:'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',copy:'M9 9h11v11H9zM5 15H4V4h11v1',ed:'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM14 6.500L17.500 10',clk:'M12 8v4.500l3 2M12 21a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM9.500 2h5',cam:'M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z',warm:'M12 21c-4 0-6.500-2.600-6.500-6 0-4 4-5.500 4-11 3 1.500 4.500 4 4.500 6.500 1-.5 1.500-1.500 1.500-2.500 2 1.800 3 4.300 3 7 0 3.400-2.500 6-6.500 6z',abs:'M7 3v18M17 3v18M7 8h10M7 13h10M12 4v16',str:'M6 4.500a1.800 1.800 0 1 0 .01 0M4 20h16M6 9l2 5 7-1 4 4M8 14l-2 6',car:'M3 13h4l2.500-7 4 13 2.500-6h5',tn:'M10.500 15.500a6.500 6.500 0 1 1 6-6M10.500 15.500l6-6M10 15l-5.500 5.500M18.500 19.500a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z',goal:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 12h.01',up:'M6 15l6-6 6 6',dn:'M6 9l6 6 6-6',del:'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',lr:'M9 7l-5 5 5 5M15 7l5 5-5 5',me:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 21c.5-4 3.500-6 7.500-6s7 2 7.500 6',save:'M12 4v11M7.500 10.500L12 15l4.500-4.500M4 16v4h16v-4',q:'M9 9.200a3 3 0 1 1 4.300 2.700c-.9.5-1.300 1-1.300 2.100M12 17.500h.01',cal:'M5 6h14v14H5zM5 10.500h14M9 3.500v4M15 3.500v4'};
const ic=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const LT={n:['n','Плечо: не отмечено','Отметь боль в покое: от этого зависят веса сегодня.'],g:['','Плечо: зелёный','Работаем по плану, веса растут.'],y:['y','Плечо: жёлтый','Всё, что грузит плечо, без прибавки.'],r:['r','Плечо: красный','На плечо −30% и только без боли, ноги по плану. Два красных подряд: к хирургу.']};
const MZ={ch:'Грудь',dl:'Дельты',bi:'Бицепс',tri:'Трицепс',ab:'Пресс',ob:'Косые',q:'Квадрицепс',ca:'Икры',tr:'Трапеция',bk:'Широчайшие',lb:'Поясница',gl:'Ягодицы',hm:'Бицепс бедра'},mload=ss=>{const m={};ss.forEach(s=>s.ex.forEach(e=>Object.entries(EX[e.id].m).forEach(([k,v])=>m[k]=(m[k]||0)+v*e.sets.length)));return m};
/* карта мышц */
const bmap=(m,pick)=>{const lv=k=>pick?(m[k]?3:0):(m[k]||0)>=10?3:(m[k]||0)>=5?2:m[k]?1:0,z=(k,i)=>`<g class="mz m${lv(k)}" ${pick?`data-a="sore" data-v="${k}"`:''}><title>${MZ[k]}${pick?'':': '+nf(m[k]||0)+' подх.'}</title>${pick?`<g fill="none" stroke="transparent" stroke-width="9" pointer-events="all">${i}</g>`:''}${i}</g>`,e=(a,b,c,d)=>`<ellipse cx="${a}" cy="${b}" rx="${c}" ry="${d}"/><ellipse cx="${200-a}" cy="${b}" rx="${c}" ry="${d}"/>`,
b='<g class="mb"><circle cx="100" cy="30" r="17"/><rect x="92" y="44" width="16" height="12" rx="4"/><path d="M62,62 Q100,52 138,62 L146,110 Q140,150 132,192 L68,192 Q60,150 54,110 Z"/><rect x="36" y="70" width="20" height="104" rx="10"/><rect x="144" y="70" width="20" height="104" rx="10"/><rect x="30" y="168" width="16" height="44" rx="8"/><rect x="154" y="168" width="16" height="44" rx="8"/><path d="M68,188 L132,188 L130,214 L70,214 Z"/><rect x="68" y="204" width="30" height="148" rx="14"/><rect x="102" y="204" width="30" height="148" rx="14"/></g>',
ab=[[112,16],[131,16],[150,18]].map(([y,h])=>`<rect x="88" y="${y}" width="11" height="${h}" rx="4"/><rect x="101" y="${y}" width="11" height="${h}" rx="4"/>`).join('');
return `<div class="bms ${pick?'pick':''}"><svg viewBox="22 8 156 348" class="bm" role="img" aria-label="Мышцы спереди">${b}${z('dl',e(58,76,15,13))}${z('ch','<path d="M72,72 Q86,66 98,72 L98,104 Q84,110 72,100 Z"/><path d="M128,72 Q114,66 102,72 L102,104 Q116,110 128,100 Z"/>')}${z('bi',e(46,114,8,20))}${z('ab',ab)}${z('ob','<path d="M72,114 Q80,116 84,120 L84,166 Q76,162 72,150 Z"/><path d="M128,114 Q120,116 116,120 L116,166 Q124,162 128,150 Z"/>')}${z('q',e(83,252,14,40))}${z('ca',e(82,318,9,24))}</svg><svg viewBox="22 8 156 348" class="bm" role="img" aria-label="Мышцы сзади">${b}${z('tr','<path d="M100,54 L130,66 L112,98 L100,104 L88,98 L70,66 Z"/>')}${z('dl',e(58,76,15,13))}${z('bk','<path d="M70,92 L96,108 L96,152 Q80,150 70,132 Z"/><path d="M130,92 L104,108 L104,152 Q120,150 130,132 Z"/>')}${z('tri',e(46,112,8,20))}${z('lb','<rect x="88" y="154" width="24" height="30" rx="8"/>')}${z('gl',e(85,206,16,15))}${z('hm',e(83,256,13,32))}${z('ca',e(83,314,11,25))}</svg></div>${pick?'':'<div class="lg"><span><i style="background:#7d3b19"></i>до 5 подходов</span><span><i style="background:#c4541c"></i>5–9</span><span><i style="background:var(--or)"></i>10 и больше</span></div>'}`};
/* ---------- компоненты ---------- */
const PV={},NV={};
const bar=(k,v,g,ok)=>`<div class="bar"><i class="${ok||v>=g?'ok':''}" data-k="${k}" data-w="${cl(v/g*100,0,100)}"></i></div>`,cnt=(k,v,d=0)=>`<span data-n="${k}" data-v="${v}" data-d="${d}">${nf(v,d)}</span>`;
const ring=(v,g,w,inn,n=36,c='')=>`<div class="ring ${c}" style="width:${w}px"><svg viewBox="0 0 200 200" aria-hidden="true">${[...Array(n)].map((_,i)=>{const a=i/n*6.2832-1.5708,q=Math.cos(a),s=Math.sin(a);return `<line class="tk ${i<Math.round(cl(v/g,0,1)*n)?'f':''}" style="animation-delay:${i*12}ms" x1="${100+q*78}" y1="${100+s*78}" x2="${100+q*93}" y2="${100+s*93}"/>`}).join('')}</svg><div>${inn}</div></div>`;
const card=(s,t,b,l='')=>`<section class="c s${s}">${t?`<div class="ch1"><h2>${t}</h2>${l}</div>`:''}${b}</section>`,lk=(v,t)=>`<button class="lk" data-go="${v}">${t}${ic('fwd')}</button>`;
const hd=(t,s,r='',b)=>`<header class="hd">${b?`<button class="ib side-hide" data-go="${b}" aria-label="Назад">${ic('back')}</button>`:''}<div><h1>${t}</h1><p>${s}</p></div>${r}</header>`;
const seg=(a,o,v)=>`<div class="seg">${o.map(x=>`<button data-a="${a}" data-v="${x[0]}" class="${String(x[0])===String(v)?'on':''}" aria-pressed="${String(x[0])===String(v)}">${x[1]}</button>`).join('')}</div>`;
const pain=(k,v)=>`<div class="pn">${[...Array(11)].map((_,i)=>`<button data-a="pain" data-k="${k}" data-v="${i}" aria-label="${i} из 10" class="${v===i?(i<=2?'g':i<=4?'y':'r'):''}">${i}</button>`).join('')}</div>`;
const row=(a,b,n,c='')=>`<div class="r"><span><b>${a}</b>${b?`<span class="m">${b}</span>`:''}</span><span class="n ${c}">${n}</span></div>`;
let CH={},cid=0;const chart=o=>{const id='c'+cid++;CH[id]=o;return `<div class="cv" data-c="${id}" ${o.pts.length>1?'tabindex="0" role="img"':''} aria-label="${o.name||'График'}"></div>`};
const drawC=(el,sel)=>{const o=CH[el.dataset.c];if(!o)return;const p=o.pts;if(p.length<2){el.innerHTML=`<div class="emp">${o.empty||'Мало записей. График появится после второй.'}</div>`;return}
 const Wd=el.clientWidth,H=o.h||170,T=34,B=24,R=o.type==='bar'?4:8,L=36,all=[...p.map(x=>x.v),...(o.prev||[]).map(x=>x.v),...(o.goal?[o.goal]:[])];let lo=Math.min(...all),hi=Math.max(...all);if(o.type==='bar'||o.zero)lo=0;const pd=(hi-lo||(hi>=10?10:5))*.1;hi+=pd;if(lo)lo-=pd;
 const x0=p[0].o,x1=p[p.length-1].o,n=p.length,bw=(Wd-L-R)/n,X=o.type==='bar'?i=>L+bw*(i+.5):i=>L+(p[i].o-x0)/(x1-x0||1)*(Wd-L-R-4),Y=v=>T+(1-(v-lo)/(hi-lo))*(H-T-B),k=sel??n-1,s=p[k],d=o.dec??1,sp=(()=>{const r=(hi-lo)/2.2,m=10**Math.floor(Math.log10(r)),q=r/m;return (q>=5?5:q>=2?2:1)*m})(),tk=[];for(let v=Math.ceil(lo/sp-1e-6)*sp;v<=hi-(hi-lo)*.03;v+=sp)tk.push(+v.toFixed(4));if(tk.length>4)for(let i=tk.length-2;i>0;i-=2)tk.splice(i,1);
 let g=tk.map(v=>`<line x1="${L}" x2="${Wd-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#fff" stroke-opacity=".07"/><text x="${L-7}" y="${Y(v)+4}" text-anchor="end">${hi>=1e4?(v?nf(v/1e3,1)+'к':'0'):nf(v,sp<1?1:0)}</text>`).join('');
 if(o.goal)g+=`<line x1="${L}" x2="${Wd-R}" y1="${Y(o.goal)}" y2="${Y(o.goal)}" stroke="#f6f3f0" stroke-opacity=".55" stroke-dasharray="2 5"/>`;
 const path=(a,fx)=>a.map((q,i)=>(i?'L':'M')+fx(q,i).toFixed(1)+' '+Y(q.v).toFixed(1)).join('');
 if(o.type==='bar')g+=p.map((q,i)=>{const h=Math.max(2,Y(lo)-Y(q.v)),w=Math.min(38,bw*.7),ok=o.goal&&(o.max?q.v<=o.goal*1.1&&q.v>=o.goal*.9:q.v>=o.goal);return `<rect x="${X(i)-w/2}" y="${Y(q.v)}" width="${w}" height="${h}" rx="${Math.min(5,w/3)}" fill="${o.goal?(ok?'#c5f441':'#6b625e'):'#ff6b1f'}" opacity="${i===k?1:.72}"/>`}).join('');
 else{if(o.prev&&o.prev.length>1){const a=o.prev,z=a[0].o,q=x1-x0;g+=`<path d="${path(a,t=>L+(t.o-(o.shift?x0-o.shift:z))/(q||1)*(Wd-L-R-4))}" fill="none" stroke="#a39d99" stroke-width="1.5" stroke-dasharray="4 4"/>`}
 const f=path(p,(q,i)=>X(i));g=`<defs><linearGradient id="g${el.dataset.c}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff6b1f" stop-opacity=".34"/><stop offset="1" stop-color="#ff6b1f" stop-opacity="0"/></linearGradient></defs>`+g+`<path d="${f}L${X(n-1)} ${H-B}L${X(0)} ${H-B}Z" fill="url(#g${el.dataset.c})"/><path d="${f}" fill="none" stroke="#ff6b1f" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`+(n<=14?p.map((q,i)=>`<circle cx="${X(i)}" cy="${Y(q.v)}" r="2.500" fill="#ff6b1f"/>`).join(''):'')+`<line x1="${X(k)}" x2="${X(k)}" y1="26" y2="${H-B}" stroke="#ff6b1f" stroke-dasharray="3 4"/><circle cx="${X(k)}" cy="${Y(s.v)}" r="5.500" fill="#ff6b1f" stroke="#171618" stroke-width="2"/>`}
 const m=n>(p[0].a?6:8)?[0,Math.floor((n-1)/2),n-1]:p.map((_,i)=>i);g+=m.map(i=>`<text x="${i===n-1&&(o.type!=='bar'||n>8)?Wd-R:X(i)}" y="${H-5}" text-anchor="${o.type==='bar'&&(n<=8||i<n-1)?'middle':i===0?'start':i===n-1?'end':'middle'}">${p[i].a||p[i].l||(n<=8&&o.wk?wd(p[i].o):p[i].o===0?'сегодня':nd(p[i].o))}</text>`).join('');
 el.innerHTML=`<svg viewBox="0 0 ${Wd} ${H}" height="${H}">${g}</svg><div class="tip">${nf(s.v,d)}${o.unit?' '+o.unit:''}, ${s.l||(s.o===0?'сегодня':nd(s.o))}</div>`;const t=el.querySelector('.tip'),h=t.offsetWidth/2;t.style.left=cl(X(k),h,Wd-h)+'px';el._k=k;el._x=X};
const spark=(p,c='#ff6b1f')=>{if(p.length<2)return '';const a=p.map(x=>x.v),l=Math.min(...a),h=Math.max(...a),q=p.map((x,i)=>(3+i/(p.length-1)*82).toFixed(1)+' '+(31-(x.v-l)/((h-l)||1)*26).toFixed(1));return `<svg viewBox="0 0 88 36" aria-hidden="true"><path d="M${q.join('L')}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${q.at(-1).split(' ')[0]}" cy="${q.at(-1).split(' ')[1]}" r="3" fill="${c}"/></svg>`};
const dlt=(a,b,u,down,d=1)=>a==null||b==null?`<div class="dl"><span>нет прошлого периода</span></div>`:`<div class="dl ${Math.abs(a-b)<.05?'':(a<b)===!!down?'up':'bad'}">${sg(a-b,d)} ${u}<span>к прошлому периоду</span></div>`;
const hms=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
/* ---------- база упражнений: программа + библиотека + свои + правки ---------- */
const EX = P.EX, EX0 = {}, M0 = {};
Object.keys(EX).forEach(id => { EX0[id] = Object.assign({}, EX[id]); M0[id] = P.M[id] || {}; });
function applyEx() {
  Object.keys(EX).forEach(id => { if (EX0[id]) { EX[id] = Object.assign({}, EX0[id]); P.M[id] = M0[id]; } else { delete EX[id]; delete P.M[id]; } });
  Object.entries(S.myex).forEach(([id, e]) => { EX[id] = { n: e.n, t: e.t || "w", step: e.step || 2.5, cue: e.cue || "", g: "my", my: 1, pk: e.pk, sh: e.sh, rest: e.rest }; P.M[id] = e.m || {}; });
  /* запись есть, а упражнения в базе нет: показываем как есть, чтобы ничего не пропало */
  sessDates().forEach(d => Object.keys(S.sessions[d].ex || {}).forEach(id => { if (!EX[id]) { EX[id] = { n: "Упражнение " + id, t: "w", step: 2.5, cue: "", g: "my" }; P.M[id] = {}; } }));
  Object.entries(S.exo).forEach(([id, o]) => { if (EX[id]) Object.assign(EX[id], o); });
  Object.keys(EX).forEach(id => { EX[id].m = P.M[id] || {}; });
  HAY = {};
}
/* новые поля поверх прежних: старые записи не трогаем */
function grow() {
  norm();
  ["car", "ent", "norms", "stp", "hoff", "exo", "myex", "nkg"].forEach(k => { if (!S[k] || typeof S[k] !== "object" || Array.isArray(S[k])) S[k] = {}; });
  ["prod", "meals"].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
  applyEx();
}
const xn = id => esc((EX[id] || {}).n || id), un = id => EX[id].t === "t" ? "с" : EX[id].t === "b" ? "повт." : "кг", bw = id => EX[id].t !== "w";
const sx = (id, kg, r) => EX[id].t === "t" ? nf(r) + " с" : EX[id].t === "b" ? nf(r) + " повт." : nf(kg, 2) + " × " + nf(r);
const sxs = (id, x) => sx(id, x.kg, x.r) + (x.kr != null || x.rr != null ? `, П ${x.kr != null ? nf(x.kr, 2) : "?"} × ${x.rr != null ? nf(x.rr) : "?"}` : "");
const restOf = (id, ctx) => EX[id].rest != null ? EX[id].rest : restFor(id, ctx);

/* ---------- журнал ---------- */
let SES = [], FR = {};
const sesRow = d => { const s = S.sessions[d]; return { o: O(d), d, t: s.w, s, ex: Object.entries(s.ex || {}).map(([id, e]) => ({ id, e, pain: e.pain, sets: doneSets(e) })).filter(x => x.sets.length) }; };
const firstKey = (o, f) => Object.keys(o).filter(k => f(o[k])).sort()[0] || null;
function sync() {
  SES = sessDates().filter(d => hasWork(S.sessions[d])).map(sesRow);
  FR = { train: SES.length ? SES[0].d : null, food: firstKey(S.food, l => l && l.length), water: firstKey(S.water, v => v), steps: firstKey(S.steps, v => v), sleep: firstKey(S.check, c => c && c.sleep != null), rec: firstKey(S.check, c => c && c.rest != null), str: firstKey(S.stretch, r => Object.values(r || {}).some(Boolean)) };
}
const setsOf = s => s.ex.flatMap(e => e.sets), /* правая рука записана отдельно: считаем каждую руку своей */ setV = (id, x) => { const a = (x.kg || 0) * (x.r || 0); return !EX[id] || !EX[id].pk ? a : a + (x.kr != null ? x.kr : x.kg || 0) * (x.rr != null ? x.rr : x.r || 0); }, vol = s => sum(s.ex.map(e => sum(e.sets.map(x => setV(e.id, x)))));
const hist = id => SES.filter(s => s.ex.some(e => e.id === id)).map(s => { const e = s.ex.find(e => e.id === id); return { o: s.o, d: s.d, e, v: Math.max(...e.sets.map(x => (bw(id) ? x.r : x.kg) || 0)) }; });
const inP = (a, p, b = 0) => a.filter(x => x.o <= -b && x.o > -p - b), swk = (b = 0) => inP(SES, 7, 7 * b);
const maxPain = s => { const p = s.ex.map(e => e.pain).filter(x => x != null); return p.length ? Math.max(...p) : null; };
const bwL = () => S.bw.map(([d, v]) => ({ o: O(d), v })), wsL = () => S.waist.map(([d, v]) => ({ o: O(d), v }));
const onD = (list, o) => { const x = list.find(y => y[0] === D(o)); return x ? x[1] : null; };
const near = (list, d) => { let r = null; for (const [k, v] of list) if (k <= d && diffDays(k, d) <= 10) r = v; return r; };
const CKo = o => S.check[D(o)] || null, WAo = o => S.water[D(o)] == null ? null : +S.water[D(o)], SPo = o => S.steps[D(o)] == null ? null : +S.steps[D(o)];
const dm = o => (S.food[D(o)] || []).length ? foodSum(D(o)) : null;
/* нормы дня: расчёт приложения или свои числа */
const N = o => { const t = targets(D(o || 0)); return { k: t.kcal, p: t.p, f: t.f, c: t.c, wa: waterGoal(), st: t.g.steps, sl: sleepGoal(), w: +S.profile.targetW, t }; };

/* ---------- кардио и теннис ---------- */
const CT = [...P.cardioTypes, ["walk", "Ходьба в гору", 1], ["bike", "Велотренажёр", 1], ["ell", "Эллипс", 0]], ctn = k => (CT.find(x => x[0] === k) || CT[0])[1], TK = ["Тренировка", "Игра", "Турнир"];
const carHas = c => num(c.km) || num(c.min) || num(c.rounds);
/* кардио в день тренировки лежит в самой тренировке (как раньше), в остальные дни отдельно в S.car, чтобы не сбивать круг A, B, C */
const carOn = d => { const s = S.sessions[d], r = []; ((s && s.cardio) || []).forEach((x, i) => { if (carHas(x)) r.push({ d, o: O(d), i, src: "s", x, m: num(x.min) || 0, km: num(x.km) || 0 }); }); (S.car[d] || []).forEach((x, i) => r.push({ d, o: O(d), i, src: "c", x, m: num(x.min) || 0, km: num(x.km) || 0 })); return r; };
const carAll = () => [...new Set([...sessDates(), ...Object.keys(S.car)])].sort().reverse().flatMap(carOn);
const tnOn = d => (S.tennis[d] || []).map((x, i) => ({ d, o: O(d), i, x, m: +x.min || 0 })), tnAll = () => Object.keys(S.tennis).sort().reverse().flatMap(tnOn);
const LGA = { tn: tnAll, car: carAll }, lw = (k, b = 0) => { const l = inP(LGA[k](), 7, 7 * b); return { n: l.length, m: sum(l.map(x => x.m)) }; };

/* ---------- метрики и привычки ---------- */
const dser = (f, p, b = 0) => { const r = []; for (let o = -b - p + 1; o <= -b; o++) { const v = f(o); if (v != null) r.push({ o, v }); } return r; };
const M = { w: ["Вес", o => onD(S.bw, o), "кг", 1], p: ["Белок", o => { const d = dm(o); return d && d.p; }, "г", 0], k: ["Калории", o => { const d = dm(o); return d && d.k; }, "ккал", 0], s: ["Сон", o => { const c = CKo(o); return c && c.sleep; }, "ч", 1], st: ["Шаги", SPo, "", 0] };
/* 2 норма, 1 частично, 0 нет, null день не считается: до первой записи и сегодня, пока ничего не вписано */
const hbv = (k, f) => o => { const a = FR[k]; if (!a || D(o) < a) return null; const v = f(o); return v == null ? (o === 0 ? null : 0) : v; };
const HB = {
  train: ["Тренировки", "план через день", hbv("train", o => SES.some(s => s.o === o) ? 2 : null)],
  food: ["Питание", "ккал в пределах 10% и белок от 95%", hbv("food", o => { const d = dm(o); if (!d) return null; const g = N(o), a = Math.abs(d.k - g.k) <= g.k * .1, b = d.p >= g.p * .95; return a && b ? 2 : a || b ? 1 : 0; })],
  water: ["Вода", () => nf(N(0).wa / 1000, 2) + " л в день", hbv("water", o => { const v = WAo(o), g = waterGoal(); return v == null ? null : v >= g ? 2 : v >= g * .8 ? 1 : 0; })],
  steps: ["Шаги", () => nf(N(0).st, 0) + " в день", hbv("steps", o => { const v = SPo(o), g = targets().g.steps; return v == null ? null : v >= g ? 2 : v >= g * .75 ? 1 : 0; })],
  sleep: ["Сон", () => "от " + nf(sleepGoal()) + " ч", hbv("sleep", o => { const c = CKo(o), g = sleepGoal(); return !c || c.sleep == null ? null : c.sleep >= g ? 2 : c.sleep >= g - 1 ? 1 : 0; })],
  str: ["Растяжка", "весь минимум растяжки за день", hbv("str", o => { const d = D(o), r = S.stretch[d]; if (!r || !Object.values(r).some(Boolean)) return null; return strDone(d) ? 2 : 1; })],
  rec: ["Отметка плеча", "боль в покое отмечена", hbv("rec", o => { const c = CKo(o); return c && c.rest != null ? 2 : null; })]
};
const hp = (k, n) => { const v = [...Array(n)].map((_, i) => HB[k][2](i - n + 1)).filter(x => x != null); if (!v.length) return null; const d = v.filter(x => x === 2).length; return k === "train" ? Math.min(100, Math.round(d / Math.max(1, Math.floor(v.length / 2)) * 100)) : Math.round(d / v.length * 100); };
const strk = k => {
  if (k === "train") { let r = 0, b = 0; SES.forEach((s, i) => { r = i && s.o - SES[i - 1].o <= 3 ? r + 1 : 1; b = Math.max(b, r); }); return [SES.length && SES[SES.length - 1].o >= -3 ? r : 0, b]; }
  let run = 0, best = 0, now = null; const n = FR[k] ? -O(FR[k]) : 0;
  for (let o = 0; o >= -n; o--) { if (HB[k][2](o) === 2) best = Math.max(best, ++run); else { if (o < 0 && now == null) now = run; run = 0; } }
  return [now == null ? run : now, best];
};
const REC = () => Object.keys(EX).map(id => { const h = hist(id); if (h.length < 2) return null; const b = h.reduce((a, x) => x.v > a.v ? x : a); return b.v ? { id, o: b.o, v: b.v, d: b.v - h[0].v, r: Math.max(...b.e.sets.filter(s => bw(id) || s.kg === b.v).map(s => s.r || 0)) } : null; }).filter(Boolean).sort((a, b) => b.o - a.o || b.v - a.v);

/* ---------- состав дня: программа + свои правки ---------- */
const byOrd = (l, ord) => { if (!ord || !ord.length) return l; const p = id => { const i = ord.indexOf(id); return i < 0 ? 999 : i; }; return l.map((x, i) => [x, i]).sort((a, b) => p(a[0].orig) - p(b[0].orig) || a[1] - b[1]).map(x => x[0]); };
/* S.cust[этап:день]: rm и add как раньше, ed {id:[подходы, повторы]} и ord [порядок] добавлены */
function planFor(s, ph, w) {
  const cu = S.cust[custKey(ph, w)] || {}, ed = cu.ed || {};
  return byOrd(mainList(s, ph, w).map(x => { const e = ed[x.orig]; return e && x.it[0] === x.orig ? { orig: x.orig, it: [x.it[0], e[0], e[1], x.it[3]] } : x; }), (s && s.ord) || cu.ord);
}
/* вес: правила suggest(), плюс свой вес на следующий раз (S.nkg), он действует до первой тренировки с этим упражнением */
function sug(it, d, ph, lt) {
  const id = it[0], r = suggest(id, it, d, ph, lt), o = S.nkg[id];
  if (o && !bw(id) && logOf(id, d).length === o.n) { r.v = o.v; r.why = "твой вес"; r.dir = 0; if (EX[id].sh && lt === "r") { r.v = roundTo(o.v * .7, EX[id].step >= 2.5 ? 2.5 : 1); r.dir = -1; r.why = "красный светофор: −30%, только без боли"; } }
  return r;
}
const nextFor = () => { const s = S.sessions[today], pl0 = plannedFor(today); if (s && s.done) { const w = CYC[(CYC.indexOf(s.w) + 1) % 3]; return { w, due: addDays(today, P.gap), last: today }; } return { w: s ? s.w : pl0.w, due: pl0.due < today ? today : pl0.due, plan: pl0.due, last: pl0.last }; };
const whenOf = k => { const n = nextFor(), i = (CYC.indexOf(k) - CYC.indexOf(n.w) + 3) % 3; return addDays(n.due, i * P.gap); };
const started = d => { const s = S.sessions[d]; return !!s && (hasWork(s) || Object.values(s.warm || {}).some(Boolean)); };
const isRest = () => !W && !started(today) && today < plannedFor(today).due;

/* ---------- разминка и растяжка ---------- */
const how = id => (window.HOW || {})[String(id).replace(/^ex:/, "")];
const cueOf = id => { const e = (S.scfg.edit[id] || S.wcfg.edit[id] || [])[2]; if (e != null) return e; const p = P.stretch.find(x => x[0] === id); if (p) return p[3] || ""; const a = [...S.wcfg.add, ...S.scfg.add].find(x => x[0] === id); return (a && a[3]) || (EX[id.replace(/^ex:/, "")] || {}).cue || ""; };
const LSL = (k, d) => (k === "warm" ? warmList : strCore)(phaseOf(d)).map(x => ({ id: x[0], n: x[1], dose: x[2] || "", c: cueOf(x[0]) }));
const tickOf = (k, d) => (k === "warm" ? (S.sessions[d] || {}).warm : S.stretch[d]) || {}, dn = (k, d) => LSL(k, d).filter(x => tickOf(k, d)[x.id]).length;
/* доза хранится строкой, как раньше: «2 × 15, локоть прижат». Для правки по числам разбираем и собираем обратно */
function doseP(s) {
  let m = /^\s*(\d+)\s*[×xх]\s*(\d+)(?:\s*[–-]\s*(\d+))?\s*(с(?![а-яё])|мин(?![а-яё]))?([\s\S]*)$/i.exec(s);
  if (m) return { s: +m[1], r: +(m[3] || m[2]), u: m[4] ? (m[4] === "с" ? "t" : "m") : "b", tail: m[5] };
  m = /^\s*(\d+)\s*(с(?![а-яё])|мин(?![а-яё])|раз(?![а-яё]))?([\s\S]*)$/i.exec(s);
  return m ? { s: 1, r: +m[1], u: m[2] === "с" ? "t" : m[2] === "мин" ? "m" : "b", tail: m[3] } : { s: 1, r: 10, u: "b", tail: s ? ", " + s : "" };
}
const doseS = x => (x.s > 1 ? x.s + " × " : "") + x.r + (x.u === "t" ? " с" : x.u === "m" ? " мин" : x.s > 1 ? "" : /^\s*[а-яё]/i.test(x.tail || "") ? "" : " раз") + (x.tail || "");

/* ---------- продукты: база, свои и рецепты, всё на 100 г ---------- */
const BASEF = [["Омлет", 154, 11, 12, 2, 200], ["Овсянка на молоке", 102, 3.2, 3.2, 15, 300], ["Куриная грудка", 165, 31, 3.6, 0, 200], ["Рис варёный", 130, 2.7, .3, 28, 200], ["Гречка варёная", 110, 4.2, 1.1, 21, 200], ["Паста варёная", 157, 6, 1, 31, 200], ["Картофель варёный", 87, 2, .1, 20, 300], ["Лосось", 208, 20, 13, 0, 160], ["Тунец в своём соку", 96, 21, 1.2, 0, 130], ["Говядина тушёная", 185, 26, 8.5, .5, 220], ["Индейка", 135, 29, 1.6, 0, 200], ["Яйцо варёное", 155, 13, 11, 1, 110], ["Творог 5%", 121, 17, 5, 3, 180], ["Йогурт греческий", 66, 9, 2, 4, 200], ["Сыр", 350, 25, 27, 1, 30], ["Протеин, порошок", 390, 78, 6, 8, 30], ["Хлеб цельнозерновой", 247, 9, 3.4, 41, 70], ["Салат овощной с маслом", 60, 1.5, 4, 4, 150], ["Банан", 89, 1.1, .3, 23, 120], ["Яблоко", 52, .3, .2, 14, 180], ["Миндаль", 580, 21, 50, 12, 20]].map(([n, k, p, f, c, g], i) => ({ id: "b" + i, n, k, p, f, c, g }));
const prods = () => { const o = {}; S.prod.forEach(x => o[x.id] = x); return [...S.prod.filter(x => !/^b\d+$/.test(x.id)), ...BASEF.map(b => o[b.id] ? Object.assign({}, b, o[b.id]) : b)].filter(x => !x.del); };
const prodBy = id => prods().find(x => x.id === id), prodPut = (id, v) => { const x = S.prod.find(y => y.id === id); if (x) Object.assign(x, v); else S.prod.unshift(Object.assign({ id }, v)); };
const mac = l => l.reduce((a, x) => ({ k: a.k + x.f.k * x.g / 100, p: a.p + x.f.p * x.g / 100, f: a.f + x.f.f * x.g / 100, c: a.c + x.f.c * x.g / 100 }), { k: 0, p: 0, f: 0, c: 0 });
const tot = l => l.reduce((a, x) => ({ k: a.k + (+x.k || 0), p: a.p + (+x.p || 0), f: a.f + (+x.f || 0), c: a.c + (+x.c || 0) }), { k: 0, p: 0, f: 0, c: 0 });
const ML = ["Завтрак", "Обед", "Ужин", "Перекус"], mealNow = () => { const h = new Date().getHours(); return h < 11 ? 0 : h < 16 ? 1 : h < 18 ? 3 : 2; };
/* m: приём пищи. У старых записей его нет, они показываются отдельной группой */
const mealL = (d, i) => (S.food[d] || []).map((x, j) => ({ x, j })).filter(({ x }) => i === 4 ? !(x.m >= 0 && x.m <= 3) : x.m === i);

/* ---------- фото и записи тела ---------- */
let PHL = [], PHE = "";
async function loadPh() {
  let l = []; PHE = "";
  if (!window.indexedDB) PHE = "Этот браузер не умеет хранить фото."; else try { l = (await PH.all()) || []; } catch (e) { PHE = "Фото недоступны в приватном режиме."; }
  PHL.forEach(x => URL.revokeObjectURL(x.u));
  PHL = l.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.id - b.id).map(x => ({ id: x.id, d: x.d, u: URL.createObjectURL(x.blob) }));
}
const ents = () => {
  const ds = [...new Set([...PHL.map(x => x.d), ...Object.keys(S.ent)])].sort(), mk = (d, p, i, auto) => { const e = S.ent[d] || {}; return { d, o: O(d), p, i, auto, w: near(S.bw, d), t: near(S.waist, d), c: e.c, a: e.a, x: e.x }; };
  if (!ds.length) return [...new Set(S.bw.length ? [S.bw[0][0], S.bw[S.bw.length - 1][0]] : [])].map(d => mk(d, null, 0, 1));
  return ds.flatMap(d => { const p = PHL.filter(x => x.d === d); return (p.length ? p : [null]).map((x, i) => mk(d, x, i)); });
};
const entN = e => nice(e.d) + (e.i ? `, фото ${e.i + 1}` : "");
