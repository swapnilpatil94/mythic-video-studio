// Checks that the whole journey is complete: every place has its pictures, both voices, timings, camera moves and notes.
import { readFileSync, existsSync, statSync } from "node:fs";
import assert from "node:assert/strict";
const at = p => new URL(`./${p}`, import.meta.url), json = p => JSON.parse(readFileSync(at(p), "utf8"));
const { scenes } = json("journey.json"), looks = json("looks.json"), timing = json("audio/timing.json");
const html = readFileSync(at("index.html"), "utf8"), app = readFileSync(at("app.js"), "utf8");
assert.ok(scenes.length >= 14, "the journey lost places");
const pair = (v, w) => assert.ok(Array.isArray(v) && v.length === 2 && v[0].trim() && /[\u0900-\u097F]/.test(v[1]), `${w}: needs English and Hindi`);
// webp width, read from the file header
const width = p => { const b = readFileSync(at(p)); const k = b.toString("latin1", 12, 16); return k === "VP8 " ? b.readUInt16LE(26) & 0x3fff : k === "VP8X" ? b.readUIntLE(24, 3) + 1 : (b.readUInt16LE(21) & 0x3fff) + 1; };
for (const s of scenes) {
  for (const k of ["title", "place", "kanda", "differs", "reflect"]) pair(s[k], `${s.id}.${k}`);
  s.beats.forEach((b, i) => pair(b, `${s.id} beat ${i}`));
  const k = looks[s.id]; assert.ok(k, `${s.id}: no looks`); assert.equal(k.gaze.length, s.beats.length, `${s.id}: one camera move per beat`);
  for (const [y, p, f] of [k.start, ...k.gaze]) assert.ok(Math.abs(y) <= 180 && p >= -62 && p <= 80 && f >= 34 && f <= 100, `${s.id}: camera out of range`);
  assert.ok(k.pins.length >= 3, `${s.id}: needs three notes`); k.pins.forEach(p => { pair(p.t, `${s.id} pin`); pair(p.n, `${s.id} note`); });
  for (const [x, w] of [["", 4096], ["-m", 2048], ["-s", 1024], ["-t", 640]]) { const f = `scenes/${s.id}${x}.webp`; assert.ok(existsSync(at(f)), `missing ${f}`); assert.equal(width(f), w, `${f}: wrong width`); }
  for (const l of ["en", "hi"]) {
    assert.ok(statSync(at(`audio/${s.id}.${l}.mp3`)).size > 1e5, `${s.id}.${l}: narration missing`);
    const t = timing[s.id][l]; assert.equal(t.length, s.beats.length); t.forEach((x, i) => assert.ok(x[1] > x[0] && (!i || x[0] > t[i - 1][1]), `${s.id}.${l}: timings out of order`));
  }
}
{ const L = json("looks.json"); for (const s of scenes) { const d = at(`scenes/${s.id}-d.webp`), x = L[s.id]; assert.ok(existsSync(d), `${s.id}: no depth picture, run panorama/depth.py`); assert.ok(statSync(d).mtimeMs > 0 && statSync(d).size < 60e3, `${s.id}: depth picture too heavy`);
  for (const [k, n] of [["sun", 3], ["mist", 4]]) if (x[k]) assert.ok(x[k].length === n && x[k].every(Number.isFinite), `${s.id}: ${k} needs ${n} numbers`); } }
const chart = json("map.json"), onMap = chart.spots.flatMap(p => p.scenes);
assert.deepEqual([...onMap].sort(), scenes.map(s => s.id).sort(), "every place is on the map exactly once"); assert.ok(existsSync(at("map.webp")), "missing map.webp");
for (const p of chart.spots) { pair(p.t, `map ${p.id}`); pair(p.now, `map ${p.id} today`); assert.ok(p.at.every(v => v > 0 && v < 100), `${p.id}: off the map`); }
for (const s of scenes) { pair(s.verse.means, `${s.id} verse`); assert.match(s.verse.ref, /^[1-7]\.\d+\.\d+(–\d+)?$/); assert.ok(/॥$/.test(s.verse.sa), `${s.id}: verse in Sanskrit`); const k = +s.verse.ref[0]; assert.equal(k, +s.sarga[0], `${s.id}: verse from another book`); }
for (const m of app.matchAll(/\$\("([a-z]+)"\)/gi)) assert.ok(html.includes(`id="${m[1]}"`), `app.js uses #${m[1]}, which index.html does not have`);
assert.ok(!/https?:\/\/(?!kathaaya\.pages\.dev)/.test(html), "the page must not load anything from other sites");
for (const i of json("manifest.webmanifest").icons) assert.ok(existsSync(at(i.src)), `missing ${i.src}`);
console.log(`KATHAAYA QA passed: ${scenes.length} places, ${scenes.length * 4} story beats in two languages, pictures, voices, timings, notes, verses, map and install files.`);
// the live Ramlila: a whole telling must fit in its half hour, and the clock must land on the right second
const { plan, where, PERIOD } = await import("./live.js"), slots = plan(scenes.map(s => s.id), timing);
if (slots.at(-1).to > PERIOD - 30) throw new Error(`a telling lasts ${slots.at(-1).to}s, longer than its half hour`);
const a = where(slots, PERIOD * 9 + slots[3].from + 10), b = where(slots, PERIOD * 10 - 20); if (a.show !== 9 || a.i !== 3 || Math.abs(a.t - 7.4) > .01 || b.show !== 10 || b.i !== -1 || b.wait !== 20) throw new Error("live clock");
console.log(`live telling ${(slots.at(-1).to / 60).toFixed(1)} min of ${PERIOD / 60}`);
