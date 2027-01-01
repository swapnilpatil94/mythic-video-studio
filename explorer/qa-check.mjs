import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const js = readFileSync(new URL("./app.js", import.meta.url), "utf8");

const requiredIds = [
  "panorama", "beginJourney", "enterWorld", "returnToExplorer",
  "readStory", "storyModal", "modalTitle", "modalBody", "nextScene",
  "discoveryCount", "discoveryList", "zoomIn", "zoomOut", "autoRotate", "fullscreen"
];

for (const id of requiredIds) {
  assert.match(html, new RegExp('id="' + id + '"'), "Missing required UI element: " + id);
}

for (const id of ["court", "promise", "departure"]) {
  assert.ok(js.includes(id), "Missing story content or hotspot: " + id);
}

assert.match(html, /pannellum@2\.5\.7/, "Pinned panorama viewer dependency is missing");
assert.match(html, /commons\.wikimedia\.org\/wiki\/File:Mysore_palace_panorama/, "Panorama attribution link is missing");
assert.match(html, /not a depiction or reconstruction of Ayodhya/i, "Reference-image disclosure is missing");
assert.match(js, /PANORAMA COULD NOT LOAD/, "Panorama failure state is missing");
assert.match(js, /aria-hidden/, "Modal accessibility state is missing");

console.log("KATHAAYA smoke checks passed: required UI, story nodes, attribution, disclosure and failure state.");
