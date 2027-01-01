// Checks that the whole journey is complete: every place has its pictures, both voices, timings, camera moves and notes.
import { readFileSync, existsSync, statSync } from "node:fs";
import assert from "node:assert/strict";
const at = p => new URL(`./${p}`, import.meta.url), json = p => JSON.parse(readFileSync(at(p), "utf8"));
const { scenes } = json("journey.json"), looks = json("looks.json"), timing = json("audio/timing.json");
const html = readFileSync(at("index.html"), "utf8"), app = readFileSync(at("app.js"), "utf8");
assert.equal(scenes.length, 14, "the journey has fourteen places");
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
for (const m of app.matchAll(/\$\("([a-z]+)"\)/gi)) assert.ok(html.includes(`id="${m[1]}"`), `app.js uses #${m[1]}, which index.html does not have`);
assert.ok(!/https?:\/\/(?!kathaaya\.pages\.dev)/.test(html), "the page must not load anything from other sites");
for (const i of json("manifest.webmanifest").icons) assert.ok(existsSync(at(i.src)), `missing ${i.src}`);
console.log("KATHAAYA QA passed: 14 places, 56 story beats in two languages, pictures, voices, timings, notes and install files.");
