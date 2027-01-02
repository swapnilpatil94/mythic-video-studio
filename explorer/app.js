import { Panorama, Air, wrap } from "./engine.js";
import { Ambience } from "./sound.js";
import { plan, where, clock, tell } from "./live.js";
const $ = id => document.getElementById(id), body = document.body;
const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const KEY = "kathaaya-ramayana", save = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
save.seen ||= []; save.pins ||= [];
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
const still = matchMedia("(prefers-reduced-motion: reduce)");
const UI = {
  en: { live: "Live Ramlila", now: s => `Now: ${s}. Watch with everyone`, soon: t => `Next telling begins in ${t}`, begins: t => `The Ramlila begins in ${t}`, people: n => n > 1 ? `${n} have joined` : "", lamps: n => n === 1 ? "1 lamp lit" : n ? `${n} lamps lit` : "", lamp: "Light a lamp", lit: "Your lamp is lit", leave: "Leave", shareLive: "Watch the Ramlila with me, live", next: "Next", again: "Begin again", read: "Read", play: "Play the story", pause: "Pause", prev: "Previous place", mute: "Sound", share: "Share this place", gyro: "Look around by moving your phone", journey: "The Ramayana", sub: n => `${n} of ${scenes.length} places visited`, differs: "What the tellings say", reflect: "To think about", look: "Drag to look around", copied: "Link copied", fail: "This place could not load. Check your connection and try again.", src: s => `Valmiki Ramayana ${s}`, map: "Map of the journey", verse: "In Valmiki's words", path: "Rama's path", leapt: "Hanuman's leap", flew: "The flight home", mapnote: "Places follow living tradition. Valmiki names them but gives no map. Heights: Mapzen and SRTM. Coast and rivers: Natural Earth.", sarga: "Source: the Valmiki Ramayana in Sanskrit. The story was checked against the open IIT Kanpur text and M. N. Dutt's English translation (1891 to 1894), and the verse numbers follow IIT Kanpur. Other editions, such as Gita Press, number some chapters of the Yuddha Kanda two or three lower.", about: "The scenes are AI artworks made for KATHAAYA, an imagined world and not a record of how these places looked. The narration is a computer voice. The retelling is original and follows Valmiki, noting where beloved later traditions differ.", drive: "Move your phone to look around", home: "You have walked from Ayodhya to Lanka, and home again." },
  hi: { live: "लाइव रामलीला", now: s => `अभी: ${s}। सबके साथ देखें`, soon: t => `अगली कथा ${t} में`, begins: t => `रामलीला ${t} में आरंभ`, people: n => n > 1 ? `${n} लोग जुड़े` : "", lamps: n => n === 1 ? "1 दीया जला" : n ? `${n} दीये जले` : "", lamp: "दीया जलाएँ", lit: "आपका दीया जल रहा है", leave: "बाहर जाएँ", shareLive: "मेरे साथ लाइव रामलीला देखिए", next: "आगे", again: "फिर से आरंभ", read: "पढ़ें", play: "कथा सुनें", pause: "रोकें", prev: "पिछला स्थान", mute: "ध्वनि", share: "यह स्थान साझा करें", gyro: "फ़ोन घुमाकर देखें", journey: "रामायण", sub: n => `${scenes.length} में से ${n} स्थान देखे`, differs: "कथाएँ क्या कहती हैं", reflect: "सोचिए", look: "देखने के लिए घुमाइए", copied: "लिंक कॉपी हो गया", fail: "यह स्थान खुल नहीं सका। इंटरनेट जाँचकर फिर प्रयास करें।", src: s => `वाल्मीकि रामायण ${s}`, map: "यात्रा का मानचित्र", verse: "वाल्मीकि के शब्दों में", path: "राम का मार्ग", leapt: "हनुमान की छलाँग", flew: "घर की उड़ान", mapnote: "स्थान जीवित परंपरा के अनुसार हैं। वाल्मीकि इनके नाम देते हैं, मानचित्र नहीं। ऊँचाई: Mapzen और SRTM। तट और नदियाँ: Natural Earth।", sarga: "स्रोत: संस्कृत वाल्मीकि रामायण। कथा को IIT कानपुर के खुले पाठ और एम. एन. दत्त के अंग्रेज़ी अनुवाद (1891 से 1894) से मिलाया गया है, और श्लोक संख्या IIT कानपुर के अनुसार है। गीता प्रेस जैसे संस्करणों में युद्धकाण्ड के कुछ सर्गों की संख्या दो-तीन कम है।", about: "ये दृश्य KATHAAYA के लिए बनी AI कलाकृतियाँ हैं: एक कल्पित संसार, इन स्थानों का ऐतिहासिक प्रमाण नहीं। कथावाचक की आवाज़ कंप्यूटर की है। कथा मौलिक है और वाल्मीकि का अनुसरण करती है, और बताती है कि बाद की प्रिय परंपराएँ कहाँ अलग हैं।", drive: "देखने के लिए फ़ोन घुमाइए", home: "आप अयोध्या से लंका गए, और घर लौट आए।" }
};
const q = new URLSearchParams(location.search);
let lang = ["hi", "en"].includes(q.get("lang")) ? q.get("lang") : save.lang || (navigator.language?.startsWith("hi") ? "hi" : "en");
const L = () => lang === "hi" ? 1 : 0, T = k => UI[lang][k];

let scenes, looks, timing, chart, pano, air, at = 0, ready = false, entered = false, guided = true, beat = -1, drag = null, vel = [0, 0], goal = null, idle = 0, turn = 0, jump = 0, gyroOff = null, captionFor = "";
const sound = new Ambience(), voice = new Audio(); voice.preload = "auto";

const bitmaps = new Map();
function bitmap(src) {
  if (!bitmaps.has(src)) {
    bitmaps.set(src, fetch(src).then(r => { if (!r.ok) throw new Error(src); return r.blob(); }).then(async b => {
      if (window.createImageBitmap) { try { return await createImageBitmap(b); } catch { } }
      const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i;
    }).catch(e => { bitmaps.delete(src); throw e; }));
    while (bitmaps.size > 7) bitmaps.delete(bitmaps.keys().next().value);
  }
  return bitmaps.get(src);
}
const small = i => `scenes/${scenes[i].id}-s.webp`;
const depth = i => `scenes/${scenes[i].id}-d.webp`;
const large = i => `scenes/${scenes[i].id}${pano.max >= 4096 ? "" : "-m"}.webp`;

async function visit(i, { talk = true, push = true } = {}) {
  if (live && push) endLive(); const mine = ++turn; i = (i + scenes.length) % scenes.length; const s = scenes[i], k = looks[s.id];
  voice.pause(); calm(); body.classList.remove("told", "playing"); setCaption("");
  let img, sharp = false;
  const big = bitmap(large(i)), deep = Promise.race([bitmap(depth(i)).catch(() => null), new Promise(r => setTimeout(r, 2500))]);
  big.catch(() => { });
  try {
    // the small picture opens the door at once; the sharp one replaces it as soon as it lands
    img = await Promise.race([big.then(x => (sharp = true, x)), bitmap(small(i))]);
  } catch { try { img = await big; sharp = true; } catch { if (mine === turn) toast(T("fail")); return; } }
  if (mine !== turn) return;
  const slot = pano.texture(); slot.fx = k; pano.fill(slot, img); const d = await deep; if (mine !== turn) { pano.drop(slot); return; } if (d) pano.depth(slot, d); if (entered) title(i);
  if (ready && !still.matches) {
    pano.next = slot; pano.mix = 0; const t0 = performance.now(), f0 = pano.fov;
    await new Promise(done => { jump = now => { const t = Math.min(1, (now - t0) / 1500); pano.mix = t; pano.fov = f0 - 14 * Math.sin(t * Math.PI / 2); if (t === 1) { jump = 0; done(); } }; });
    if (pano.next !== slot) return;
  }
  pano.drop(pano.cur); pano.cur = slot; pano.next = null; ready = true; at = i;
  pano.yaw = k.start[0]; pano.pitch = k.start[1]; pano.fov = k.start[2]; goal = null; vel = [0, 0]; beat = -1; guided = true;
  air.set(still.matches ? [] : k.air); sound.scene(k.sound); save.at = s.id; store(); labels(); pins();
  if (push) history.replaceState(null, "", `?s=${s.id}&lang=${lang}`);
  if (!sharp) big.then(x => { if (mine === turn) pano.fill(pano.cur, x); }).catch(() => { });
  if (entered && live) hush(); else if (entered) { load(0); if (talk) play(); } if (entered) { setTimeout(() => { if (mine === turn) $("card").classList.remove("on"); }, 2300); }
  if (i + 1 < scenes.length) setTimeout(() => { if (mine === turn) bitmap(small(i + 1)).catch(() => { }); }, 2500);
}

/* the chapter card, and the film that runs on by itself until you touch it */
function title(i) { const s = scenes[i], l = L(); $("card").replaceChildren(...[["small", s.kanda[l]], ["strong", s.title[l]], ["span", s.place[l]]].map(([t, x]) => { const e = document.createElement(t); e.textContent = x; return e; })); $("card").classList.add("on"); }
let onward = 0, stir = 0;
function calm() { clearTimeout(onward); onward = 0; $("next").classList.remove("onward"); }
function goOn() { if (live || at === scenes.length - 1 || still.matches) return; calm(); $("next").classList.add("onward"); onward = setTimeout(() => { calm(); if (!document.hidden && !document.querySelector("dialog[open]")) visit(at + 1); }, 8000); }
for (const e of ["pointerdown", "pointermove", "keydown", "wheel"]) addEventListener(e, () => { stir = performance.now(); if (e !== "pointermove" && onward) calm(); }, { passive: true });

/* the camera: every line of the story is one shot. Push in, slide across, rise, or push close */
const SHOTS = [[[-.11, 0, 0], [.1, 0, .01]], [[.03, -.12, 0], [.05, .12, .01]], [[-.02, .05, -.05], [.06, -.02, .12]], [[-.04, 0, .02], [.19, .02, 0]]];
let cam = [0, 0, 0], nextFlash = 0;
function film(now, dt) {
  const t = now / 1000, k = looks[scenes[at].id], dir = y => [Math.sin(y * Math.PI / 180), -Math.cos(y * Math.PI / 180)];
  let f = .015 * Math.sin(t * .21), r = .03 * Math.sin(t * .17 + 1), u = .02 * Math.sin(t * .27);
  if (guided && beat >= 0) { const [s, e] = timing[scenes[at].id][lang][beat], p = Math.max(0, Math.min(1, (voice.currentTime - s) / (e - s + .6))), q = p * p * (3 - 2 * p), [A, B] = SHOTS[(beat + at) % 4], w = i => A[i] + (B[i] - A[i]) * q, room = Math.min(1.25, pano.reach(k.gaze[beat][0], k.gaze[beat][1]) / 2); f += w(0) * room * .8; r += w(1) * room * .6; u += w(2) * room * .7; }
  // turning your head moves your eyes a little too: near things slide past far ones
  const [x, z] = dir(pano.yaw), g = [x * (f + .05) - z * r, u + .05 * Math.sin(pano.pitch * Math.PI / 180), z * (f + .05) + x * r], m = 1 - Math.exp(-dt * 1.5); cam = cam.map((c, i) => c + (g[i] - c) * m); pano.cam = cam;
  if (k.flash) { if (!nextFlash) nextFlash = t + 3; const d = t - nextFlash; pano.flash = d < 0 ? 0 : (Math.exp(-d * 9) + (d > .16 ? .8 * Math.exp(-(d - .16) * 5) : 0)) * k.flash; if (d > 1.5) { nextFlash = t + 6 + Math.random() * 9; if (entered) sound.thunder(); } } else { pano.flash = 0; nextFlash = 0; }
}

/* narration: one file per place and language, with the time of every beat */
function load(t) { voice.src = `audio/${scenes[at].id}.${lang}.mp3`; if (t) voice.addEventListener("loadedmetadata", () => voice.currentTime = t, { once: true }); }
function play() { voice.play().then(() => body.classList.add("playing"), e => { if (e.name !== "AbortError") { body.classList.remove("playing"); told(); } }); }
function told() { body.classList.add("told"); body.classList.remove("playing"); const id = scenes[at].id; if (!save.seen.includes(id)) { save.seen.push(id); store(); } }
voice.addEventListener("ended", () => { told(); setCaption(at === scenes.length - 1 ? T("home") : scenes[at].reflect[L()]); goOn(); });
voice.addEventListener("pause", () => body.classList.remove("playing")); voice.addEventListener("playing", () => body.classList.add("playing"));
function follow() {
  if (!entered || voice.ended) return; const times = timing[scenes[at].id][lang], t = voice.currentTime;
  let b = -1; times.forEach((x, i) => { if (t >= x[0] - .5) b = i; });
  document.querySelectorAll("#line i").forEach((e, i) => e.style.setProperty("--p", Math.max(0, Math.min(1, (t - times[i][0]) / (times[i][1] - times[i][0]))).toFixed(3)));
  if (b < 0) return;
  if (b !== beat) { beat = b; if (!drag && performance.now() - idle > 2500) guided = true; if (guided) goal = looks[scenes[at].id].gaze[b]; }
  setCaption(scenes[at].beats[b][L()], times[b], t);
}
// long lines are shown a phrase at a time, in step with the voice
function setCaption(text, span, t) {
  if (span) {
    const bits = text.match(/[^.!?।:]+[.!?।:]*\s*/g) || [text], parts = []; for (const x of bits) { if (parts.length && (parts.at(-1) + x).length < 92) parts[parts.length - 1] += x; else parts.push(x); }
    const f = Math.max(0, (t - span[0]) / (span[1] - span[0])) * text.length; let n = 0, pick = parts[0]; for (const x of parts) { if (f >= n) pick = x; n += x.length; } text = pick.trim();
  }
  if (text === captionFor) return; captionFor = text; const c = $("caption"); c.classList.add("out"); setTimeout(() => { c.textContent = captionFor; c.lang = lang; c.classList.remove("out"); }, text ? 220 : 0);
}

/* words on screen */
function labels() {
  const s = scenes[at], l = L(); document.documentElement.lang = lang; document.title = `${s.title[l]} | KATHAAYA`;
  $("title").textContent = s.title[l]; $("place").textContent = s.place[l]; $("lang").textContent = lang === "hi" ? "EN" : "हिं"; $("lang").setAttribute("aria-label", lang === "hi" ? "Switch to English" : "हिन्दी में बदलें");
  $("read").textContent = T("read"); const last = at === scenes.length - 1; $("next").querySelector("span").textContent = last ? T("again") : scenes[at + 1].title[l]; $("next").setAttribute("aria-label", last ? T("again") : `${T("next")}: ${scenes[at + 1].title[l]}`);
  for (const k of ["prev", "play", "mute", "share", "gyro"]) { $(k).setAttribute("aria-label", T(k)); $(k).title = T(k); } $("prev").disabled = at === 0; $("prev").style.opacity = at ? 1 : .3;
}
let pinEls = [];
function pins() {
  $("pins").replaceChildren(); pinEls = looks[scenes[at].id].pins.map((p, i) => {
    const b = document.createElement("button"), id = scenes[at].id + i; b.className = "pin" + (save.pins.includes(id) ? " seen" : ""); b.textContent = p.t[L()];
    b.onclick = () => { goal = [p.at[0], p.at[1], Math.min(pano.fov, 62)]; guided = false; $("note").querySelector("h2").textContent = p.t[L()]; $("note").querySelector("p").textContent = p.n[L()]; $("note").showModal(); b.classList.add("seen"); if (!save.pins.includes(id)) { save.pins.push(id); store(); } };
    $("pins").append(b); return { b, at: p.at };
  });
}
function openBook() {
  const s = scenes[at], l = L(), box = $("text"); if (!live) voice.pause(); $("book").querySelector(".src").textContent = `${s.kanda[l]} · ${T("src")(s.sarga)}`; $("book").querySelector("h2").textContent = s.title[l]; box.replaceChildren();
  const add = (tag, text) => { const e = document.createElement(tag); e.textContent = text; box.append(e); };
  s.beats.forEach(b => add("p", b[l])); add("h3", T("verse")); add("blockquote", s.verse.sa.replace("। ", "।\n")); box.lastChild.lang = "sa"; add("p", `${s.verse.means[l]} (${s.verse.ref})`); add("h3", T("differs")); add("p", s.differs[l]); add("h3", T("reflect")); add("p", s.reflect[l]); $("book").showModal(); $("book").scrollTop = 0;
}
function openJourney() {
  const l = L(), box = $("list"); $("journey").querySelector("h2").textContent = T("journey"); $("journey").querySelector(".sub").textContent = T("sub")(save.seen.length); $("journey").querySelector(".about").textContent = T("about") + " " + T("sarga"); box.replaceChildren(); openMap(); let kanda = "";
  scenes.forEach((s, i) => {
    if (s.kanda[0] !== kanda) { kanda = s.kanda[0]; const h = document.createElement("h3"); h.textContent = s.kanda[l]; box.append(h); }
    box.append(card(i));
  }); $("journey").showModal(); $("journey").scrollTop = 0;
}
/* the map: the route in story order, drawn over real land. Red is what you have already walked */
const SVG = (tag, at) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
const spotOf = id => chart.spots.findIndex(p => p.scenes.includes(id));
function openMap() {
  const l = L(), box = $("map"), [w, h] = chart.size, svg = SVG("svg", { viewBox: `0 0 ${w} ${h}`, "aria-hidden": "true" }); box.replaceChildren(); box.setAttribute("aria-label", T("map")); box.style.aspectRatio = `${w} / ${h}`;
  const im = new Image(); im.src = "map.webp"; im.alt = ""; box.append(im, svg); const P = i => [chart.spots[i].at[0] * w / 100, chart.spots[i].at[1] * h / 100];
  for (let i = 1; i < scenes.length; i++) {
    const a = spotOf(scenes[i - 1].id), b = spotOf(scenes[i].id); if (a === b) continue; const [x, y] = P(a), [u, v] = P(b), bend = chart.air[scenes[i].id], air = bend !== undefined, k = air ? bend : i % 2 ? .1 : -.1;
    svg.append(SVG("path", { d: `M${x} ${y}Q${(x + u) / 2 - (v - y) * k} ${(y + v) / 2 + (u - x) * k} ${u} ${v}`, class: `way${air ? " air" : ""}${i <= at ? " done" : ""}` }));
  }
  chart.spots.forEach((p, i) => { const b = document.createElement("button"); b.className = `spot ${p.side}${p.scenes.some(s => save.seen.includes(s)) ? " seen" : ""}`; b.style.left = p.at[0] + "%"; b.style.top = p.at[1] + "%"; b.textContent = p.t[l]; b.onclick = () => pick(i); box.append(b);
    if (!p.lab) return; // a crowded place: its name stands aside, a thin line leads to the dot
    const [x, y] = P(i), u = p.lab[0] * w / 100, v = p.lab[1] * h / 100, d = document.createElement("i"); b.classList.add("far"); b.style.left = p.lab[0] + "%"; b.style.top = p.lab[1] + "%"; d.className = "dot"; d.style.left = p.at[0] + "%"; d.style.top = p.at[1] + "%"; b.after(d); svg.append(SVG("path", { d: `M${x} ${y}L${u} ${v}`, fill: "none", stroke: "#fff", "stroke-width": 5, opacity: .85 })); });
  $("key").replaceChildren(...[["", "path"], ["air", "leapt"]].map(([c, k]) => { const s = document.createElement("span"); s.className = c; s.textContent = c ? `${T("leapt")}, ${T("flew").toLowerCase()}` : T(k); return s; }));
  $("mapnote").textContent = T("mapnote"); pick(spotOf(scenes[at].id));
}
function card(i) {
  const s = scenes[i], l = L(), b = document.createElement("button"), im = new Image(), t = document.createElement("strong"), p = document.createElement("small"); im.src = `scenes/${s.id}-t.webp`; im.alt = ""; im.loading = "lazy"; t.textContent = (save.seen.includes(s.id) ? "✓ " : "") + s.title[l]; p.textContent = s.place[l]; b.append(im, t, p); if (i === at) b.setAttribute("aria-current", "true"); b.onclick = () => { $("journey").close(); visit(i); }; return b;
}
function pick(i) {
  const p = chart.spots[i], l = L(); document.querySelectorAll(".spot").forEach((b, n) => b.setAttribute("aria-pressed", n === i)); const h = document.createElement("h3"), n = document.createElement("p"), g = document.createElement("div"); h.textContent = p.t[l]; n.textContent = p.now[l]; g.className = "cards"; g.append(...p.scenes.map(id => card(scenes.findIndex(s => s.id === id)))); $("here").replaceChildren(h, n, g);
}
let toastT; function toast(m) { $("toast").textContent = m; $("toast").classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.remove("on"), 2800); }
function setLang(x) { if (x === lang) return; lang = save.lang = x; store(); labels(); pins(); captionFor = "-"; if (live) { hush(); cue = ""; together(); } else if (entered) { const was = !voice.paused, b = Math.max(0, beat); load(timing[scenes[at].id][lang][b][0] - .2); beat = -1; if (was) play(); else if (!voice.ended) setCaption(scenes[at].beats[b][L()]); } history.replaceState(null, "", `?s=${scenes[at].id}&lang=${lang}`); }

/* the live Ramlila: everyone in the world sees the same moment. live.js holds the clock */
let live = false, slots = [], cue = "", telling = 0, moving = false, seenLamps = 0, pulse = 0, heard = { joined: 0, lamps: 0 };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function crowd(j) {
  heard = j; if (seenLamps && j.lamps > seenLamps) flames(Math.min(9, j.lamps - seenLamps)); seenLamps = j.lamps; const a = T("people")(j.joined), b = T("lamps")(j.lamps);
  $("people").querySelector("b").textContent = a || b; $("people").querySelector("small").textContent = a ? b : "";
}
function flames(n) { if (still.matches) return; for (let i = 0; i < n; i++) { const e = document.createElement("i"); e.style.left = 8 + Math.random() * 84 + "%"; e.style.animationDelay = i * .35 + "s"; e.style.setProperty("--w", (Math.random() * 60 - 30).toFixed(0) + "px"); e.onanimationend = () => e.remove(); $("flames").append(e); } }
const count = act => tell(telling, act).then(crowd, () => { });
function door() { const w = where(slots, clock()), b = $("join"), l = L(); b.querySelector("strong").textContent = T("live"); b.querySelector("small").textContent = w.i < 0 ? T("soon")(mmss(w.wait)) : T("now")(scenes[w.i].title[l]); b.lang = lang; }
function together() {
  if (!entered) { door(); return; } if (!live) return; const w = where(slots, clock()), l = L();
  if (w.show !== telling) { telling = w.show; seenLamps = 0; crowd({ joined: 0, lamps: 0 }); pulse = 0; if (save.joined !== telling) { save.joined = telling; store(); count("join"); } else count(""); }
  if (++pulse % 90 === 0 && !document.hidden) count("");
  const lit = save.lamp === telling; $("lamp").textContent = T(lit ? "lit" : "lamp"); $("lamp").disabled = lit; $("leave").textContent = T("leave"); $("count").textContent = w.i < 0 ? T("begins")(mmss(w.wait)) : ""; body.classList.toggle("gathering", w.i < 0);
  if (moving || document.hidden) return; const i = w.i < 0 ? Math.max(0, scenes.findIndex(s => s.id === "return")) : w.i;
  if (at !== i || !cue) { const move = at !== i; cue = `${i}`; if (move) { moving = true; visit(i, { push: false }).catch(() => { }).finally(() => { moving = false; cue = at === i ? `${i}` : ""; together(); }); return; } }
  if (w.i < 0) { if (!voice.paused) voice.pause(); return; }
  const end = timing[scenes[i].id][lang].at(-1)[1], key = i + lang;
  if (w.t < 0) return;
  if (w.t > end) { if (voice.paused) setCaption(i === scenes.length - 1 ? T("home") : scenes[i].reflect[l]); return; }
  if (cue !== key) { cue = key; beat = -1; load(w.t); play(); } else if (voice.readyState > 1 && !voice.ended) { if (Math.abs(voice.currentTime - w.t) > 1.2) voice.currentTime = w.t; if (voice.paused) play(); }
}
function joinLive() { live = true; cue = ""; telling = 0; hush(); setCaption(""); calm(); body.classList.add("live"); $("live").hidden = false; history.replaceState(null, "", `?live=1&lang=${lang}`); together(); }
function endLive() { live = false; body.classList.remove("live", "gathering"); $("live").hidden = true; }
function hush() { voice.pause(); voice.removeAttribute("src"); voice.load(); }
$("lamp").onclick = () => { save.lamp = telling; store(); flames(1); count("lamp"); together(); }; $("leave").onclick = () => visit(at);

/* looking around */
function touchStart() { guided = false; goal = null; idle = performance.now(); }
const pts = new Map(), view = $("view"); let pinch = 0;
view.addEventListener("pointerdown", e => { view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); touchStart(); drag = true; vel = [0, 0]; pinch = 0; });
view.addEventListener("pointermove", e => {
  const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); idle = performance.now();
  if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; }
  const k = pano.vfov() * 180 / Math.PI / view.clientHeight; if (gyroOff) { gyroOff.yaw -= dx * k; return; }
  vel = [-dx * k * 60, dy * k * 60]; pano.yaw = wrap(pano.yaw - dx * k); pano.pitch = clampP(pano.pitch + dy * k);
});
const up = e => { pts.delete(e.pointerId); pinch = 0; if (!pts.size) { drag = null; if (performance.now() - idle > 80) vel = [0, 0]; idle = performance.now(); } };
view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
const clampP = p => Math.max(-62, Math.min(80, p)), zoom = f => { pano.fov = Math.max(34, Math.min(100, pano.fov * f)); };
view.addEventListener("wheel", e => { e.preventDefault(); touchStart(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
addEventListener("keydown", e => {
  if (!entered || document.querySelector("dialog[open]") || e.metaKey || e.ctrlKey || e.altKey) return; const s = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, 7], ArrowDown: [0, -7] }[e.key];
  if (live && (e.key === " " || e.key === "n" || e.key === "p")) return;
  if (s) { touchStart(); goal = [wrap(pano.yaw + s[0] * 1.6), clampP(pano.pitch + s[1] * 1.6), pano.fov]; e.preventDefault(); }
  else if (e.key === " " && !e.target.closest("button")) { e.preventDefault(); $("play").click(); } else if (e.key === "+" || e.key === "=") zoom(.9); else if (e.key === "-") zoom(1.1); else if (e.key === "n") $("next").click(); else if (e.key === "p") $("prev").click();
});
function onGyro(e) {
  if (e.beta == null) return; const r = Math.PI / 180, a = e.alpha * r, b = e.beta * r, g = e.gamma * r;
  const fx = -(Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g)), fy = -(Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.sin(b) * Math.cos(g)), fz = -Math.cos(b) * Math.cos(g);
  const yaw = Math.atan2(fx, fy) / r, pitch = Math.asin(Math.max(-1, Math.min(1, fz))) / r; gyroOff ||= { yaw: pano.yaw - yaw }; guided = false; goal = null; idle = performance.now();
  pano.yaw = wrap(pano.yaw + wrap(yaw + gyroOff.yaw - pano.yaw) * .25); pano.pitch += (clampP(pitch) - pano.pitch) * .25;
}
let gyroOn = false;
$("gyro").onclick = async () => {
  if (gyroOn) { removeEventListener("deviceorientation", onGyro); gyroOn = false; gyroOff = null; guided = true; } else { try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== "granted") return; } catch { return; } gyroOff = null; addEventListener("deviceorientation", onGyro); gyroOn = true; toast(T("drive")); }
  $("gyro").classList.toggle("on", gyroOn); $("gyro").setAttribute("aria-pressed", gyroOn);
};
if (matchMedia("(pointer: coarse)").matches && "DeviceOrientationEvent" in window) $("gyro").hidden = false;

/* one clock */
let last = performance.now(), slow = 0, quality = 2;
function frame(now) {
  requestAnimationFrame(frame); if (!pano || !ready && !pano.next) return; const real = (now - last) / 1000, dt = Math.min(.05, real); last = now;
  if (jump) jump(now); follow();
  if (!drag && !jump) {
    if (goal) { const k = still.matches ? 1 : 1 - Math.exp(-dt * (guided ? .85 : 2.6)); pano.yaw = wrap(pano.yaw + wrap(goal[0] - pano.yaw) * k); pano.pitch += (goal[1] - pano.pitch) * k; pano.fov += (goal[2] - pano.fov) * k; }
    else { const d = Math.exp(-dt * 3.4); pano.yaw = wrap(pano.yaw + vel[0] * dt); pano.pitch = clampP(pano.pitch + vel[1] * dt); vel = [vel[0] * d, vel[1] * d]; }
    if (!still.matches && !gyroOn && (guided || !entered)) pano.yaw = wrap(pano.yaw + Math.sin(now / 9000) * dt * .5 + (entered ? 0 : dt * 1.1));
  }
  if (!still.matches) film(now, dt);
  body.classList.toggle("film", entered && !voice.paused && !jump && now - Math.max(stir, idle) > 3200 && !document.querySelector("dialog[open]"));
  // phones that cannot keep up get fewer pixels, not fewer frames
  if (real < .5) { slow = slow * .97 + real * .03; if (slow > .034 && quality > .8) { quality -= .3; slow = .016; } }
  pano.resize(quality); pano.draw(now / 1000, still.matches); if (!still.matches) air.draw(now / 1000, dt);
  for (const p of pinEls) { const s = jump ? null : pano.project(p.at[0], p.at[1]), h = view.clientHeight; const off = !s || s[0] < -20 || s[0] > view.clientWidth + 20 || s[1] < 76 || s[1] > h - 170; p.b.style.visibility = off ? "hidden" : ""; if (!off) p.b.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`; }
}

function enter(to, withAll) {
  lang = save.lang = to; store(); sound.start(); entered = true; body.classList.remove("arriving"); labels(); pins(); pano.fov = Math.min(pano.fov, 80); if (withAll) { load(0); voice.play().catch(() => { }); joinLive(); } else { title(at); setTimeout(() => $("card").classList.remove("on"), 2600); load(0); play(); history.replaceState(null, "", `?s=${scenes[at].id}&lang=${lang}`); } if (!save.taught) { setTimeout(() => toast(T("look")), 3000); save.taught = 1; store(); } view.focus({ preventScroll: true });
}
document.querySelectorAll("[data-enter]").forEach(b => b.onclick = () => enter(b.dataset.enter, q.has("live"))); $("join").onclick = () => enter(lang, true);
$("play").onclick = () => { if (!voice.paused) voice.pause(); else { if (voice.ended) { voice.currentTime = 0; beat = -1; body.classList.remove("told"); guided = true; } play(); } };
$("next").onclick = () => visit(at === scenes.length - 1 ? 0 : at + 1); $("prev").onclick = () => at && visit(at - 1);
$("read").onclick = openBook; $("where").onclick = openJourney; $("lang").onclick = () => setLang(lang === "hi" ? "en" : "hi");
$("mute").onclick = () => { const m = $("mute").getAttribute("aria-pressed") !== "true"; $("mute").setAttribute("aria-pressed", m); voice.muted = m; sound.mute(m); };
$("share").onclick = async () => { const s = scenes[at], url = `${location.origin}${location.pathname}?${live ? "live=1" : "s=" + s.id}&lang=${lang}`; try { if (navigator.share) await navigator.share({ title: `${live ? T("live") : s.title[L()]} | KATHAAYA`, text: live ? T("shareLive") : s.place[L()], url }); else { await navigator.clipboard.writeText(url); toast(T("copied")); } } catch { } };
document.querySelectorAll("dialog").forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));
document.addEventListener("visibilitychange", () => { if (document.hidden) { voice.pause(); sound.pause(); } else if (entered) sound.resume(); last = performance.now(); });
view.addEventListener("webglcontextlost", e => { e.preventDefault(); setTimeout(() => location.reload(), 600); });

try {
  const [j, k, t, m] = await Promise.all([json("journey.json"), json("looks.json"), json("audio/timing.json"), json("map.json")]); scenes = j.scenes; looks = k; timing = t; chart = m;
  for (let i = 0; i < 4; i++)$("line").append(document.createElement("i"));
  pano = new Panorama(view); air = new Air($("air"), pano); requestAnimationFrame(frame);
  const want = scenes.findIndex(s => s.id === (q.get("s") || save.at)); await visit(Math.max(0, want), { push: false }); document.querySelectorAll("[data-enter]").forEach(b => b.disabled = false);
  slots = plan(scenes.map(s => s.id), timing); $("join").disabled = false; if (q.has("live")) $("join").classList.add("invited"); door(); tell(where(slots, clock()).show).then(door, () => { }); setInterval(together, 500);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
} catch (e) { console.error(e); toast(e.message === "webgl" ? "This browser cannot show 360 degree worlds. Please try Chrome or Safari." : T("fail")); }
