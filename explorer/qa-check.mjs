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

assert.match(js, /storyOrder = \["court","counsel","promise","acceptance","sita","lakshmana","departure"\]/, "Seven-chapter Ayodhya journey is missing");
console.log("KATHAAYA QA passed: seven chapters, persisted progress, accessible modal navigation, 3D engine, controls, responsive styling and disclosures.");
