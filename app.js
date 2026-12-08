/* app.js — le SCHERMATE di Autoregolazione (versione con pomodoro, feedback veloce, ritmo e mentore).
   Telefono: Oggi · Calendario · Esami · Settimana (barra in basso) + schermi sopra (timer, fine pomodoro, esame, piano,
   mentore, impostazioni) nella pila U.schermi. iPad e Mac (≥ 900 px): barra a sinistra, centro, mentore a destra;
   gli schermi diventano finestre. Ogni pulsante ha data-a="nome": l'azione sta nell'oggetto AZ.
   Il timer (timer.js) gira qui con un battito al secondo che aggiorna solo i numeri, senza ridisegnare la pagina. */
import * as D from "./dati.js?v=20261208191456";
import * as L from "./logica.js?v=20261208191456";
import * as P from "./push.js?v=20261208191456";
import * as T from "./timer.js?v=20261208191456";
import * as IA from "./ia.js?v=20261208191456";
import { pg, umore, MASCOTTE, EMOZIONI, FORME, COLORI, colEsame, grad } from "./personaggi.js?v=20261208191456";

const app = document.getElementById("app");
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const grande = () => matchMedia("(min-width: 900px)").matches;
const due = n => String(n).padStart(2, "0");
const mmss = s => `${due(Math.floor(s / 60))}:${due(Math.floor(s % 60))}`;

// ---------- stato dell'interfaccia (non salvato) ----------
const U = {
  vista: "oggi", giorno: L.oggi(), mese: L.oggi().slice(0, 7), sett: L.lunedi(L.oggi()), esame: null,
  schermi: [], foglio: null, fb: null, filtro: 0, bozzaEs: null, mPensa: false, mErrore: "",
  mentChiuso: localStorage.getItem("autoregolazione.mentChiuso") === "1", rimandati: new Set(),
};
const sopra = () => U.schermi[U.schermi.length - 1] || null;
const apri = s => { U.schermi.push(s); render(); const el = $(".schermo, .modale > .scatola"); if (el) el.scrollTop = 0; };
const chiudi = () => { U.schermi.pop(); render(); };

// ---------- dati ----------
const prof = () => D.leggi("profilo") || {};
const imp = () => T.imp(prof());
const esami = () => D.elenco("esame:").map(([k, v]) => ({ ...v, id: k.slice(6) }))
  .sort((a, b) => (a.ordine ?? 0) - (b.ordine ?? 0) || a.nome.localeCompare(b.nome));
const esame = id => { const v = id && D.leggi("esame:" + id); return v ? { ...v, id } : null; };
const SENZA = { nome: "Esame eliminato", forma: "cerchio", colore: "viola", materiali: [], argomenti: [] };
const esameDi = c => esame(c.esame) || SENZA;
const cicli = () => D.elenco("ciclo:").map(([k, v]) => ({ ...v, id: k.slice(6) }));
const ciclo = id => { const v = D.leggi("ciclo:" + id); return v ? { ...v, id } : null; };
const salvaEsame = e => { const { id, ...v } = e; D.scrivi("esame:" + id, v); };
const timer = () => D.leggi("timer") || T.fermo();
const scriviTimer = t => { D.scrivi("timer", t); aggiornaAvvisi(); };
const righe = c => L.righeDi(c, esameDi(c));

// ---------- colore dell'app ----------
const PALETTE = {
  iris: ["Iris", "#5B47E0", "#EEECFC", "91,71,224"],
  viola: ["Viola", "#7B3FE4", "#F1EAFD", "123,63,228"],
  indaco: ["Indaco", "#3D4FE0", "#E9ECFD", "61,79,224"],
  verde: ["Verde", "#13977F", "#E1F5F0", "19,151,127"],
};
function applicaColore() {
  const p = PALETTE[prof().colore] || PALETTE.iris, r = document.documentElement.style;
  r.setProperty("--acc", p[1]); r.setProperty("--acc-chiaro", p[2]); r.setProperty("--acc-rgb", p[3]);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#FFFFFF");
}

// ---------- icone ----------
const svg = (d, cls = "ico") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  ingr: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  indietro: svg('<path d="M15 18l-6-6 6-6"/>'),
  pausa: svg('<path d="M9 5v14M15 5v14" stroke-width="3"/>'),
  play: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>`,
  ricomincia: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  stop: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>`,
  salta: svg('<path d="M5 4l10 8-10 8z"/><path d="M19 5v14"/>'),
  mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  invia: svg('<path d="M12 19V5M5 12l7-7 7 7"/>'),
  piu: svg('<path d="M12 5v14M5 12h14"/>', "ico"),
  matita: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>'),
  aggiorna: svg('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
  oggi: svg('<path d="M4 11l8-7 8 7v9H4z"/>'),
  cal: svg('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
  esami: svg('<path d="M5 5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0-2 2z"/><path d="M5 20a2 2 0 0 0 2 1h12v-3"/>'),
  sett: svg('<path d="M5 19v-6M12 19V6M19 19v-9"/>'),
};
/** il quadrante: anello (frazione che resta) e, nel timer grande, le 60 tacche */
function quadrante(frac, r, sw, tacche) {
  const cx = r + sw / 2 + (tacche ? 2 : 0), Lc = 2 * Math.PI * r, W = 2 * cx;
  const tk = tacche ? Array.from({ length: 60 }, (_, k) => {
    const a = k / 60 * 2 * Math.PI, l = k % 5 ? 4 : 9, r1 = r - sw / 2 - 7, r2 = r1 - l;
    return `<line x1="${(cx + r1 * Math.sin(a)).toFixed(1)}" y1="${(cx - r1 * Math.cos(a)).toFixed(1)}" x2="${(cx + r2 * Math.sin(a)).toFixed(1)}" y2="${(cx - r2 * Math.cos(a)).toFixed(1)}" stroke="rgba(255,255,255,${k % 5 ? .35 : .8})" stroke-width="${k % 5 ? 1.5 : 2.5}" stroke-linecap="round"/>`;
  }).join("") : "";
  return `<svg viewBox="0 0 ${W} ${W}"><circle cx="${cx}" cy="${cx}" r="${r}" stroke="rgba(255,255,255,.2)" stroke-width="${sw}" fill="none"/>
    <circle data-arco="${Lc.toFixed(1)}" cx="${cx}" cy="${cx}" r="${r}" stroke="#fff" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-dasharray="${Lc.toFixed(1)}" stroke-dashoffset="${(Lc * (1 - frac)).toFixed(1)}" transform="rotate(-90 ${cx} ${cx})"/>${tk}</svg>`;
}
const spark = (v, c) => {
  if (v.length < 2) return `<svg viewBox="0 0 90 26"></svg>`;
  const mx = Math.max(...v), mn = Math.min(...v), W = 90, H = 26;   // più in alto = più veloce (meno minuti)
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${v.map((x, i) => `${(3 + i * (W - 6) / (v.length - 1)).toFixed(1)},${(3 + (x - mn) / ((mx - mn) || 1) * (H - 6)).toFixed(1)}`).join(" ")}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
};
const COL_T = { su: "#1F9D6B", giu: "#E5484D", "": "#B9B5CC" };

// =====================================================================
// PEZZI COMUNI
// =====================================================================
/** il titolo di un pomodoro: «Mappa 6, 3 capitoli e 2 schede» */
function titoloP(c) {
  const rr = righe(c).filter(r => (r.arg || r.cosa || "").trim());
  if (!rr.length) return (c.obiettivo || c.testo || c.racconto || esameDi(c).nome || "Pomodoro").split("\n")[0];
  const parte = r => r.q ? `${L.numero(r.q)} ${(r.q === 1 && r.unita) || r.cosa || r.unita || ""}`.trim() : (r.cosa || "");
  const args = [...new Set(rr.map(r => (r.arg || "").trim()).filter(Boolean))];
  if (args.length <= 1) { const p = rr.map(parte).filter(Boolean).join(" e "); return args[0] ? (p ? `${args[0]}, ${p}` : args[0]) : L.maiusc(p); }
  return args.join(" e ");
}
const delGiorno = g => L.delGiorno(cicli(), g);
const chiusiDel = g => L.chiusi(delGiorno(g));
function voceP(c, piuEsami) {
  const e = esameDi(c);
  return `<button class="voceG" data-a="apriP" data-id="${c.id}"><i class="punto" style="background:${colEsame(e)[1]}"></i>
    <div class="t"><b>${esc(titoloP(c))}</b><span>${L.ora(L.inizioDi(c))}${piuEsami ? " · " + esc(e.nome) : ""}</span></div><em>${c.qualita ?? ""}</em></button>`;
}
function vociDaFare(g) {
  const t = timer(), out = [];
  for (const p of t.daCompilare || []) if (L.dataISO(new Date(p.inizio)) === g)
    out.push(`<button class="voceG daFare" data-a="compila" data-i="${esc(p.inizio)}"><i class="punto"></i><div class="t"><b>${esc(p.obiettivo || esame(p.esame)?.nome || "Pomodoro")}</b><span>${L.ora(new Date(p.inizio))} · ${p.min}′</span></div><em>Compila</em></button>`);
  for (const c of delGiorno(g).filter(c => c.stato === "aperto"))
    out.push(`<button class="voceG daFare" data-a="apriP" data-id="${c.id}"><i class="punto"></i><div class="t"><b>${esc(c.obiettivo || esameDi(c).nome)}</b><span>${L.ora(L.inizioDi(c))} · ciclo aperto</span></div><em>Compila</em></button>`);
  return out.join("");
}
function listaGiorno(g) {
  const ch = chiusiDel(g), piu = new Set(ch.map(c => c.esame)).size > 1;
  return vociDaFare(g) + ch.map(c => voceP(c, piu)).join("");
}
/** ore di studio e qualità media di un giorno */
function numeriGiorno(g) {
  const ch = chiusiDel(g);
  return { n: ch.length, min: L.minutiTot(ch), q: L.media(ch, "qualita") };
}
/** il ritmo di oggi confrontato con il solito (tutti i giorni prima di oggi) */
function ritmoOggi(g = L.oggi()) {
  const oggiC = chiusiDel(g), prima = L.chiusi(cicli()).filter(c => L.giornoDi(c) < g);
  const sol = Object.fromEntries(L.ritmo(prima, esameDi).map(r => [r.unita, r.valore]));
  return L.ritmo(oggiC, esameDi).map(r => ({ ...r, solito: sol[r.unita], verso: L.rispetto(r.valore, sol[r.unita]) }));
}

// ---------- la card del timer (Oggi, telefono) e la barra (Mac) ----------
function cardTimer() {
  const t = timer(), e = esame(t.esame);
  if (!t.fase) return `<button class="inizia" data-a="nuovoP"><span class="piu">${I.piu}</span><b>Inizia un pomodoro</b></button>`;
  const r = T.resta(t), tit = t.fase === "studio" ? esc(e?.nome || "Pomodoro") : t.fase === "lunga" ? "Pausa lunga" : "Pausa";
  const sotto = t.fase === "studio" ? esc(t.obiettivo || "") : t.va ? "Alzati e stacca" : "Pronta quando vuoi";
  return `<button class="timerCard ${t.fase}" data-a="apriTimer"><div class="mini">${quadrante(r / t.durata, 26, 5)}<b data-resta>${mmss(r)}</b></div>
    <div class="t"><b>${tit}</b><span>${sotto}</span></div>${e && t.fase === "studio" ? pg(e.forma, "#fff") : ""}</button>`;
}
function barraTimer() {
  const t = timer(), e = esame(t.esame);
  if (!t.fase) return `<button class="barraT ferma" data-a="nuovoP"><span class="bt">${I.piu}</span><div class="t"><b>Inizia un pomodoro</b></div></button>`;
  const r = T.resta(t);
  const tit = t.fase === "studio" ? esc(e?.nome || "Pomodoro") : t.fase === "lunga" ? "Pausa lunga" : "Pausa";
  const sotto = t.fase === "studio" ? esc(t.obiettivo || "") : (t.daCompilare || []).length ? "Hai un pomodoro da compilare" : "Alzati e stacca";
  return `<div class="barraT ${t.fase}"><div class="mini">${quadrante(r / t.durata, 24, 5)}<b data-resta>${mmss(r)}</b></div>
    <button class="t" data-a="apriTimer"><b>${tit}</b><span>${sotto}</span></button>
    <button class="bt" data-a="playT" aria-label="${t.va ? "Pausa" : "Avvia"}">${t.va ? I.pausa : I.play}</button>
    <button class="bt" data-a="${t.fase === "studio" ? "stopT" : "saltaT"}" aria-label="${t.fase === "studio" ? "Termina il pomodoro" : "Salta la pausa"}">${t.fase === "studio" ? I.stop : I.salta}</button></div>`;
}

// =====================================================================
// SCHERMATE
// =====================================================================
function vistaOggi() {
  const g = L.oggi(), d = L.daISO(g), N = numeriGiorno(g), E = esami();
  const testa = `<div class="testa"><h1>${L.maiusc(L.GIORNI[d.getDay()])} ${d.getDate()}</h1><div class="azioniT">
    <button class="icona masc" data-a="mentore" aria-label="Il mentore: com'è andata oggi">${MASCOTTE()}</button>
    <button class="icona" data-a="impostazioni" aria-label="Impostazioni">${I.ingr}</button></div></div>
    <div class="sub">${N.n ? `${L.oreMin(N.min)} di studio` : "Ancora nessun pomodoro"}</div>`;
  if (!E.length) return `<div class="pag">${testa}<div class="vuotoG">${MASCOTTE()}Per iniziare crea il tuo primo esame.<button class="btn" style="margin-top:16px" data-a="nuovoEsame">Crea un esame</button></div></div>${barraTab()}`;
  return `<div class="pag">${testa}${cardTimer()}<div class="lista">${listaGiorno(g)}</div>
    <button class="link muto aggiungiP" data-a="passato">+ Aggiungi un pomodoro già fatto</button></div>${barraTab()}`;
}
function barraTab() {
  const T2 = [["oggi", "Oggi", I.oggi], ["calendario", "Calendario", I.cal], ["esami", "Esami", I.esami], ["settimana", "Settimana", I.sett]];
  return `<nav class="tab">${T2.map(([k, n, i]) => `<button class="${U.vista === k ? "on" : ""}" data-a="vai" data-v="${k}" aria-label="${n}">${i}</button>`).join("")}</nav>`;
}

// ---------- calendario ----------
function calendario(conBarre) {
  const [a, m] = U.mese.split("-").map(Number), primo = new Date(a, m - 1, 1);
  const vuoti = (primo.getDay() + 6) % 7, nG = new Date(a, m, 0).getDate(), cc = L.chiusi(cicli()), E = esami(), g0 = L.oggi();
  let celle = L.GIORNI_BREVI.map(g => `<div class="g">${g}</div>`).join("");
  for (let i = 0; i < vuoti; i++) celle += `<div></div>`;
  for (let d = 1; d <= nG; d++) {
    const g = `${a}-${due(m)}-${due(d)}`, delG = cc.filter(c => L.giornoDi(c) === g), min = L.minutiTot(delG), al = min ? Math.min(.16 + min / 300, 1) : 0;
    const st = min ? `background:rgba(var(--acc-rgb),${al.toFixed(2)});${al > .55 ? "color:#fff;" : ""}` : "";
    const barre = conBarre && min ? `<div class="bb">${E.map(e => { const x = L.minutiTot(delG.filter(c => c.esame === e.id)); return x ? `<i style="flex:${x};background:${colEsame(e)[1]}"></i>` : ""; }).join("")}</div>` : "";
    celle += `<button class="d ${g === g0 ? "oggi" : ""} ${g === U.giorno ? "sel" : ""}" data-a="giorno" data-g="${g}" aria-label="${d} ${L.MESI[m - 1]}"><span style="${st}">${d}</span>${barre}</button>`;
  }
  const meseMin = L.minutiTot(cc.filter(c => L.giornoDi(c).startsWith(U.mese)));
  const N = numeriGiorno(U.giorno);
  return `<div class="testa"><div><h1>${L.maiusc(L.MESI[m - 1])}</h1><div class="sub">${meseMin ? `${L.oreMin(meseMin)} di studio` : String(a)}</div></div>
      <div class="navMese"><button data-a="mese" data-d="-1" aria-label="Mese prima">‹</button><button data-a="mese" data-d="1" aria-label="Mese dopo">›</button></div></div>
    <div class="mese">${celle}</div>
    <div class="sez">${L.titoloGiorno(U.giorno)}${N.n ? `<small>${L.oreMin(N.min)}</small>` : ""}</div>
    <div class="lista" style="margin-top:4px">${listaGiorno(U.giorno) || `<div class="vuoto">Nessun pomodoro.</div>`}</div>
    ${U.giorno <= L.oggi() ? `<button class="link muto aggiungiP" data-a="passato" data-g="${U.giorno}">+ Aggiungi un pomodoro già fatto</button>` : ""}`;
}

// ---------- settimana ----------
function graficoGiorni(giorni, cc, E) {
  const per = giorni.map(g => E.map(e => [e, L.minutiTot(cc.filter(c => c.esame === e.id && L.giornoDi(c) === g))]).filter(([, m]) => m));
  const max = Math.max(60, ...per.map(p => p.reduce((s, [, m]) => s + m, 0)));
  const W = 420, H = 170, bw = 30;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ore di studio per giorno">${per.map((p, i) => {
    let y = H - 22; const x = 24 + i * (W - 48) / 6 - bw / 2;
    const pz = p.map(([e, m]) => { const hh = m / max * (H - 44); y -= hh; return `<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${Math.max(hh - 2, 1).toFixed(1)}" rx="5" fill="${colEsame(e)[1]}"/>`; }).join("");
    const tot = p.reduce((s, [, m]) => s + m, 0);
    return pz + (tot ? `<text x="${x + bw / 2}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="11" fill="#8C88A3" font-weight="600">${L.oreMin(tot)}</text>` : "")
      + `<text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle" font-size="12" fill="#8C88A3" font-weight="600">${L.GIORNI_BREVI[i]}</text>`;
  }).join("")}</svg>`;
}
function lavorare(cc, quanti = 3) {
  const r = L.ricorrenti(cc).slice(0, quanti);
  return r.length ? r.map(x => `<div class="lav"><p><i class="giu">✕</i><span>${esc(x.testo)}</span>${x.n > 1 ? `<em>${x.n} volte</em>` : ""}</p>${x.come ? `<p><i style="color:var(--blu)">→</i><span>${esc(x.come)}</span></p>` : ""}</div>`).join("")
    : `<div class="vuoto">Ancora niente da migliorare.</div>`;
}
function settimana() {
  const lun = U.sett, dom = L.piuGiorni(lun, 6), giorni = Array.from({ length: 7 }, (_, i) => L.piuGiorni(lun, i));
  const tutti = cicli(), cc = L.chiusi(tutti).filter(c => { const g = L.giornoDi(c); return g >= lun && g <= dom; });
  const E = esami(), d1 = L.daISO(lun), d2 = L.daISO(dom);
  const range = d1.getMonth() === d2.getMonth() ? `${d1.getDate()} – ${d2.getDate()} ${L.MESI[d2.getMonth()]}` : `${L.dataBreve(lun)} – ${L.dataBreve(dom)}`;
  const perE = E.map(e => [e, L.minutiTot(cc.filter(c => c.esame === e.id))]).filter(([, m]) => m).sort((a, b) => b[1] - a[1]);
  const sc = L.scoperte(tutti);
  return `<div class="testa"><div><h1>Settimana</h1><div class="sub">${range}</div></div>
      <div class="navMese"><button data-a="sett" data-d="-7" aria-label="Settimana prima">‹</button><button data-a="sett" data-d="7" aria-label="Settimana dopo">›</button></div></div>
    <div class="numeri"><div><b>${L.oreMin(L.minutiTot(cc))}</b><span>studio</span></div><div><b>${cc.length}</b><span>pomodori</span></div>
      <div><b>${L.numero(L.media(cc, "qualita"))}</b><span>qualità</span></div><div><b>${L.numero(L.media(cc, "emozioni"))}</b><span>emozioni</span></div></div>
    <div class="grafico">${graficoGiorni(giorni, cc, E)}</div>
    ${perE.length > 1 ? `<div class="leg">${perE.map(([e, m]) => `<span><i style="background:${colEsame(e)[1]}"></i>${esc(e.nome)} ${L.oreMin(m)}</span>`).join("")}</div>` : ""}
    <div class="sez">Su cosa lavorare</div>${lavorare(cc)}
    <div class="sez">Scoperte</div>${sc.length ? sc.map(s => `<div class="scoperta"><b>${esc(s.tit)}</b><span>${esc(s.testo)}</span></div>`).join("")
      : `<div class="vuoto">Arrivano dopo 8 pomodori: ne hai ${L.chiusi(tutti).length}.</div>`}`;
}

// ---------- esami ----------
function vistaEsami() {
  const E = esami();
  return `<div class="pag"><div class="testa"><h1>Esami</h1><button class="icona" data-a="nuovoEsame" aria-label="Nuovo esame">${I.piu}</button></div>
    ${E.map(e => { const g = e.data ? L.giorniA(e.data) : null, min = L.minutiTot(L.chiusi(cicli().filter(c => c.esame === e.id)));
      return `<button class="esCard" style="background:${grad(e)}" data-a="apriEsame" data-id="${e.id}"><b>${esc(e.nome)}</b>
        <span>${[e.data && g >= 0 ? (g === 0 ? "oggi" : `tra ${g} ${g === 1 ? "giorno" : "giorni"}`) : "", min ? `${L.oreMin(min)} di studio` : ""].filter(Boolean).join(", ") || "&nbsp;"}</span>${pg(e.forma, colEsame(e)[2], umore(8))}</button>`; }).join("")
      || `<div class="vuotoG">${MASCOTTE()}Nessun esame.<button class="btn" style="margin-top:16px" data-a="nuovoEsame">Crea un esame</button></div>`}</div>${barraTab()}`;
}
const STATI = ["da fare", "studiato", "da ripassare", "ripassato", "so farlo"];
function paginaEsame(e) {
  const g = e.data ? L.giorniA(e.data) : null;
  const tutti = cicli().filter(c => c.esame === e.id), da = [null, L.piuGiorni(L.oggi(), -30), L.piuGiorni(L.oggi(), -6)][U.filtro];
  const cc = L.chiusi(tutti).filter(c => !da || L.giornoDi(c) >= da);
  const rit = L.ritmo(cc, esameDi), tempo = L.tempoPerArg(cc, esameDi), maxT = tempo[0]?.[1] || 1;
  const piano = D.leggi("piano:" + e.id);
  const info = e.data ? `${L.dataBreve(e.data)}${g > 0 ? `, tra ${g} ${g === 1 ? "giorno" : "giorni"}` : g === 0 ? ", oggi" : ""}` : "Data da decidere";
  const ultimi = L.ordina(L.chiusi(tutti)).reverse().slice(0, 5);
  return `<div class="esTesta" style="background:${grad(e)}"><h1>${esc(e.nome)}</h1><span>${info}</span>${pg(e.forma, colEsame(e)[2], umore(8))}</div>
    <div class="seg" role="tablist">${["Sempre", "Mese", "Settimana"].map((t, k) => `<button class="${U.filtro === k ? "sel" : ""}" data-a="filtro" data-i="${k}" role="tab" aria-selected="${U.filtro === k}">${t}</button>`).join("")}</div>
    <div class="sez">Ritmo</div>
    ${rit.length ? rit.map(r => { const v = L.tendenza(r.serie); return `<div class="ritmo"><b>${esc(L.conArticolo(r.unita))}</b>${spark(r.serie.slice(-10), COL_T[v])}<em class="${v}">${L.minPer(r.valore)}</em></div>`; }).join("")
      : `<div class="vuoto">Appare quando nel pomodoro scrivi quante cose hai fatto e in quanti minuti.</div>`}
    <div class="sez">Tempo${cc.length ? `<small>${L.oreMin(L.minutiTot(cc))} in tutto</small>` : ""}</div>
    ${tempo.length ? tempo.slice(0, 8).map(([t, m]) => `<div class="tempoA"><b>${esc(t)}</b><i style="width:${(m / maxT * 100).toFixed(0)}%"></i><span>${L.oreMin(m)}</span></div>`).join("")
      : `<div class="vuoto">Ancora nessun pomodoro${U.filtro ? " in questo periodo" : ""}.</div>`}
    ${piano?.file?.length ? `<div class="sez">Piano<small>aggiornato il ${L.dataBreve(L.dataISO(new Date(piano.aggiornato)))}</small></div>
      ${piano.file.map((f, i) => `<button class="pianoF" data-a="apriPiano" data-id="${e.id}" data-i="${i}">${esc(f.nome)}<span class="muto">›</span></button>`).join("")}` : ""}
    ${(e.argomenti || []).length ? `<div class="sez">Argomenti<small>${e.argomenti.filter(a => a.stato === 4).length} su ${e.argomenti.length} «so farlo»</small></div>
      ${e.argomenti.map((a, i) => `<button class="argR" data-a="statoArg" data-e="${e.id}" data-i="${i}">${esc(a.nome)}<span class="stato s${a.stato || 0}">${STATI[a.stato || 0]}</span></button>`).join("")}` : ""}
    <div class="sez">Su cosa lavorare</div>${lavorare(cc)}
    ${ultimi.length ? `<div class="sez">Ultimi pomodori</div><div class="lista" style="margin-top:0">${ultimi.map(c => voceP(c)).join("")}</div>` : ""}`;
}
const testaEsame = e => `<div class="testa"><button class="icona" data-a="indietro" aria-label="Indietro">${I.indietro}</button><button class="icona" data-a="modEsame" data-id="${e.id}" aria-label="Modifica l'esame">${I.matita}</button></div>`;

// ---------- il piano (Markdown, solo da leggere) ----------
function mdHtml(md) {
  const riga = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*(.+?)\*/g, "$1<i>$2</i>").replace(/`(.+?)`/g, "<code>$1</code>")
    .replace(/(https?:\/\/[^\s)<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const out = []; let lista = false, tab = null;
  const chiudiL = () => { if (lista) { out.push("</ul>"); lista = false; } };
  const chiudiT = () => { if (tab) { out.push(`<table>${tab.map((r, i) => `<tr>${r.map(c => i ? `<td>${riga(c)}</td>` : `<th>${riga(c)}</th>`).join("")}</tr>`).join("")}</table>`); tab = null; } };
  for (const r of (md || "").split("\n")) {
    if (/^\s*\|/.test(r)) { chiudiL(); if (/^\s*\|[\s|:-]+\|\s*$/.test(r)) continue; (tab = tab || []).push(r.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim())); continue; }
    chiudiT();
    const h = r.match(/^(#{1,3})\s+(.*)/);
    if (h) { chiudiL(); out.push(`<h${h[1].length}>${riga(h[2])}</h${h[1].length}>`); continue; }
    const li = r.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/);
    if (li) { if (!lista) { out.push("<ul>"); lista = true; } out.push(`<li>${riga(li[1])}</li>`); continue; }
    chiudiL();
    if (r.trim()) out.push(`<p>${riga(r)}</p>`);
  }
  chiudiL(); chiudiT();
  return `<div class="md">${out.join("")}</div>`;
}

// =====================================================================
// TIMER (schermo intero)
// =====================================================================
function schermoTimer() {
  const t = timer(), I2 = imp(), e = esame(t.esame);
  if (!t.fase) { U.schermi = U.schermi.filter(s => s.tipo !== "timer"); return ""; }
  const r = T.resta(t), f = t.fase, giro = Math.max(I2.ogni, 1), pos = ((t.n - 1) % giro) + 1;
  const pall = Array.from({ length: giro }, (_, k) => `<i class="${k + 1 < pos || (k + 1 === pos && f !== "studio") ? "f" : k + 1 === pos ? "ora" : ""}"></i>`).join("");
  const cosa = f === "studio" ? `<button data-a="cambiaP"><b>${esc(e?.nome || "Pomodoro")}</b><span>${esc(t.obiettivo || "Scrivi l'obiettivo")}</span></button>`
    : `<b>${f === "lunga" ? "Pausa lunga" : "Pausa"}</b><span>${t.va ? "Alzati e stacca" : "Parte quando vuoi"}</span>`;
  const sx = f === "studio" ? `<button data-a="ricominciaT" aria-label="Ricomincia">${I.ricomincia}</button>` : `<button data-a="finisciT" aria-label="Finisci qui la sessione">${I.stop}</button>`;
  const dx = f === "studio" ? `<button data-a="stopT" aria-label="Termina il pomodoro adesso">${I.stop}</button>` : `<button data-a="saltaT" aria-label="Salta la pausa">${I.salta}</button>`;
  return `<div class="timer ${f}" role="dialog" aria-label="Timer"><div class="testa"><button class="icona" data-a="indietro" aria-label="Indietro">${I.indietro}</button>
      <button class="icona" data-a="impPomodoro" aria-label="Impostazioni del pomodoro">${I.ingr}</button></div>
    <div class="pallini" aria-label="Pomodoro ${pos} di ${giro}">${pall}</div>
    <div class="quadrante">${quadrante(r / t.durata, 118, 10, true)}<b data-resta>${mmss(r)}</b></div>
    <div class="cosa">${cosa}</div>
    ${f !== "studio" && (t.daCompilare || []).length ? `<button class="compila" data-a="compila" data-i="${esc(t.daCompilare[t.daCompilare.length - 1].inizio)}">Compila il pomodoro</button>` : ""}
    <div class="comandi">${sx}<button class="gioca" data-a="playT" aria-label="${t.va ? "Pausa" : "Avvia"}">${t.va ? I.pausa : I.play}</button>${dx}</div></div>`;
}
// ---------- minuti: − [numero da scrivere] + ----------
const NOMI_MIN = { studio: "Studio", pausa: "Pausa", lunga: "Pausa lunga", ogni: "Pausa lunga ogni" };
/** una riga con − numero + ; «dove» = "ip" (impostazioni) oppure "fm" (foglio Nuovo pomodoro) */
function rigaMin(dove, k, v, passo, u = "′") {
  return `<div class="rigaI">${NOMI_MIN[k]}<div class="passo"><button data-a="${dove}" data-k="${k}" data-d="-${passo}" aria-label="Meno">−</button>
    <label class="num"><input type="number" inputmode="numeric" min="${T.LIMITI[k][0]}" max="${T.LIMITI[k][1]}" data-${dove}="${k}" value="${v}" aria-label="${NOMI_MIN[k]}${u ? " in minuti" : ""}">${u ? `<span>${u}</span>` : ""}</label>
    <button data-a="${dove}" data-k="${k}" data-d="${passo}" aria-label="Più">+</button></div></div>`;
}
const uguale = (a, b) => ["studio", "pausa", "lunga", "ogni"].every(k => +a[k] === +b[k]);
/** i pulsanti degli intervalli: «dove» = "int" (impostazioni, con modifica) oppure "intN" (foglio) */
function intervalli(dove, val) {
  const L2 = imp().intervalli || [], mod = dove === "int" && U.modInt;
  return `<div class="preset">${L2.map((x, i) => `<button class="${!mod && uguale(x, val) ? "sel" : ""}" data-a="${mod ? "viaInt" : dove}" data-i="${i}">${mod ? "× " : ""}${esc(x.nome)}${x.nome.includes(`${x.studio}/${x.pausa}`) ? "" : ` <span>${x.studio}/${x.pausa}</span>`}</button>`).join("")}
    ${dove === "int" ? (mod ? `<button class="piano" data-a="modInt">Fatto</button>` : `${L2.some(x => uguale(x, val)) ? "" : `<button class="piano" data-a="salvaInt">+ Salva questo</button>`}${L2.length ? `<button class="piano" data-a="modInt">Modifica</button>` : ""}`) : ""}</div>`;
}
function impPomodoro() {
  const M = imp(), mac = T.mac();
  const tg = (k, t, sotto = "") => `<label class="rigaI"><span>${t}${sotto ? `<small>${sotto}</small>` : ""}</span><input type="checkbox" class="int" data-ip="${k}" ${M[k] ? "checked" : ""}></label>`;
  return `<div class="pag senzaTab">${grande() ? `<h2>Pomodoro</h2>` : `<div class="testa"><button class="icona" data-a="indietro" aria-label="Indietro">${I.indietro}</button></div><h1>Pomodoro</h1>`}
    <div class="sez" style="margin-top:18px">I tuoi intervalli</div>${intervalli("int", M)}
    <div class="elenco">${rigaMin("ip", "studio", M.studio, 5)}${rigaMin("ip", "pausa", M.pausa, 1)}${rigaMin("ip", "lunga", M.lunga, 5)}${rigaMin("ip", "ogni", M.ogni, 1, "")}
      ${tg("autoPausa", "Pausa automatica")}${tg("autoStudio", "Studio automatico")}
      ${tg("musica", "Ferma la musica", mac ? "" : "Quando suona, si ferma ciò che stai ascoltando o guardando")}
      ${mac && M.musica ? tg("comandoMac", "Con il comando «Pausa musica»", "Sul Mac serve il comando rapido: vedi la guida") : ""}
      ${tg("schermo", "Schermo acceso")}
      <div class="sez" style="margin-top:20px">Suono</div>
      ${T.SUONI.map(s => `<button class="rigaI" data-a="suono" data-v="${s}">${s}<span class="${M.suono === s ? "" : "muto"}" style="color:${M.suono === s ? "var(--acc)" : ""}">${M.suono === s ? "✓" : ""}</span></button>`).join("")}</div></div>`;
}

// =====================================================================
// FINE POMODORO (feedback in una schermata)
// =====================================================================
const EMO = EMOZIONI.map(e => e[0]);
/** il pomodoro chiuso più recente prima di «inizio» (per il «ti eri detto» e i voti di partenza) */
function precedente(inizio, salta) {
  return L.ordina(L.chiusi(cicli())).filter(c => c.inizio < inizio && c.id !== salta).pop() || null;
}
/** l'ultimo «la prossima volta» scritto prima di «inizio» */
const dettoPrima = (inizio, salta) => L.ordina(L.chiusi(cicli())).filter(c => c.inizio < inizio && c.id !== salta && (c.come || "").trim()).pop()?.come.trim() || "";
function nuovaBozza(base, modo) {
  const prima = precedente(base.inizio, base.id);
  return {
    modo, id: base.id || null, pend: base.pend || null, esame: base.esame, inizio: base.inizio, durata: base.durata || imp().studio,
    obiettivo: base.obiettivo || "", detto: base.detto ?? dettoPrima(base.inizio, base.id), fatto: base.fatto || null,
    testo: base.testo || "", righe: (base.righe || []).map(r => ({ ...r })), aMano: !!base.righe?.length, diviso: base.testo || "",
    q: base.qualita ?? prima?.qualita ?? null, e: base.emozioni ?? prima?.emozioni ?? null, parole: [...(base.parole || [])],
    funz: base.funz || "", migl: base.migl || "", come: base.come || "", attivo: "q", pensa: false, rec: false,
  };
}
function apriFeedback(b) {
  U.fb = b;
  if (!U.schermi.some(s => s.tipo === "fb")) U.schermi.push({ tipo: "fb" });
  render();
  const el = $(".schermo, .modale > .scatola"); if (el) el.scrollTop = 0;
}
/** ritmo di una riga rispetto al solito dell'esame (senza il pomodoro che stai scrivendo) */
function ritmoRiga(r, b) {
  if (!r.q || !r.min || !r.unita) return "";
  const v = r.min / r.q, altri = cicli().filter(c => c.esame === b.esame && c.id !== b.id);
  const sol = L.ritmo(altri, esameDi).find(x => x.unita === r.unita.toLowerCase())?.valore;
  return `<small class="${L.rispetto(v, sol)}">${L.minPer(v)} a ${esc(r.unita.toLowerCase())}</small>`;
}
function feedback() {
  const b = U.fb, G = grande(), t = timer();
  const dieci = k => `<div class="dieci ${G && b.attivo === k ? "attivo" : ""}" role="radiogroup" aria-label="${k === "q" ? "Qualità" : "Emozioni"}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button class="${b[k] === n ? "sel" : ""}" data-a="votoF" data-k="${k}" data-v="${n}" role="radio" aria-checked="${b[k] === n}">${n}</button>`).join("")}</div>`;
  const rr = b.pensa ? `<div class="pensa">Metto in ordine…</div>` : b.righe.map((r, i) => `<button class="rigaR ${r.min ? "" : "manca"}" data-a="modRiga" data-i="${i}"><b>${esc(r.arg || "—")}</b><span>${esc(r.q ? `${L.numero(r.q)} ${(r.q === 1 && r.unita) || r.cosa || r.unita || ""}` : r.cosa || "")}</span><em>${r.min ? r.min + "′" : "min?"}</em>${ritmoRiga(r, b)}</button>`).join("");
  const sottoR = b.pensa ? "" : `<div class="sottoRighe"><button class="link muto" data-a="nuovaRiga">+ riga</button>${b.aviso ? `<span class="muto" style="font-size:13px">${esc(b.aviso)}</span>` : ""}${b.testo.trim() && b.testo !== b.diviso && b.aMano ? `<button class="link" data-a="riordina">Rimetti in ordine</button>` : ""}</div>`;
  const quando = b.modo === "nuovo" ? "" : (() => {
    const d = new Date(b.inizio);
    return `<div class="scelteEs">${esami().map(e => `<button class="${b.esame === e.id ? "sel" : ""}" style="${b.esame === e.id ? `background:${colEsame(e)[1]}` : ""}" data-a="esameF" data-id="${e.id}">${esc(e.nome)}</button>`).join("")}</div>
      <div class="quando"><input type="date" data-q="data" value="${L.dataISO(d)}" max="${L.oggi()}" aria-label="Giorno"><input type="time" data-q="ora" value="${L.ora(d)}" aria-label="Ora di inizio">
      <div class="passoMin"><button data-a="durF" data-d="-5" aria-label="Meno 5 minuti">−</button><b>${b.durata}′</b><button data-a="durF" data-d="5" aria-label="Più 5 minuti">+</button></div></div>`;
  })();
  const chip = t.fase && t.fase !== "studio" && b.modo === "nuovo" ? `<span class="pausaChip ${t.fase === "lunga" ? "lunga" : ""} ${t.va ? "" : "ferma"}">☕ <span data-resta>${mmss(T.resta(t))}</span></span>` : "";
  const titolo = b.modo === "nuovo" ? "Pomodoro finito" : b.modo === "passato" ? "Pomodoro già fatto" : "Pomodoro";
  const sx = `${quando}${b.detto ? `<div class="detto"><p>${esc(b.detto)}</p><div class="tre" role="group" aria-label="L'hai fatto?">${[["si", "✓", "Sì"], ["parte", "≈", "In parte"], ["no", "✕", "No"]].map(([k, s, n]) => `<button class="${k} ${b.fatto === k ? "sel" : ""}" data-a="fatto" data-v="${k}" aria-label="${n}" aria-pressed="${b.fatto === k}">${s}</button>`).join("")}</div></div>` : ""}
    <div class="racconto"><textarea id="testoF" data-f="testo" placeholder="Cosa hai fatto?" aria-label="Cosa hai fatto">${esc(b.testo)}</textarea><button class="mic ${b.rec ? "reg" : ""}" data-a="mic" aria-label="${b.rec ? "Ferma la dettatura" : "Detta"}">${I.mic}</button></div>
    <div class="righe">${rr}</div>${sottoR}`;
  const dx = `<div class="voto"><span>Qualità</span>${dieci("q")}</div><div class="voto"><span>Emozioni</span>${dieci("e")}</div>
    <div class="parole">${EMO.map(p => `<button class="${b.parole.includes(p) ? "sel" : ""}" data-a="parolaF" data-p="${p}" aria-pressed="${b.parole.includes(p)}">${p}</button>`).join("")}</div>
    <div class="tre3">${[["funz", "✓", "var(--verde)", "Ha funzionato"], ["migl", "✕", "var(--rosso)", "Da migliorare"], ["come", "→", "var(--blu)", "La prossima volta"]].map(([k, s, c, ph]) => `<label class="campo3"><i style="background:${c}" aria-hidden="true">${s}</i><input data-f="${k}" value="${esc(b[k])}" placeholder="${ph}" aria-label="${ph}" enterkeyhint="done"></label>`).join("")}</div>`;
  const testa = `<div class="testa"><h2>${titolo}</h2>${chip}</div>`;
  const elimina = b.modo === "modifica" ? `<button class="link elimina" data-a="eliminaP">Elimina il pomodoro</button>` : "";
  if (G) return `<div class="fb fbMac">${testa}<div class="due"><div>${sx}</div><div>${dx}</div></div>
    <div class="bottoni"><button class="btn piano" data-a="piuTardi">${b.modo === "nuovo" ? "Più tardi" : "Annulla"}</button><button class="btn" data-a="salvaF">Salva</button></div>
    <div class="tasti"><kbd>1</kbd>–<kbd>0</kbd> voti &nbsp; <kbd>⏎</kbd> salva &nbsp; <kbd>fn</kbd><kbd>fn</kbd> detta</div>${elimina}</div>`;
  return `<div class="pag senzaTab fb"><div class="testa" style="min-height:0;margin-bottom:6px"><button class="link muto" data-a="piuTardi">${b.modo === "nuovo" ? "Più tardi" : "Annulla"}</button></div>${testa}${sx}${dx}<button class="btn" data-a="salvaF">Salva</button>${elimina}</div>`;
}
function foglioRiga() {
  const f = U.foglio, r = f.r;
  return `<div class="tt"><b>${f.i == null ? "Nuova riga" : "Riga"}</b><button class="link" data-a="chiudiFoglio">Annulla</button></div>
    <div class="duo"><label class="campo"><span>Argomento</span><input data-r="arg" value="${esc(r.arg)}" placeholder="Mappa 6"></label>
      <label class="campo"><span>Cosa</span><input data-r="cosa" value="${esc(r.cosa)}" placeholder="schede"></label></div>
    <div class="duo"><label class="campo"><span>Quante</span><input data-r="q" type="number" inputmode="decimal" min="0" step="any" value="${r.q ?? ""}"></label>
      <label class="campo"><span>Una sola si chiama</span><input data-r="unita" value="${esc(r.unita || "")}" placeholder="scheda"></label></div>
    <label class="campo"><span>Minuti</span><input data-r="min" type="number" inputmode="numeric" min="0" value="${r.min ?? ""}"></label>
    <button class="btn" data-a="salvaRiga">${f.i == null ? "Aggiungi" : "Fatto"}</button>
    ${f.i != null ? `<button class="btn piano" style="color:var(--rosso)" data-a="viaRiga">Togli la riga</button>` : ""}`;
}

// =====================================================================
// NUOVO POMODORO (foglio) e ESAME (editor)
// =====================================================================
function foglioNuovo() {
  const f = U.foglio, M = imp();
  return `<div class="tt"><b>${f.cambia ? "Cosa stai facendo" : "Nuovo pomodoro"}</b><button class="link" data-a="chiudiFoglio">Annulla</button></div>
    <div class="scelteEs">${esami().map(e => `<button class="${f.esame === e.id ? "sel" : ""}" style="${f.esame === e.id ? `background:${colEsame(e)[1]}` : ""}" data-a="esameN" data-id="${e.id}">${esc(e.nome)}</button>`).join("")}</div>
    <label class="campo"><span>Obiettivo</span><input data-n="obiettivo" value="${esc(f.obiettivo)}" placeholder="Cosa vuoi aver fatto alla fine?" enterkeyhint="go"></label>
    ${f.cambia ? "" : `${intervalli("intN", f.min)}<div class="elenco minuti">${rigaMin("fm", "studio", f.min.studio, 5)}${rigaMin("fm", "pausa", f.min.pausa, 1)}
    ${f.piu ? `${rigaMin("fm", "lunga", f.min.lunga, 5)}${rigaMin("fm", "ogni", f.min.ogni, 1, "")}` : `<button class="link muto lunga" data-a="piuMin">Pausa lunga ${f.min.lunga}′ ogni ${f.min.ogni} pomodori</button>`}</div>`}
    <button class="btn" data-a="iniziaP">${f.cambia ? "Fatto" : `Inizia · ${f.min.studio}′`}</button>`;
}
function editorEsame() {
  const b = U.bozzaEs, col = COLORI[b.colore] || COLORI.arancio;
  return `<div class="pag senzaTab"><div class="testa"><button class="link" data-a="chiudiEditor">Annulla</button><button class="link" data-a="salvaEsame">Salva</button></div>
    <h1 style="margin-top:6px">${b.nuovo ? "Nuovo esame" : "Modifica esame"}</h1>
    <div style="width:96px;height:96px;margin:12px auto 0">${pg(b.forma, col[1], { guance: true })}</div>
    <label class="campo"><span>Nome</span><input data-be="nome" value="${esc(b.nome)}" placeholder="Es. Fisica II"></label>
    <label class="campo"><span>Data dell'esame</span><input type="date" data-be="data" value="${b.data || ""}"></label>
    <div class="campo"><span>Personaggio</span><div class="colori">${FORME.map(f => `<button class="${b.forma === f ? "sel" : ""}" style="width:46px;height:46px;border-radius:12px" data-a="formaEs" data-v="${f}" aria-label="${f}">${pg(f, col[1])}</button>`).join("")}</div></div>
    <div class="campo"><span>Colore</span><div class="colori">${Object.entries(COLORI).map(([k, c]) => `<button class="${b.colore === k ? "sel" : ""}" data-a="coloreEs" data-v="${k}" style="background:linear-gradient(135deg,${c[0]},${c[1]})" aria-label="${k}"></button>`).join("")}</div></div>
    <div class="campo"><span>Argomenti</span>${b.argomenti.map((a, i) => `<div style="display:flex;gap:6px;margin-top:6px"><input data-ba="${i}" value="${esc(a.nome)}" placeholder="Es. MT06 Dipolo" aria-label="Argomento" style="flex:1;border:none;background:var(--campo);border-radius:12px;padding:11px 12px;font-size:16px"><button class="icona" data-a="viaArg" data-i="${i}" aria-label="Togli">×</button></div>`).join("")}
      <button class="link" data-a="piuArg">+ Argomento</button></div>
    <button class="btn" data-a="salvaEsame" style="margin-top:22px">Salva</button>
    ${b.nuovo ? "" : `<button class="link elimina" style="display:block;margin:14px auto 0;color:var(--rosso)" data-a="eliminaEsame">Elimina l'esame</button>`}</div>`;
}

// =====================================================================
// IMPOSTAZIONI
// =====================================================================
function impostazioni() {
  const p = prof(), n = p.notifiche || {}, st = P.statoNotifiche(), M = imp(), ia = { modello: "sonnet", tetto: 5, ...(p.ia || {}) };
  const uso = D.leggi("ia:uso:" + L.oggi().slice(0, 7)) || { euro: 0 };
  const statoTesto = { attive: "Attive su questo dispositivo", bloccate: "Bloccate: riattivale dalle impostazioni dell'iPhone", "serve-installazione": "Prima aggiungi l'app alla schermata Home, poi aprila da lì", "non-supportate": "Questo browser non le supporta" }[st] || "";
  return `<div class="pag senzaTab"><div class="testa">${grande() ? `<h2>Impostazioni</h2>` : `<button class="icona" data-a="indietro" aria-label="Indietro">${I.indietro}</button>`}</div>${grande() ? "" : `<h1>Impostazioni</h1>`}
    <div class="sez">Colore</div>
    <div class="colori">${Object.entries(PALETTE).map(([k, c]) => `<button class="${(p.colore || "iris") === k ? "sel" : ""}" style="background:${c[1]}" data-a="coloreApp" data-v="${k}" aria-label="${c[0]}"></button>`).join("")}</div>
    <div class="elenco"><button class="rigaI" data-a="impPomodoro">Pomodoro<span class="val">${M.studio}′ / ${M.pausa}′ ›</span></button></div>
    <div class="sez">Notifiche</div>
    ${st === "da-attivare" ? `<button class="btn" data-a="attivaNotifiche">Attiva le notifiche</button>` : `<div class="vuoto" style="padding-top:4px">${esc(statoTesto)}</div>`}
    <div class="elenco" style="margin-top:4px"><label class="rigaI">Fine del pomodoro e della pausa<input type="checkbox" class="int" data-not="timer" ${n.timer !== false ? "checked" : ""}></label>
      <label class="rigaI">Revisione della domenica<input type="checkbox" class="int" data-not="domenica" ${n.domenica !== false ? "checked" : ""}></label>
      ${n.domenica !== false ? `<label class="rigaI">Alle ore<input type="time" data-not="oraDomenica" value="${n.oraDomenica || "18:00"}" style="border:none;background:var(--campo);border-radius:10px;padding:7px 10px;font-size:16px"></label>` : ""}</div>
    <div class="sez">Mentore</div>
    <div class="seg" style="margin-top:6px">${[["sonnet", "Sonnet"], ["opus", "Opus"]].map(([k, t]) => `<button class="${ia.modello === k ? "sel" : ""}" data-a="modello" data-v="${k}">${t}</button>`).join("")}</div>
    <div class="elenco"><div class="rigaI"><span>Tetto del mese<small>Speso a ${L.MESI[new Date().getMonth()]}: ${L.numero(uso.euro, 2)} €</small></span>
      <div class="passo"><button data-a="tetto" data-d="-1" aria-label="Meno">−</button><b>${ia.tetto} €</b><button data-a="tetto" data-d="1" aria-label="Più">+</button></div></div></div>
    <div class="sez">Account</div>
    <div class="vuoto" style="padding-top:4px">${D.PROVA ? "Modalità prova: i dati restano su questo dispositivo" : esc(D.chiSei()?.email || "")}</div>
    <button class="btn piano" data-a="esci">${D.PROVA ? "Esci dalla prova" : "Esci"}</button></div>`;
}

// =====================================================================
// MENTORE
// =====================================================================
const chiaveM = () => "mentore:" + L.oggi();
const DOMANDE = ["Cosa noti?", "Cosa cambio domani?", "Sono in linea col piano?"];
function testoMentore(t) {
  const righe2 = (t || "").split("\n"), out = []; let ul = false, fonte = "";
  for (const r of righe2) {
    if (/^\s*fonti?:/i.test(r)) { fonte = r.replace(/^\s*fonti?:\s*/i, ""); continue; }
    const li = r.match(/^\s*[-•*]\s+(.*)/);
    if (li) { if (!ul) { out.push("<ul>"); ul = true; } out.push(`<li>${esc(li[1])}</li>`); continue; }
    if (ul) { out.push("</ul>"); ul = false; }
    if (r.trim()) out.push(`<p>${esc(r)}</p>`);
  }
  if (ul) out.push("</ul>");
  return out.join("") + (fonte ? `<span class="fonte">${esc(fonte)}</span>` : "");
}
function mentore(mac) {
  const st = D.leggi(chiaveM()) || { chat: [] }, N = numeriGiorno(L.oggi());
  const chiesti = st.chat.filter(m => m.ruolo === "io").map(m => m.testo);
  const corpo = st.chat.map(m => m.ruolo === "io" ? `<div class="mia">${esc(m.testo)}</div>` : `<div class="risp">${testoMentore(m.testo)}${m.locale ? `<span class="fonte">Senza IA: ${esc(m.locale)}</span>` : ""}</div>`).join("");
  return `<div class="testa"><div class="chi">${mac ? "" : `<button class="icona" data-a="indietro" aria-label="Indietro">${I.indietro}</button>`}${MASCOTTE()}<h2>Mentore</h2></div>
      ${st.chat.length && !U.mPensa ? `<button class="icona" data-a="rigenera" aria-label="Rifai il riepilogo di oggi">${I.aggiorna}</button>` : ""}</div>
    ${mac || !N.n ? "" : `<div class="tre-num"><div><b>${L.oreMin(N.min)}</b><span>studio</span></div><div><b>${N.n}</b><span>${N.n === 1 ? "pomodoro" : "pomodori"}</span></div><div><b>${L.numero(N.q)}</b><span>qualità media</span></div></div>`}
    ${corpo || (U.mPensa ? "" : `<div class="risp">${N.n ? "Tocca una domanda o scrivimi." : "Quando avrai fatto qualche pomodoro, qui ti dico com'è andata e cosa fare domani."}</div>`)}
    ${U.mPensa ? `<div class="risp pensa">Ci penso…</div>` : ""}
    <div class="chiedi">${DOMANDE.filter(t => !chiesti.includes(t)).map(t => `<button data-a="chiedi" data-t="${t}" ${U.mPensa ? "disabled" : ""}>${t}</button>`).join("")}</div>
    <form class="scrivi" data-form="mentore"><input id="domandaM" placeholder="Chiedi al mentore" aria-label="Chiedi al mentore" enterkeyhint="send" autocomplete="off"><button type="submit" aria-label="Invia" ${U.mPensa ? "disabled" : ""}>${I.invia}</button></form>`;
}
/** i dati che il mentore legge: oggi in dettaglio, le ultime due settimane in breve, il ritmo, il piano */
function contesto() {
  const g = L.oggi(), tutti = cicli(), E = esami(), out = [];
  const descr = c => {
    const e = esameDi(c), rr = righe(c);
    return `- ${L.ora(L.inizioDi(c))} ${e.nome}, ${c.durata}′${c.obiettivo ? `, obiettivo «${c.obiettivo}»` : ""}${c.detto ? `; si era detto «${c.detto}» → ${({ si: "fatto", parte: "in parte", no: "non fatto" })[c.fatto] || "non segnato"}` : ""}
  risultato: ${rr.map(r => `${r.arg ? r.arg + ": " : ""}${r.q ? `${r.q} ${r.cosa || r.unita}` : r.cosa}${r.min ? ` in ${r.min}′` : ""}${r.q && r.min ? ` (${L.minPer(r.min / r.q)} a ${r.unita})` : ""}`).join("; ") || "—"}${c.testo || c.racconto ? `\n  racconto: «${(c.testo || c.racconto).slice(0, 400)}»` : ""}
  qualità ${c.qualita ?? "–"}, emozioni ${c.emozioni ?? "–"}${c.parole?.length ? ` (${c.parole.join(", ")})` : ""}${c.funz ? `\n  ✓ ${c.funz}` : ""}${c.migl ? `\n  ✕ ${c.migl}` : ""}${c.come ? `\n  → ${c.come}` : ""}`;
  };
  const d = L.daISO(g);
  out.push(`OGGI: ${L.GIORNI[d.getDay()]} ${L.titoloGiorno(g).split(" ").slice(1).join(" ")} ${d.getFullYear()}, ore ${L.ora(new Date())}`);
  const oggiC = L.chiusi(L.delGiorno(tutti, g));
  out.push(oggiC.length ? `Pomodori di oggi (${oggiC.length}, ${L.oreMin(L.minutiTot(oggiC))}):\n${oggiC.map(descr).join("\n")}` : "Oggi ancora nessun pomodoro.");
  const ro = ritmoOggi(g);
  if (ro.length) out.push(`Ritmo di oggi rispetto al solito: ${ro.map(r => `${r.unita} ${L.minPer(r.valore)}${r.solito ? ` (di solito ${L.minPer(r.solito)})` : " (prima volta)"}`).join("; ")}`);
  const giorni = [];
  for (let i = 1; i <= 14; i++) { const gg = L.piuGiorni(g, -i), cc = L.chiusi(L.delGiorno(tutti, gg)); if (cc.length) giorni.push(`- ${L.titoloGiorno(gg)}: ${cc.length} pomodori, ${L.oreMin(L.minutiTot(cc))}, qualità ${L.numero(L.media(cc, "qualita"))}; ${[...new Set(cc.map(titoloP))].slice(0, 4).join(" · ")}`); }
  out.push(giorni.length ? `Ultimi 14 giorni:\n${giorni.join("\n")}` : "Negli ultimi 14 giorni nessun pomodoro.");
  for (const e of E) {
    const cc = L.chiusi(tutti.filter(c => c.esame === e.id));
    const gE = e.data ? L.giorniA(e.data) : null;
    const rit = L.ritmo(cc, esameDi);
    out.push(`ESAME ${e.nome}${e.data ? ` — il ${L.dataBreve(e.data)} (${gE >= 0 ? `tra ${gE} giorni` : "passato"})` : ""}: ${cc.length} pomodori in tutto, ${L.oreMin(L.minutiTot(cc))}.${rit.length ? `\n  Ritmo di sempre: ${rit.map(r => `${r.unita} ${L.minPer(r.valore)} (${r.n} volte, tendenza ${({ su: "più veloce", giu: "più lento" })[L.tendenza(r.serie)] || "stabile"})`).join("; ")}` : ""}`);
    const ric = L.ricorrenti(cc).slice(0, 3);
    if (ric.length) out.push(`  Da migliorare più spesso: ${ric.map(x => `«${x.testo}» (${x.n})`).join("; ")}`);
    const pi = D.leggi("piano:" + e.id);
    if (pi?.file?.length) out.push(`  PIANO di ${e.nome} (aggiornato ${L.dataISO(new Date(pi.aggiornato))}):\n${pi.file.map(f => `### ${f.nome}\n${f.testo}`).join("\n").slice(0, 7000)}`);
  }
  const pg2 = D.leggi("piano:generale");
  if (pg2?.file?.length) out.push(`CHI SONO E I MIEI OBIETTIVI:\n${pg2.file.map(f => f.testo).join("\n").slice(0, 4000)}`);
  return out.join("\n\n");
}
function datiLocali() {
  const g = L.oggi(), N = numeriGiorno(g);
  return { n: N.n, ore: L.oreMin(N.min), q: N.q != null ? L.numero(N.q) : "", come: L.promemoria(cicli()),
    ritmo: ritmoOggi(g).filter(r => r.solito).map(r => ({ nome: L.conArticolo(r.unita).toLowerCase(), valore: L.minPer(r.valore), solito: L.minPer(r.solito), verso: r.verso })) };
}
async function chiediMentore(domanda, rifai = false) {
  if (U.mPensa) return;
  const st = rifai ? { chat: [] } : (D.leggi(chiaveM()) || { chat: [] });
  if (domanda) st.chat.push({ ruolo: "io", testo: domanda });
  D.scrivi(chiaveM(), st);
  U.mPensa = true; render(); scorriMentore();
  const r = await IA.chiama("mentore", { contesto: contesto(), chat: domanda ? st.chat.slice(0, -1) : [], domanda: domanda || "" });
  U.mPensa = false;
  const ora = D.leggi(chiaveM()) || st;
  if (r.ok && r.testo) ora.chat.push({ ruolo: "mentore", testo: r.testo });
  else if (!domanda) ora.chat.push({ ruolo: "mentore", testo: IA.mentoreLocale(datiLocali()), locale: IA.motivo(r.errore).toLowerCase() });
  else ora.chat.push({ ruolo: "mentore", testo: r.errore === "tetto" ? "Questo mese hai raggiunto il tetto di spesa che hai scelto: puoi alzarlo nelle Impostazioni." : `${IA.motivo(r.errore)}: per ora non posso rispondere alle domande. Ti dico solo i numeri: ${IA.mentoreLocale(datiLocali())}`, locale: r.errore === "tetto" ? "" : IA.motivo(r.errore).toLowerCase() });
  D.scrivi(chiaveM(), ora);
  render(); scorriMentore();
}
const scorriMentore = () => { const c = grande() ? $(".macR") : $(".schermo"); if (c) c.scrollTop = c.scrollHeight; };
/** apre il mentore: se oggi ci sono pomodori e non c'è ancora il riepilogo, lo chiede */
function avviaMentore() {
  const st = D.leggi(chiaveM());
  if (!st?.chat?.length && numeriGiorno(L.oggi()).n && !U.mPensa) chiediMentore("");
}

// =====================================================================
// iPAD E MAC
// =====================================================================
function lato() {
  const v = U.vista;
  return `<aside class="macL"><button class="marchio" data-a="mentoreMac" aria-label="${U.mentChiuso ? "Apri" : "Chiudi"} il mentore">${MASCOTTE()}Autoregolazione</button>
    <button class="${v === "oggi" ? "on" : ""}" data-a="vai" data-v="oggi">Oggi</button>
    <button class="${v === "calendario" ? "on" : ""}" data-a="vai" data-v="calendario">Calendario</button>
    <button class="${v === "settimana" ? "on" : ""}" data-a="vai" data-v="settimana">Settimana</button><div class="sep"></div>
    ${esami().map(e => `<button class="${v === "esame" && U.esame === e.id ? "on" : ""}" data-a="apriEsame" data-id="${e.id}">${pg(e.forma, colEsame(e)[1], umore(8))}${esc(e.nome)}</button>`).join("")}
    <button data-a="nuovoEsame" style="color:var(--muto)">+ Nuovo esame</button>
    <div class="fondo"><button data-a="impostazioni">${I.ingr}Impostazioni</button></div></aside>`;
}
function oggiMac() {
  const g = L.oggi(), N = numeriGiorno(g), ro = ritmoOggi(g);
  return `<h1>${L.titoloGiorno(g)}</h1><div class="sub">${N.n ? `${L.oreMin(N.min)} di studio${N.q != null ? `, qualità media ${L.numero(N.q)}` : ""}` : "Ancora nessun pomodoro"}</div>
    ${esami().length ? barraTimer() : `<div class="vuotoG">${MASCOTTE()}Per iniziare crea il tuo primo esame.<button class="btn" style="margin-top:16px;max-width:260px;margin-left:auto;margin-right:auto" data-a="nuovoEsame">Crea un esame</button></div>`}
    <div class="dueC"><div><div class="sez">Pomodori</div><div class="lista" style="margin-top:0">${listaGiorno(g) || `<div class="vuoto">Ancora nessuno.</div>`}</div>
      <button class="link muto" data-a="passato">+ Aggiungi un pomodoro già fatto</button></div>
      <div><div class="sez">Ritmo</div>${ro.length ? ro.map(r => `<div class="ritmo corto"><b>${esc(L.conArticolo(r.unita))}</b><em class="${r.verso}" title="${r.solito ? `di solito ${L.minPer(r.solito)}` : "prima volta"}">${L.minPer(r.valore)}</em></div>`).join("")
        : `<div class="vuoto">Appare quando nel pomodoro scrivi quante cose hai fatto e in quanti minuti.</div>`}</div></div>`;
}
function vistaGrande() {
  const v = U.vista;
  let centro;
  if (v === "calendario") centro = calendario(true);
  else if (v === "settimana") centro = settimana();
  else if (v === "esame") { const e = esame(U.esame); centro = e ? `<div class="testa" style="justify-content:flex-end;min-height:0"><button class="icona" data-a="modEsame" data-id="${e.id}" aria-label="Modifica l'esame">${I.matita}</button></div>${paginaEsame(e)}` : ""; }
  else centro = oggiMac();
  return `<div class="grande ${U.mentChiuso ? "senzaMentore" : ""}">${lato()}<main class="macC"><div class="interno">${centro}</div></main>${U.mentChiuso ? "" : `<aside class="macR ment">${mentore(true)}</aside>`}</div>`;
}

// =====================================================================
// DISEGNO
// =====================================================================
function schermoHtml(s) {
  switch (s.tipo) {
    case "timer": return schermoTimer();
    case "fb": return U.fb ? feedback() : "";
    case "esame": { const e = esame(s.id); return e ? `<div class="pag senzaTab">${testaEsame(e)}${paginaEsame(e)}</div>` : ""; }
    case "piano": { const p = D.leggi("piano:" + s.id), f = p?.file?.[s.i]; return f ? `<div class="pag senzaTab">${grande() ? "" : `<div class="testa"><button class="icona" data-a="indietro" aria-label="Indietro">${I.indietro}</button></div>`}${mdHtml(f.testo)}</div>` : ""; }
    case "mentore": return `<div class="pag senzaTab ment">${mentore(false)}</div>`;
    case "impo": return impostazioni();
    case "pomodoro": return impPomodoro();
    case "editor": return U.bozzaEs ? editorEsame() : "";
  }
  return "";
}
function render() {
  applicaColore();
  const G = grande();
  const pos = {}; for (const s of [".schermo", ".macC", ".macR", ".modale > .scatola", ".foglio"]) { const el = $(s); if (el) pos[s] = el.scrollTop; }
  const yPag = scrollY;
  let base = G ? vistaGrande() : U.vista === "calendario" ? `<div class="pag">${calendario(false)}</div>${barraTab()}` : U.vista === "esami" ? vistaEsami() : U.vista === "settimana" ? `<div class="pag">${settimana()}</div>${barraTab()}` : vistaOggi();
  let su = "";
  const s = sopra();
  if (s) {
    const h = schermoHtml(s);
    if (!h) { U.schermi.pop(); return render(); }
    if (s.tipo === "timer") su = h;
    else if (G) su = `<div class="modale" data-a="fuori"><div class="scatola ${s.tipo === "fb" ? "largo" : ""}" role="dialog" aria-modal="true">${h}</div></div>`;
    else su = `<div class="schermo" role="dialog" aria-modal="true">${h}</div>`;
  }
  let fo = "";
  if (U.foglio) fo = `<div class="velo" data-a="chiudiFoglio"></div><div class="foglio" role="dialog" aria-modal="true"><span class="maniglia"></span>${U.foglio.tipo === "riga" ? foglioRiga() : U.foglio.tipo === "nuovo" ? foglioNuovo() : foglioConferma()}</div>`;
  const fuoco = document.activeElement, idF = fuoco?.matches?.("input, textarea") ? (fuoco.id || fuoco.dataset.f || fuoco.dataset.r || fuoco.dataset.n) : null;
  const sel = idF ? [fuoco.selectionStart, fuoco.selectionEnd] : null;
  app.innerHTML = base + su + fo + (U.toast ? `<div class="toast" role="status">${esc(U.toast)}</div>` : "");
  for (const k in pos) { const el = $(k); if (el && U.tienePos !== false) el.scrollTop = pos[k]; }
  U.tienePos = true;
  if (!G && !s) scrollTo(0, yPag);
  if (idF) { const el = document.getElementById(idF) || $(`[data-f="${idF}"], [data-r="${idF}"], [data-n="${idF}"]`); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(...sel); } catch { /* campi numero */ } } }
  bloccaSfondo();
  aggiornaSchermoAcceso();
}
function foglioConferma() {
  const f = U.foglio;
  return `<div class="tt"><b>${esc(f.titolo)}</b></div><p>${esc(f.testo)}</p><button class="btn rosso" data-a="confermaSi">${esc(f.ok)}</button><button class="btn piano" data-a="chiudiFoglio">Annulla</button>`;
}
const chiedi = (titolo, testo, ok, azione) => { U.foglio = { tipo: "conferma", titolo, testo, ok, azione }; render(); };
let fermoA = null;
function bloccaSfondo() {
  const serve = !grande() && !!(U.foglio || sopra());
  const b = document.body;
  if (serve && fermoA === null) { fermoA = scrollY; Object.assign(b.style, { position: "fixed", top: -fermoA + "px", left: "0", right: "0", overflow: "hidden" }); }
  else if (!serve && fermoA !== null) { const y = fermoA; fermoA = null; Object.assign(b.style, { position: "", top: "", left: "", right: "", overflow: "" }); scrollTo(0, y); }
}
let toastT;
function mostra(t) { U.toast = t; render(); clearTimeout(toastT); toastT = setTimeout(() => { U.toast = ""; render(); }, 2200); }

// ---------- notifiche programmate ----------
let avvisiT;
function aggiornaAvvisi() {
  clearTimeout(avvisiT);
  avvisiT = setTimeout(() => {
    const lista = L.avvisi(cicli().map(c => ({ ...c, nomeEsame: esame(c.esame)?.nome })), prof());
    const t = timer(), n = prof().notifiche || {};
    if (t.fase && t.va && t.fine && n.timer !== false) {
      lista.push(t.fase === "studio"
        ? { chiave: "timer:" + t.fine, invio_alle: new Date(t.fine), titolo: "Pomodoro finito", testo: "Com'è andato? Compila il pomodoro." }
        : { chiave: "timer:" + t.fine, invio_alle: new Date(t.fine), titolo: "Pausa finita", testo: t.obiettivo ? `Si riparte: ${t.obiettivo}` : "Si riparte." });
    }
    P.programmaAvvisi(lista).catch(() => { });
  }, 800);
}

// =====================================================================
// IL BATTITO DEL TIMER (ogni secondo)
// =====================================================================
function battito() {
  const t = timer();
  if (t.fase && t.va) {
    const I2 = imp(), { t: n, eventi } = T.avanza(t, I2);
    if (eventi.length) {
      D.scrivi("timer", n); aggiornaAvvisi();
      const fine = new Date(t.fine).getTime(), recente = Date.now() - fine < 90000;
      if (recente) T.segnale(I2);
      const st = eventi.find(e => e.tipo === "studioFinito");
      if (st && recente && !U.fb) apriFeedback(nuovaBozza({ ...st.pomodoro, pend: st.pomodoro.inizio, durata: st.pomodoro.min }, "nuovo"));
      else render();
      return;
    }
  }
  // solo i numeri, senza ridisegnare
  const r = T.resta(t);
  document.querySelectorAll("[data-resta]").forEach(el => { el.textContent = mmss(r); });
  document.querySelectorAll("[data-arco]").forEach(el => { const Lc = +el.dataset.arco; el.setAttribute("stroke-dashoffset", (Lc * (1 - (t.durata ? r / t.durata : 0))).toFixed(1)); });
  if (t.fase) document.title = `${mmss(r)} · ${t.fase === "studio" ? "Studio" : "Pausa"}`; else if (document.title !== "Autoregolazione") document.title = "Autoregolazione";
}
function aggiornaSchermoAcceso() {
  const t = timer(), vede = grande() || sopra()?.tipo === "timer";
  T.schermo(!!(imp().schermo && t.fase && t.va && vede));
}

// =====================================================================
// AZIONI
// =====================================================================
const toglieDa = (t, inizio) => ({ ...t, daCompilare: (t.daCompilare || []).filter(p => p.inizio !== inizio) });
async function dividiTesto() {
  const b = U.fb; if (!b) return;
  const testo = b.testo.trim();
  if (!testo || testo === b.diviso) return;
  b.diviso = testo; b.pensa = true; b.aviso = ""; render();
  const tutti = cicli(), args = [...new Set(tutti.flatMap(c => righe(c).map(r => (r.arg || "").trim())).filter(Boolean))].slice(-40);
  const unita = [...new Set(tutti.flatMap(c => righe(c).map(r => (r.unita || "").trim())).filter(Boolean))];
  const r = await IA.chiama("dividi", { testo, esame: esame(b.esame)?.nome || "", durata: b.durata, argomenti: args, unita });
  if (U.fb !== b) return;
  const d = r.ok ? r.dati : IA.dividiLocale(testo, args);
  b.pensa = false;
  const rr = (d.righe || []).map(x => ({ arg: (x.arg || "").trim(), cosa: (x.cosa || "").trim(), q: x.q ?? null, unita: x.unita ? x.unita.trim().toLowerCase() : null, min: x.min ?? null }));
  if (rr.length === 1 && rr[0].min == null) rr[0].min = b.durata;       // una cosa sola = tutto il pomodoro
  b.righe = rr; b.aMano = false;
  if (!r.ok) b.aviso = rr.length ? "" : IA.motivo(r.errore) === "Modalità prova" ? "" : `${IA.motivo(r.errore)}: aggiungi le righe a mano`;
  for (const k of ["funz", "migl", "come"]) if (!b[k].trim() && d[k]) b[k] = d[k];
  render();
}
let riconosci = null;
const AZ = {
  vai: d => { U.vista = d.v; U.schermi = []; if (d.v === "calendario") U.giorno = U.giorno || L.oggi(); render(); scrollTo(0, 0); },
  indietro: () => chiudi(),
  fuori: (d, el, e) => { if (e.target === el) AZ.chiudiSopra(); },
  chiudiSopra: () => { const s = sopra(); if (!s) return; if (s.tipo === "fb") return AZ.piuTardi(); if (s.tipo === "editor") return AZ.chiudiEditor(); chiudi(); },
  impostazioni: () => apri({ tipo: "impo" }),
  impPomodoro: () => apri({ tipo: "pomodoro" }),
  giorno: d => { U.giorno = d.g; render(); },
  mese: d => { const [a, m] = U.mese.split("-").map(Number), x = new Date(a, m - 1 + +d.d, 1); U.mese = `${x.getFullYear()}-${due(x.getMonth() + 1)}`; render(); },
  sett: d => { U.sett = L.piuGiorni(U.sett, +d.d); render(); },
  apriEsame: d => { U.filtro = 0; if (grande()) { U.vista = "esame"; U.esame = d.id; U.schermi = []; U.tienePos = false; render(); } else apri({ tipo: "esame", id: d.id }); },
  filtro: d => { U.filtro = +d.i; render(); },
  statoArg: d => { const e = esame(d.e), a = e.argomenti[+d.i]; a.stato = ((a.stato || 0) + 1) % STATI.length; salvaEsame(e); render(); },
  apriPiano: d => apri({ tipo: "piano", id: d.id, i: +d.i }),
  mentore: () => { if (grande()) { U.mentChiuso = false; render(); } else apri({ tipo: "mentore" }); avviaMentore(); },
  mentoreMac: () => { U.mentChiuso = !U.mentChiuso; localStorage.setItem("autoregolazione.mentChiuso", U.mentChiuso ? "1" : "0"); render(); if (!U.mentChiuso) avviaMentore(); },
  chiedi: d => chiediMentore(d.t),
  rigenera: () => chiediMentore("", true),

  // --- timer ---
  nuovoP: () => {
    const E = esami(); if (!E.length) return AZ.nuovoEsame();
    const t = timer(), ult = t.esame || prof().ultimoEsame;
    T.sblocca();
    const M = imp();
    U.foglio = { tipo: "nuovo", esame: E.some(e => e.id === ult) ? ult : E[0].id, obiettivo: "", min: { studio: M.studio, pausa: M.pausa, lunga: M.lunga, ogni: M.ogni } }; render();
    setTimeout(() => $('[data-n="obiettivo"]')?.focus(), 250);
  },
  cambiaP: () => { const t = timer(); U.foglio = { tipo: "nuovo", cambia: true, esame: t.esame, obiettivo: t.obiettivo || "" }; render(); },
  esameN: d => { U.foglio.esame = d.id; render(); },
  piuMin: () => { U.foglio.piu = true; render(); },
  iniziaP: () => {
    const f = U.foglio; if (!f) return;
    document.querySelectorAll("[data-fm]").forEach(i => { if (f.min && i.value !== "") f.min[i.dataset.fm] = T.limita(i.dataset.fm, i.value); });
    T.sblocca();
    // i minuti scelti diventano quelli del timer (e la prossima volta riparti da qui)
    D.scrivi("profilo", { ...prof(), ultimoEsame: f.esame, ...(f.cambia ? {} : { pomodoro: { ...imp(), ...f.min } }) });
    const t = timer();
    if (f.cambia) scriviTimer({ ...t, esame: f.esame, obiettivo: f.obiettivo.trim() });
    else { scriviTimer(T.inizia(t, imp(), f.esame, f.obiettivo.trim())); U.foglio = null; if (!grande()) { U.schermi = [{ tipo: "timer" }]; } render(); return; }
    U.foglio = null; render();
  },
  apriTimer: () => { if (!timer().fase) return AZ.nuovoP(); if (sopra()?.tipo !== "timer") apri({ tipo: "timer" }); },
  playT: () => { const t = timer(); if (!t.fase) return; T.sblocca(); scriviTimer(T.pausaRiprendi(t)); render(); },
  ricominciaT: () => { scriviTimer(T.ricomincia(timer())); render(); },
  stopT: () => {
    const t = timer(); if (t.fase !== "studio") return;
    const { t: n, eventi } = T.terminaStudio(t, imp()); scriviTimer(n);
    const p = eventi.find(e => e.tipo === "studioFinito")?.pomodoro;
    if (p) apriFeedback(nuovaBozza({ ...p, pend: p.inizio, durata: p.min }, "nuovo")); else render();
  },
  saltaT: () => { T.sblocca(); scriviTimer(T.saltaPausa(timer(), imp())); render(); },
  finisciT: () => { scriviTimer(T.finisci(timer())); U.schermi = U.schermi.filter(s => s.tipo !== "timer"); render(); },
  compila: d => {
    const p = (timer().daCompilare || []).find(x => x.inizio === d.i); if (!p) return render();
    apriFeedback(nuovaBozza({ ...p, pend: p.inizio, durata: p.min }, "nuovo"));
  },
  // impostazioni del pomodoro
  int: d => { const x = imp().intervalli[+d.i]; if (x) salvaImp({ studio: x.studio, pausa: x.pausa, lunga: x.lunga, ogni: x.ogni }); },
  intN: d => { const x = imp().intervalli[+d.i]; if (x) { U.foglio.min = { studio: x.studio, pausa: x.pausa, lunga: x.lunga, ogni: x.ogni }; render(); } },
  ip: d => { const M = imp(); salvaImp({ [d.k]: T.limita(d.k, M[d.k] + +d.d) }); },
  fm: d => { const m = U.foglio.min; m[d.k] = T.limita(d.k, m[d.k] + +d.d); render(); },
  salvaInt: () => {
    const M = imp(), nome = (prompt("Come lo chiami?", `${M.studio}/${M.pausa}`) || "").trim(); if (!nome) return;
    salvaImp({ intervalli: [...M.intervalli, { nome: nome.slice(0, 20), studio: M.studio, pausa: M.pausa, lunga: M.lunga, ogni: M.ogni }] });
  },
  modInt: () => { U.modInt = !U.modInt; render(); },
  viaInt: d => { const M = imp(); salvaImp({ intervalli: M.intervalli.filter((_, i) => i !== +d.i) }); if (!imp().intervalli.length) U.modInt = false; render(); },
  suono: d => { salvaImp({ suono: d.v }); T.prova(d.v); },

  // --- fine pomodoro ---
  apriP: d => {
    const c = ciclo(d.id); if (!c) return;
    if (c.stato === "aperto") return apriFeedback(nuovaBozza({ ...c, durata: c.durataPrevista || 45, righe: righe(c), qualita: null, emozioni: null }, "modifica"));
    apriFeedback(nuovaBozza({ ...c, testo: c.testo ?? c.racconto ?? "", righe: righe(c) }, "modifica"));
  },
  passato: d => {
    const E = esami(); if (!E.length) return AZ.nuovoEsame();
    const g = d.g || L.oggi(), ora = g === L.oggi() ? new Date(Date.now() - imp().studio * 60000) : new Date(`${g}T15:00`);
    ora.setMinutes(Math.floor(ora.getMinutes() / 5) * 5, 0, 0);
    const ult = prof().ultimoEsame;
    apriFeedback(nuovaBozza({ esame: E.some(e => e.id === ult) ? ult : E[0].id, inizio: ora.toISOString(), durata: imp().studio }, "passato"));
  },
  fatto: d => { U.fb.fatto = U.fb.fatto === d.v ? null : d.v; render(); },
  votoF: d => { U.fb[d.k] = +d.v; U.fb.attivo = d.k === "q" ? "e" : "q"; render(); },
  parolaF: d => { const p = U.fb.parole, i = p.indexOf(d.p); i >= 0 ? p.splice(i, 1) : p.push(d.p); render(); },
  esameF: d => { U.fb.esame = d.id; render(); },
  durF: d => { U.fb.durata = Math.max(5, Math.min(240, U.fb.durata + +d.d)); render(); },
  riordina: () => { U.fb.diviso = ""; dividiTesto(); },
  nuovaRiga: () => { U.foglio = { tipo: "riga", i: null, r: { arg: U.fb.righe[U.fb.righe.length - 1]?.arg || "", cosa: "", q: null, unita: "", min: null } }; render(); },
  modRiga: d => { U.foglio = { tipo: "riga", i: +d.i, r: { ...U.fb.righe[+d.i] } }; render(); },
  salvaRiga: () => {
    const f = U.foglio, r = { arg: (f.r.arg || "").trim(), cosa: (f.r.cosa || "").trim(), q: f.r.q || null, unita: (f.r.unita || "").trim().toLowerCase() || null, min: f.r.min || null };
    if (!r.arg && !r.cosa) return mostra("Scrivi almeno l'argomento o cosa hai fatto");
    if (r.q && !r.unita) r.unita = r.cosa.toLowerCase();
    if (f.i == null) U.fb.righe.push(r); else U.fb.righe[f.i] = r;
    U.fb.aMano = true; U.foglio = null; render();
  },
  viaRiga: () => { U.fb.righe.splice(U.foglio.i, 1); U.fb.aMano = true; U.foglio = null; render(); },
  mic: () => {
    const b = U.fb, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (b.rec && riconosci) { riconosci.stop(); return; }
    if (!SR) { $("#testoF")?.focus(); return mostra(T.mac() ? "Premi due volte fn per dettare" : "Usa il microfono della tastiera"); }
    riconosci = new SR(); riconosci.lang = "it-IT"; riconosci.continuous = true; riconosci.interimResults = true;
    const inizio = b.testo ? b.testo.trim() + " " : "";
    riconosci.onresult = e => { b.testo = inizio + [...e.results].map(x => x[0].transcript).join(" ").trim(); const ta = $("#testoF"); if (ta) ta.value = b.testo; };
    riconosci.onend = () => { b.rec = false; riconosci = null; render(); dividiTesto(); };
    riconosci.onerror = () => { b.rec = false; riconosci = null; render(); };
    b.rec = true; render(); riconosci.start();
  },
  piuTardi: () => {
    if (riconosci) riconosci.abort();
    const b = U.fb;
    if (b?.modo === "nuovo") U.rimandati.add(b.pend);
    U.fb = null; U.schermi = U.schermi.filter(s => s.tipo !== "fb"); render();
  },
  salvaF: () => {
    const b = U.fb; if (!b) return;
    if (b.pensa) return mostra("Un attimo, sto mettendo in ordine");
    const base = b.id ? ciclo(b.id) || {} : {};
    const c = {
      ...base, esame: b.esame, inizio: b.inizio, durataPrevista: base.durataPrevista ?? b.durata, durata: b.durata, stato: "chiuso", pomo: true,
      obiettivo: (b.obiettivo || "").trim(), detto: b.detto || "", fatto: b.fatto, testo: b.testo.trim(), racconto: b.testo.trim(),
      righe: b.righe, qualita: b.q, emozioni: b.e, parole: b.parole, funz: b.funz.trim(), migl: b.migl.trim(), come: b.come.trim(),
    };
    const id = b.id || nuovoId(); D.scrivi("ciclo:" + id, c);
    if (b.pend) scriviTimer(toglieDa(timer(), b.pend));
    D.scrivi("profilo", { ...prof(), ultimoEsame: b.esame });
    U.fb = null; U.schermi = U.schermi.filter(s => s.tipo !== "fb");
    if (!grande() && b.modo === "nuovo" && timer().fase && !U.schermi.some(s => s.tipo === "timer")) U.schermi.push({ tipo: "timer" });
    mostra("Salvato");
  },
  eliminaP: () => chiedi("Eliminare il pomodoro?", "Non si può tornare indietro.", "Elimina", () => { D.scrivi("ciclo:" + U.fb.id, null); U.fb = null; U.schermi = U.schermi.filter(s => s.tipo !== "fb"); render(); }),

  // --- fogli ---
  chiudiFoglio: () => { U.foglio = null; render(); },
  confermaSi: () => { const a = U.foglio?.azione; U.foglio = null; a?.(); },

  // --- esami ---
  nuovoEsame: () => { U.bozzaEs = { nuovo: true, id: nuovoId(), nome: "", data: "", forma: FORME[esami().length % FORME.length], colore: Object.keys(COLORI)[(esami().length + 2) % 8], argomenti: [] }; apri({ tipo: "editor" }); },
  modEsame: d => { const e = esame(d.id); if (!e) return; U.bozzaEs = { ...e, argomenti: (e.argomenti || []).map(a => ({ ...a })) }; apri({ tipo: "editor" }); },
  formaEs: d => { U.bozzaEs.forma = d.v; render(); },
  coloreEs: d => { U.bozzaEs.colore = d.v; render(); },
  piuArg: () => { U.bozzaEs.argomenti.push({ id: nuovoId(), nome: "", stato: 0 }); render(); setTimeout(() => [...document.querySelectorAll("[data-ba]")].pop()?.focus(), 30); },
  viaArg: d => { U.bozzaEs.argomenti.splice(+d.i, 1); render(); },
  chiudiEditor: () => { U.bozzaEs = null; U.schermi = U.schermi.filter(s => s.tipo !== "editor"); render(); },
  salvaEsame: () => {
    const b = U.bozzaEs, nome = (b.nome || "").trim();
    if (!nome) return mostra("Scrivi il nome dell'esame");
    const { nuovo, ...e } = b;
    e.nome = nome; e.argomenti = b.argomenti.filter(a => (a.nome || "").trim()).map(a => ({ ...a, nome: a.nome.trim() }));
    e.materiali = e.materiali || [];
    if (nuovo) e.ordine = esami().length;
    salvaEsame(e);
    U.bozzaEs = null; U.schermi = U.schermi.filter(s => s.tipo !== "editor");
    if (nuovo) { if (grande()) { U.vista = "esame"; U.esame = e.id; } else { U.vista = "esami"; U.schermi = [{ tipo: "esame", id: e.id }]; } }
    render();
  },
  eliminaEsame: () => {
    const id = U.bozzaEs.id, n = cicli().filter(c => c.esame === id).length;
    chiedi("Eliminare l'esame?", n ? `Si cancellano anche i suoi ${n} pomodori. Non si può tornare indietro.` : "Non si può tornare indietro.", "Elimina", () => {
      cicli().filter(c => c.esame === id).forEach(c => D.scrivi("ciclo:" + c.id, null));
      D.scrivi("esame:" + id, null);
      U.bozzaEs = null; U.schermi = []; if (U.vista === "esame") U.vista = "oggi";
      render();
    });
  },

  // --- impostazioni ---
  coloreApp: d => { D.scrivi("profilo", { ...prof(), colore: d.v }); render(); },
  modello: d => { D.scrivi("profilo", { ...prof(), ia: { tetto: 5, ...(prof().ia || {}), modello: d.v } }); render(); },
  tetto: d => { const ia = { modello: "sonnet", tetto: 5, ...(prof().ia || {}) }; ia.tetto = Math.max(1, Math.min(30, ia.tetto + +d.d)); D.scrivi("profilo", { ...prof(), ia }); render(); },
  attivaNotifiche: async () => {
    try { await P.attivaNotifiche(); aggiornaAvvisi(); mostra("Notifiche attive"); }
    catch (e) { mostra(e.message === "Permesso non concesso" ? "Permesso non concesso" : "Non sono riuscito ad attivarle"); }
  },
  esci: async () => { if (D.PROVA) { location.href = location.pathname; return; } await D.esci(); location.reload(); },
};
function salvaImp(x) { D.scrivi("profilo", { ...prof(), pomodoro: { ...imp(), ...x } }); render(); }

// ---------- eventi ----------
app.addEventListener("click", e => {
  if (e.target.closest("a[href]")) return;               // i link (es. nel piano) si aprono e basta
  const t = e.target.closest("[data-a]");
  if (!t || t.disabled) return;
  if (t.dataset.a === "fuori" && e.target !== t) return;   // lo sfondo chiude solo se tocchi lo sfondo, non quello che c'è dentro
  const f = AZ[t.dataset.a];
  if (f) { e.preventDefault(); f(t.dataset, t, e); }
});
app.addEventListener("submit", e => {
  e.preventDefault();
  if (e.target.dataset.form === "mentore") { const i = $("#domandaM"), q = i.value.trim(); if (q) { i.value = ""; chiediMentore(q); } }
});
app.addEventListener("input", e => {
  const t = e.target, d = t.dataset;
  if (d.f && U.fb) U.fb[d.f] = t.value;
  if (d.r && U.foglio?.tipo === "riga") U.foglio.r[d.r] = t.type === "number" ? (t.value === "" ? null : Number(t.value.replace(",", "."))) : t.value;
  if (d.n && U.foglio?.tipo === "nuovo") U.foglio[d.n] = t.value;
  if (d.be !== undefined && U.bozzaEs) U.bozzaEs[d.be] = t.value;
  if (d.ba !== undefined && U.bozzaEs) U.bozzaEs.argomenti[+d.ba].nome = t.value;
});
app.addEventListener("change", e => {
  const t = e.target, d = t.dataset;
  if (d.f === "testo") dividiTesto();
  if (d.q && U.fb) {
    const v = new Date(U.fb.inizio), [a, m, g] = d.q === "data" ? t.value.split("-").map(Number) : [v.getFullYear(), v.getMonth() + 1, v.getDate()];
    const [h, mi] = d.q === "ora" ? t.value.split(":").map(Number) : [v.getHours(), v.getMinutes()];
    if (a && h != null) U.fb.inizio = new Date(a, m - 1, g, h, mi).toISOString();
    U.fb.detto = dettoPrima(U.fb.inizio, U.fb.id);
    render();
  }
  if (d.ip && t.type === "checkbox") salvaImp({ [d.ip]: t.checked });
  // i numeri scritti a mano: niente ridisegno (se no il tocco che segue, su + o Inizia, andrebbe perso)
  if (d.ip && t.type === "number") { const v = T.limita(d.ip, t.value); t.value = v; D.scrivi("profilo", { ...prof(), pomodoro: { ...imp(), [d.ip]: v } }); }
  if (d.fm && U.foglio?.min) {
    const v = T.limita(d.fm, t.value); t.value = v; U.foglio.min[d.fm] = v;
    const b = $('.foglio [data-a="iniziaP"]'); if (b && !U.foglio.cambia) b.textContent = `Inizia · ${U.foglio.min.studio}′`;
    $$(".foglio [data-a=intN]").forEach(x => x.classList.toggle("sel", uguale(imp().intervalli[+x.dataset.i] || {}, U.foglio.min)));
  }
  if (d.not) { const p = prof(), n = { ...(p.notifiche || {}) }; n[d.not] = t.type === "checkbox" ? t.checked : t.value; D.scrivi("profilo", { ...p, notifiche: n }); aggiornaAvvisi(); render(); }
});
addEventListener("keydown", e => {
  const scrivendo = document.activeElement?.matches?.("input, textarea, select");
  if (e.key === "Escape") { if (U.foglio) return AZ.chiudiFoglio(); if (sopra()) return AZ.chiudiSopra(); return; }
  if (U.fb && sopra()?.tipo === "fb" && !U.foglio) {
    const ta = document.activeElement?.tagName === "TEXTAREA";
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey || (!ta && !e.shiftKey))) { e.preventDefault(); if (ta) dividiTesto(); return AZ.salvaF(); }
    if (!scrivendo && /^[0-9]$/.test(e.key) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); return AZ.votoF({ k: U.fb.attivo, v: e.key === "0" ? 10 : +e.key }); }
    return;
  }
  if (U.foglio?.tipo === "nuovo" && e.key === "Enter" && !e.isComposing) { e.preventDefault(); return AZ.iniziaP(); }
  if (!scrivendo && !U.foglio && e.key === " " && timer().fase) { e.preventDefault(); AZ.playT(); }
});
matchMedia("(min-width: 900px)").addEventListener("change", () => { U.schermi = U.schermi.filter(s => s.tipo === "fb" || s.tipo === "editor"); render(); });
const campoTesto = el => el?.matches?.("input:not([type=checkbox]):not([type=radio]), textarea, select");
document.addEventListener("focusin", e => { if (campoTesto(e.target)) document.body.classList.add("scrive"); });
document.addEventListener("focusout", () => setTimeout(() => { if (!campoTesto(document.activeElement)) document.body.classList.remove("scrive"); }, 60));
D.suCambio(() => { if (!U.foglio && !campoTesto(document.activeElement)) { if (U.fb && !sopra()) U.fb = null; render(); } });
let giornoVisto = L.oggi();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  battito(); controllaDaCompilare(); aggiornaSchermoAcceso();
  if (L.oggi() !== giornoVisto) { giornoVisto = L.oggi(); U.giorno = L.oggi(); if (!U.fb && !U.foglio) render(); aggiornaAvvisi(); }
});
/** all'apertura: se un pomodoro è finito da poco e non l'hai compilato, la scheda si apre da sola */
function controllaDaCompilare() {
  if (U.fb || U.foglio) return;
  const t = timer(), p = (t.daCompilare || []).slice(-1)[0];
  if (!p || U.rimandati.has(p.inizio)) return;
  const finito = new Date(p.inizio).getTime() + p.min * 60000;
  if (Date.now() - finito < 30 * 60000) apriFeedback(nuovaBozza({ ...p, pend: p.inizio, durata: p.min }, "nuovo"));
}

// =====================================================================
// ACCESSO E AVVIO
// =====================================================================
function mostraAccesso(errore = "") {
  applicaColore();
  app.innerHTML = `<form class="accesso" id="accesso">${MASCOTTE()}<h1>Autoregolazione</h1>
    <p>Entra con il tuo solito account, lo stesso delle altre app.</p>
    <label class="campo"><span>Email</span><input type="email" id="accEmail" autocomplete="username" required></label>
    <label class="campo"><span>Password</span><input type="password" id="accPw" autocomplete="current-password" required></label>
    <div class="errore">${esc(errore)}</div>
    <button class="btn" type="submit">Entra</button>
    <button class="link" type="button" id="accDimenticata">Password dimenticata?</button>
    <a class="link" href="?prova">Provala senza account</a></form>`;
  $("#accesso").addEventListener("submit", async e => {
    e.preventDefault();
    try { await D.accedi($("#accEmail").value.trim(), $("#accPw").value); dopoAccesso(); }
    catch (err) { mostraAccesso(/Invalid login/i.test(err.message) ? "Email o password non corrette." : err.message); }
  });
  $("#accDimenticata").addEventListener("click", async () => {
    const email = $("#accEmail").value.trim(), errore = $("#accesso .errore");
    if (!email) { errore.textContent = "Scrivi prima la tua email."; $("#accEmail").focus(); return; }
    try { await D.recuperaPassword(email); errore.textContent = "Ti ho mandato un'email: apri il link per scegliere una nuova password."; }
    catch (err) { errore.textContent = err.message; }
  });
}
function mostraNuovaPassword(errore = "") {
  applicaColore();
  app.innerHTML = `<form class="accesso" id="nuovaPw">${MASCOTTE()}<h1>Nuova password</h1>
    <label class="campo"><span>Nuova password</span><input type="password" id="accPw" autocomplete="new-password" minlength="6" required></label>
    <div class="errore">${esc(errore)}</div><button class="btn" type="submit">Salva ed entra</button></form>`;
  $("#nuovaPw").addEventListener("submit", async e => {
    e.preventDefault();
    try { await D.nuovaPassword($("#accPw").value); avvio(); } catch (err) { mostraNuovaPassword(err.message); }
  });
}
function dopoAccesso() {
  if (!D.leggi("profilo")) D.scrivi("profilo", { colore: "iris", notifiche: { aperto: true, domenica: true, oraDomenica: "18:00", timer: true } });
  render();
  aggiornaAvvisi();
  if (P.statoNotifiche() === "attive") P.registraDispositivo().catch(() => { });
  setInterval(battito, 1000);
  battito(); controllaDaCompilare();
}
async function avvio() {
  if ("serviceWorker" in navigator && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) navigator.serviceWorker.register("sw.js").catch(() => { });
  if (D.RECUPERO) {
    const { data } = await D.sb.auth.getSession();
    history.replaceState(null, "", location.pathname);
    if (data.session) return mostraNuovaPassword();
  }
  const ok = await D.avvia();
  if (!ok) return mostraAccesso();
  if (D.PROVA && !D.leggi("profilo")) datiProva();
  dopoAccesso();
}

// ---------- dati di prova (?prova) ----------
function datiProva() {
  D.senzaRegistro(() => {
    const E = [
      { id: "fis", nome: "Fisica II", forma: "quadrato", colore: "acqua", data: L.piuGiorni(L.oggi(), 51),
        argomenti: [["MT01 Campo elettrico", 4], ["MT02 Gauss", 4], ["MT03 Potenziale", 3], ["MT04 Conduttori", 2], ["MT05 Condensatori", 1], ["MT06 Dipolo", 0]] },
      { id: "sd", nome: "Strumenti digitali", forma: "cerchio", colore: "arancio", data: "", argomenti: [] },
      { id: "an", nome: "Analisi 1", forma: "fiore", colore: "rosa", data: "", argomenti: [] },
      { id: "eco", nome: "Economia", forma: "nuvola", colore: "blu", data: "", argomenti: [] },
    ];
    E.forEach((e, i) => { const { id, argomenti, ...v } = e; D.scrivi("esame:" + id, { ...v, ordine: i, materiali: [], argomenti: argomenti.map(([nome, stato], j) => ({ id: id + j, nome, stato })) }); });
    let s = 7; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const pesca = l => l[Math.floor(r() * l.length)];
    const MIGL = [["Perso tempo a cercare la dispensa", "Apro la dispensa prima del timer"], ["Telefono sul tavolo", "Telefono in un'altra stanza"],
      ["Esercizi lenti dopo pranzo", "Dopo pranzo parto dalle schede"], ["Mi sono perso nei dettagli", "Prima le parole chiave, poi i dettagli"]];
    const FUNZ = ["Ripasso a voce prima delle schede", "Parole chiave subito in mappa", "Domande sul titolo prima di leggere", "Pausa vera, lontano dalla scrivania"];
    const pomodoro = (ini, rr, q, extra = {}) => {
      const [mi, co] = pesca(MIGL);
      D.scrivi("ciclo:p" + ini.getTime().toString(36), { esame: "fis", inizio: ini.toISOString(), durataPrevista: 25, durata: 25, stato: "chiuso", pomo: true,
        obiettivo: "", detto: "", fatto: pesca(["si", "si", "parte", null]), testo: "", racconto: "", righe: rr, qualita: q, emozioni: Math.max(3, Math.min(10, q + Math.round((r() - .5) * 3))),
        parole: [pesca(["Concentrato", "Motivato", "Sereno", "Stanco"])], funz: pesca(FUNZ), migl: mi, come: co, ...extra });
    };
    // due settimane: il ritmo delle schede migliora (da 14′ a 10′), gli esercizi restano lenti
    for (let g = -14; g <= -1; g++) {
      const giorno = L.piuGiorni(L.oggi(), g); if (L.daISO(giorno).getDay() === 0) continue;
      const k = (g + 14) / 13, mappa = `Mappa ${Math.min(5, 1 + Math.floor((g + 14) / 3))}`;
      for (let i = 0; i < 3 + Math.floor(r() * 3); i++) {
        const ini = L.daISO(giorno); ini.setHours(9 + i + (i > 2 ? 4 : 0), r() < .5 ? 0 : 30, 0, 0);
        const tipo = pesca(["schede", "schede", "capitoli", "esercizi", "voce"]);
        const rr = tipo === "schede" ? [{ arg: mappa, cosa: "schede", q: 2, unita: "scheda", min: Math.round(2 * (14 - 4 * k + (r() - .5) * 2)) }]
          : tipo === "capitoli" ? [{ arg: mappa, cosa: "capitoli", q: 3, unita: "capitolo", min: Math.round(3 * (8.5 - 1.8 * k)) }]
          : tipo === "esercizi" ? [{ arg: "Dipolo", cosa: "esercizi", q: 1, unita: "esercizio", min: Math.round(15 + r() * 5) }]
          : [{ arg: mappa, cosa: "domande a voce", q: 5, unita: "domanda", min: 20 }];
        pomodoro(ini, rr, Math.max(4, Math.min(10, Math.round(7 + (i < 3 ? .5 : -1) + (r() - .5) * 2))));
      }
    }
    // oggi: i pomodori dell'anteprima (solo quelli già passati)
    const OGGI = [["09:00", [{ arg: "Mappa 5", cosa: "schede", q: 2, unita: "scheda", min: 22 }], 8], ["09:30", [{ arg: "Mappa 5", cosa: "ripasso a voce", q: null, unita: null, min: 25 }], 7],
      ["10:00", [{ arg: "Mappa 6", cosa: "capitoli", q: 3, unita: "capitolo", min: 20 }, { arg: "Mappa 6", cosa: "ripasso a voce", q: null, unita: null, min: 5 }], 8],
      ["10:30", [{ arg: "Mappa 6", cosa: "schede", q: 2, unita: "scheda", min: 22 }], 8], ["14:30", [{ arg: "Dipolo", cosa: "esercizi", q: 1, unita: "esercizio", min: 21 }], 5],
      ["15:00", [{ arg: "Mappa 6", cosa: "schede", q: 2, unita: "scheda", min: 20 }], 9], ["15:30", [{ arg: "Mappa 6", cosa: "capitoli", q: 3, unita: "capitolo", min: 20 }], 8]];
    for (const [o, rr, q] of OGGI) {
      const [h, m] = o.split(":").map(Number), ini = L.daISO(L.oggi()); ini.setHours(h, m, 0, 0);
      if (ini.getTime() + 25 * 60000 < Date.now()) pomodoro(ini, rr, q, { obiettivo: rr[0].arg + ", " + rr[0].cosa });
    }
    D.scrivi("piano:fis", { aggiornato: new Date().toISOString(), file: [
      { nome: "Piano", testo: "# Fisica II — piano\n\n- Appello il 28 gennaio.\n- **Mappa 6 entro venerdì**, poi la scheda di autoverifica.\n- Ogni mattina i ripassi prima di tutto.\n\n| Blocco | Mappe | Verifica |\n|---|---|---|\n| A · Elettrostatica | MT01-06 | lunedì |\n| B · Correnti | MT07 | venerdì |" },
      { nome: "Metodo", testo: "# Fisica II — metodo\n\n- Richiamo attivo dalle mappe (parole chiave).\n- Schede del prof: svolgimenti, dimostrazioni, modelli.\n- Poi le schede di autoverifica come controllo." }] });
    D.scrivi("profilo", { colore: "iris", ultimoEsame: "fis", notifiche: { aperto: true, domenica: true, oraDomenica: "18:00", timer: true }, pomodoro: { ...T.BASE }, ia: { modello: "sonnet", tetto: 5 } });
  });
}

avvio();
