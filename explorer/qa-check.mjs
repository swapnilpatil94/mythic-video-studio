import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const js = readFileSync(new URL("./app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");

const requiredIds = [
  "panorama", "worldLoading", "beginJourney", "enterWorld", "returnToExplorer",
  "readStory", "storyModal", "modalTitle", "modalBody", "nextScene",
  "discoveryCount", "chapterCount", "progressFill", "discoveryList", "resetProgress", "previousScene", "modalProgress",
  "zoomIn", "zoomOut", "autoRotate", "fullscreen"
];
for (const id of requiredIds) assert.match(html, new RegExp('id="' + id + '"'), "Missing UI element: " + id);
for (const id of ["court", "counsel", "promise", "acceptance", "sita", "lakshmana", "departure"]) assert.ok(js.includes(id), "Missing story node: " + id);

assert.match(html, /three@0\.128\.0/, "Pinned Three.js dependency is missing");
assert.match(html, /Ram_Ki_Paidi_waterfront\.jpg/, "Ayodhya hero photo is missing");
assert.match(html, /original, stylised artistic interpretation/i, "3D artistic interpretation disclosure is missing");
assert.match(js, /new THREE\.OrbitControls|new THREE\.OrbitControls|THREE\.OrbitControls/, "Orbit controls are missing");
assert.match(js, /webglcontextlost/, "WebGL context-loss handling is missing");
assert.match(js, /setPixelRatio\(Math\.min/, "Device pixel ratio is not capped");
assert.match(css, /prefers-reduced-motion/, "Reduced-motion support is missing");
assert.match(css, /#panorama canvas/, "3D canvas layout is missing");

assert.ok(js.includes('const storyOrder = ["court","counsel","promise","acceptance","sita","lakshmana","departure"];'), "Seven-chapter Ayodhya journey is missing");
assert.equal((html.match(/data-hotspot=/g) || []).length, 7, "Exactly seven chapter entries should be visible");
assert.equal((js.match(/createMarker\(world,/g) || []).length, 7, "Each chapter needs a 3D discovery marker");
assert.match(js, /localStorage\.setItem\(STORAGE_KEY/, "Expedition progress is not persisted");
assert.match(js, /localStorage\.getItem\(STORAGE_KEY/, "Expedition progress is not restored");
assert.match(js, /function moveStory\(direction\)/, "Previous/next chapter navigation is missing");
assert.match(js, /event\.key === "ArrowRight"/, "Keyboard chapter navigation is missing");
assert.match(js, /const focusable =/, "Story modal focus containment is missing");
console.log("KATHAAYA QA passed: seven chapters, persisted progress, accessible modal navigation, 3D engine, controls, responsive styling and disclosures.");
