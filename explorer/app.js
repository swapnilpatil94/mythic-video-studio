const stories = {
  court:{title:"A kingdom prepares",kicker:"RAMAYANA · AYODHYA KANDA · CHAPTER 01",excerpt:"Ayodhya rejoices as Dasharatha announces his intention to crown Rama.",paragraphs:["Ayodhya is imagined in celebration: streets adorned, lamps prepared and citizens hopeful. King Dasharatha, now advanced in age, wishes to place the kingdom in the hands of Rama, his eldest son.","The announcement brings joy to the city. Rama is loved for his composure, generosity and regard for dharma. Yet the celebration is only the beginning of events that will test the royal household.","This is a literary interpretation of the Ayodhya Kanda. The cityscape is imaginative, not an archaeological reconstruction."],focus:[-14,15.5,-6.8]},
  counsel:{title:"A whisper in the palace",kicker:"RAMAYANA · AYODHYA KANDA · CHAPTER 02",excerpt:"Manthara's counsel changes how Kaikeyi sees the coming coronation.",paragraphs:["Manthara, a trusted attendant of Queen Kaikeyi, speaks to her about Rama's coming coronation. She urges Kaikeyi to think of Bharata's future and warns that the balance of power in the palace may change.","Kaikeyi's mood shifts. What had seemed like a joyous royal occasion becomes, in her mind, a question of promises, succession and a mother's duty to her son.","The emphasis of this conversation differs across Ramayana tellings. This retelling focuses on the turning point without treating every version as identical."],focus:[-34,7,-24]},
  promise:{title:"The two boons",kicker:"RAMAYANA · AYODHYA KANDA · CHAPTER 03",excerpt:"Kaikeyi asks Dasharatha to honour two promises made long ago.",paragraphs:["Kaikeyi reminds Dasharatha of two boons he had once pledged to grant her. She asks that Bharata be crowned king and that Rama be sent into forest exile for fourteen years.","Dasharatha is devastated. The request collides with his love for Rama and his obligation to keep his word. The palace prepared for a coronation becomes a place of grief.","The number of years and wording of the boons are central to many familiar traditions; regional and textual retellings can vary."],focus:[0,12,-15]},
  acceptance:{title:"Rama's resolve",kicker:"RAMAYANA · AYODHYA KANDA · CHAPTER 04",excerpt:"Rama accepts the decree and places his father's word above the throne.",paragraphs:["When Rama learns of Kaikeyi's demands, he does not respond with a struggle for the throne. He accepts the exile, determined that Dasharatha's promise should not be broken.","For Rama, the moment becomes a test of duty, restraint and filial devotion. The kingdom sees the heir it expected to crown prepare instead to leave it.","This scene invites reflection on the tensions between duty, justice and compassion."],focus:[-13,8,-8]},
  sita:{title:"Sita chooses the path",kicker:"RAMAYANA · AYODHYA KANDA · CHAPTER 05",excerpt:"Sita resolves to accompany Rama into exile.",paragraphs:["Sita refuses to remain in the palace while Rama goes into exile. She explains that their life together cannot be separated by comfort or hardship, and resolves to accompany him.","Her decision is an act of agency and conviction. Across Ramayana traditions, Sita's words and the details of this exchange are rendered in different ways.","In this retelling, Sita is not merely carried along by events; she makes a consequential choice."],focus:[-24,4,4]},
  lakshmana:{title:"Lakshmana's vow",kicker:"RAMAYANA · AYODHYA KANDA · CHAPTER 06",excerpt:"Lakshmana chooses to stand beside Rama and Sita in the forest.",paragraphs:["Lakshmana is determined not to remain behind. He offers to accompany Rama and Sita, bringing his courage and loyalty to the difficult journey ahead.","The three prepare to leave Ayodhya, each shaped by a different resolve: Rama's acceptance, Sita's choice and Lakshmana's devotion.","The forest journey begins with the choices of those who love and stand beside one another."],focus:[23,4,5]},
  departure:{title:"The city watches them leave",kicker:"RAMAYANA · AYODHYA KANDA · CHAPTER 07",excerpt:"Rama, Sita and Lakshmana leave Ayodhya as the city grieves.",paragraphs:["The people of Ayodhya cannot easily accept the departure of the prince they expected to see crowned. Their grief follows the departing trio beyond the familiar streets and towards the forest road.","A coronation has become a farewell. The city remains behind as the next movement of the Ramayana begins: the years of forest life and events far from the palace.","This first KATHAAYA world ends at the threshold of the forest. The wider Ramayana will be developed in later worlds, not compressed into this opening expedition."],focus:[20,5.5,0]}
};
const storyOrder = ["court","counsel","promise","acceptance","sita","lakshmana","departure"];
const STORAGE_KEY = "kathaaya:ramayana:ayodhya:v1";
const discovered = new Set();
function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (Array.isArray(saved.discovered)) saved.discovered.filter(id => storyOrder.includes(id)).forEach(id => discovered.add(id));
    if (saved.activeStory && stories[saved.activeStory]) activeStory = saved.activeStory;
  } catch (error) { console.warn("KATHAAYA progress could not be restored:", error); }
}
function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ discovered: [...discovered], activeStory, updatedAt: new Date().toISOString() })); }
  catch (error) { console.warn("KATHAAYA progress could not be saved:", error); }
}
let activeStory = "court";
let renderer, scene, camera, controls, raycaster, pointer, animationFrame;
let markerMeshes = [];
let riverRipples = [];
let floatingDiyas = [];
let rotating = true;
let rotationBeforeModal = true;
let resizeObserver;

const $ = id => document.getElementById(id);
const host = $("panorama");
const viewHint = $("viewHint");

function material(color, roughness = 0.88, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
function box(parent, x, y, z, w, h, d, color, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color, options.roughness ?? 0.88, options.metalness ?? 0));
  mesh.position.set(x, y, z);
  if (options.rotationY) mesh.rotation.y = options.rotationY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, x, y, z, rt, rb, h, color, segments = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), material(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function dome(parent, x, y, z, radius, color) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), material(color));
  mesh.position.set(x, y, z);
  mesh.scale.y = 0.82;
  mesh.castShadow = true;
  parent.add(mesh);
  cylinder(parent, x, y + radius * 0.94, z, radius * 0.12, radius * 0.12, radius * 0.3, "#d8b77c", 8);
  return mesh;
}
function createTree(parent, x, z, scale = 1) {
  cylinder(parent, x, 2 * scale, z, .48 * scale, .7 * scale, 4 * scale, "#5b3825", 8);
  const leaves = ["#43563c", "#536a46", "#6b7046"];
  for (let i = 0; i < 3; i++) {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.5 * scale - i * .35, 1), material(leaves[i]));
    crown.position.set(x + (i - 1) * .45 * scale, 4.2 * scale + i * 1.05 * scale, z + (i % 2) * .4 * scale);
    crown.castShadow = true;
    parent.add(crown);
  }
}
function createMarker(parent, id, x, y, z) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, .09, 8, 32), new THREE.MeshBasicMaterial({ color: 0xf0cd88 }));
  ring.rotation.x = Math.PI / 2;
  const core = new THREE.Mesh(new THREE.SphereGeometry(.38, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe6b0 }));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.48, .025, 6, 36), new THREE.MeshBasicMaterial({ color: 0xe6bc74, transparent: true, opacity: .55 }));
  halo.rotation.x = Math.PI / 2;
  group.add(ring, core, halo);
  group.position.set(x, y, z);
  group.userData.storyId = id;
  group.userData.baseY = y;
  parent.add(group);
  markerMeshes.push(group);
  return group;
}
function createFloatingDiya(parent, x, z, phase = 0) {
  const diya = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.2, .28, .13, 12), material("#9b6942", .55, .08));
  bowl.position.y = .08;
  const flame = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffc16e" }));
  flame.position.y = .22;
  flame.scale.set(.72, 1.6, .72);
  diya.add(bowl, flame);
  diya.position.set(x, .16, z);
  diya.userData.phase = phase;
  diya.userData.flame = flame;
  parent.add(diya);
  floatingDiyas.push(diya);
}
function createWorld() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#1d252b");
  scene.fog = new THREE.FogExp2("#1d252b", .0036);

  camera = new THREE.PerspectiveCamera(52, host.clientWidth / host.clientHeight, .1, 500);
  camera.position.set(0, 20, 52);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.setAttribute("aria-label", "Drag to orbit the 3D Ayodhya world. Tap a glowing marker to discover a story.");
  host.prepend(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 7, -7);
  controls.enableDamping = true;
  controls.dampingFactor = .055;
  controls.minDistance = 22;
  controls.maxDistance = 95;
  controls.maxPolarAngle = Math.PI * .49;
  controls.minPolarAngle = .22;
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  controls.autoRotate = !reducedMotion;
  rotating = !reducedMotion;
  $("autoRotate").classList.toggle("selected", rotating);
  $("autoRotate").setAttribute("aria-pressed", String(rotating));
  controls.autoRotateSpeed = .28;
  controls.enablePan = true;

  scene.add(new THREE.HemisphereLight("#d9d5c4", "#6a4932", 1.25));
  const sun = new THREE.DirectionalLight("#ffd7a0", 2.2);
  sun.position.set(-35, 55, 28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -90; sun.shadow.camera.right = 90;
  sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90;
  scene.add(sun);
  const riverLight = new THREE.PointLight("#d28e58", 85, 100);
  riverLight.position.set(0, 14, -43);
  scene.add(riverLight);

  const world = new THREE.Group();
  scene.add(world);

  // Ground and the Sarayu: a poetic, non-literal landscape.
  box(world, 0, -.8, -2, 190, 1.5, 145, "#9a805b");
  const river = new THREE.Mesh(new THREE.PlaneGeometry(190, 52, 1, 1), new THREE.MeshStandardMaterial({ color: "#315e69", roughness: .24, metalness: .16, transparent: true, opacity: .95 }));
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, .03, -55);
  world.add(river);
  for (let i = 0; i < 5; i++) {
    const ripple = new THREE.Mesh(new THREE.TorusGeometry(7 + i * 4, .035, 4, 90), new THREE.MeshBasicMaterial({ color: "#9bb4a9", transparent: true, opacity: .14 }));
    ripple.rotation.x = Math.PI / 2;
    ripple.position.set((i - 2) * 17, .12, -53 + (i % 2) * 8);
    ripple.scale.set(1.5, .55, 1);
    world.add(ripple);
    ripple.userData.phase = i * .8;
    riverRipples.push(ripple);
  }

  for (let i = 0; i < 9; i++) createFloatingDiya(world, -37 + i * 9, -55 + (i % 3) * 5, i * .7);

  // Broad ghats descend toward the river.
  for (let i = 0; i < 8; i++) {
    box(world, 0, .1 + i * .08, -23 - i * 3.1, 112, .34, 3.2, i % 2 ? "#b89b70" : "#c8ad82");
  }

  // Palace plinth and stepped facade.
  box(world, 0, 1.1, -15, 54, 2.2, 22, "#8b6748");
  box(world, 0, 3.0, -15, 49, 1.4, 19, "#d2b58a");
  box(world, 0, 9.1, -15, 43, 11, 13, "#b99063");
  box(world, 0, 15, -15, 49, 1.1, 17, "#dfc398");
  box(world, 0, 17.2, -15, 38, 3.2, 12, "#a97c54");

  // Recesses and colonnade.
  for (let x = -17; x <= 17; x += 5.7) {
    cylinder(world, x, 8.4, -7.9, .48, .62, 10, "#e1c79b", 16);
    cylinder(world, x, 3.45, -7.9, .9, .9, .45, "#9a704b", 16);
    cylinder(world, x, 13.25, -7.9, .9, .9, .42, "#9a704b", 16);
  }
  for (let x of [-13, 0, 13]) {
    box(world, x, 8.7, -7.2, 3.4, 10, .45, "#634a37");
    box(world, x, 8.6, -6.9, 1.2, 7.6, .18, "#d8bd90");
  }

  // Central mandapa and domed towers.
  box(world, 0, 20, -15, 15, 4, 13, "#c8a477");
  dome(world, 0, 22.1, -15, 6.4, "#d9bd8e");
  for (const x of [-18, 18]) {
    box(world, x, 18.7, -15, 9, 5, 10, "#c39a6c");
    dome(world, x, 21.3, -15, 4.1, "#d9bd8e");
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7, 12), material("#a9784e"));
    spire.position.set(x, 27, -15);
    spire.castShadow = true;
    world.add(spire);
  }
  const finial = new THREE.Mesh(new THREE.ConeGeometry(.55, 3.8, 8), material("#e5c987", .4, .35));
  finial.position.set(0, 30.1, -15);
  world.add(finial);

  // Courtyard lamps.
  for (let x = -22; x <= 22; x += 4) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 8), new THREE.MeshBasicMaterial({ color: "#ffc77b" }));
    lamp.position.set(x, 2.2, -1);
    world.add(lamp);
    const glow = new THREE.PointLight("#ffb96b", 1.8, 9);
    glow.position.copy(lamp.position);
    world.add(glow);
  }

  // Trees and low buildings give the city a readable horizon.
  for (const [x, z, s] of [[-43,-8,1.35],[-34,-28,1],[-48,-40,1.15],[42,-7,1.25],[34,-31,1],[49,-40,1.2],[-55,18,.9],[55,20,.95]]) createTree(world, x, z, s);
  for (let i = 0; i < 12; i++) {
    const x = -58 + i * 10.5;
    if (Math.abs(x) < 28) continue;
    const h = 5 + (i % 4) * 1.7;
    box(world, x, h / 2, -37 - (i % 3) * 3, 7, h, 7, i % 2 ? "#967354" : "#ad8963");
    box(world, x, h + .5, -37 - (i % 3) * 3, 8, .8, 8, "#d0b184");
  }

  // Distant hills soften the horizon.
  for (let i = 0; i < 15; i++) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), material(i % 2 ? "#48564d" : "#596052"));
    hill.scale.set(10 + (i % 3) * 4, 5 + (i % 4), 8);
    hill.position.set(-100 + i * 14, 1, -85 - (i % 3) * 8);
    world.add(hill);
  }

  createMarker(world, "court", -14, 15.5, -6.8);
  createMarker(world, "counsel", -34, 7, -24);
  createMarker(world, "promise", 0, 12, -15);
  createMarker(world, "acceptance", -13, 8, -8);
  createMarker(world, "sita", -24, 4, 4);
  createMarker(world, "lakshmana", 23, 4, 5);
  createMarker(world, "departure", 20, 5.5, 0);

  // Fine points of light across the dusk sky.
  const starPositions = [];
  for (let i = 0; i < 320; i++) {
    starPositions.push((Math.random() - .5) * 260, 28 + Math.random() * 85, -100 + Math.random() * 180);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: "#e9d7ad", size: .32, transparent: true, opacity: .65 }));
  scene.add(stars);

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  renderer.domElement.addEventListener("pointerdown", onWorldPointer);
  renderer.domElement.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    viewHint.textContent = "3D GRAPHICS PAUSED · RELOAD THIS PAGE TO RESTORE THE WORLD";
  });
  renderer.domElement.addEventListener("webglcontextrestored", () => { viewHint.textContent = "DRAG TO LOOK AROUND · SELECT A STORY MARKER"; });
  resizeObserver = new ResizeObserver(resizeWorld);
  resizeObserver.observe(host);
  $("worldLoading").remove();
  viewHint.textContent = "DRAG TO LOOK AROUND · SELECT A STORY MARKER";
  animate();
}
function onWorldPointer(event) {
  if (event.button !== 0) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const targets = [];
  markerMeshes.forEach(marker => marker.traverse(child => { if (child.isMesh) targets.push(child); }));
  const hit = raycaster.intersectObjects(targets, false)[0];
  if (hit) {
    let node = hit.object;
    while (node && !node.userData.storyId) node = node.parent;
    if (node?.userData.storyId) openStory(node.userData.storyId);
  }
}
function resizeWorld() {
  if (!renderer || !camera) return;
  const width = Math.max(1, host.clientWidth);
  const height = Math.max(1, host.clientHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
}
function animate() {
  animationFrame = requestAnimationFrame(animate);
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  markerMeshes.forEach((marker, i) => {
    if (!reducedMotion) marker.position.y = marker.userData.baseY + Math.sin(performance.now() * .0017 + i * 2) * .32;
    marker.rotation.y += reducedMotion ? 0 : .003;
  });
  riverRipples.forEach((ripple, i) => {
    if (!reducedMotion) {
      const pulse = 1 + Math.sin(performance.now() * .00055 + ripple.userData.phase) * .08;
      ripple.scale.x = 1.5 * pulse;
      ripple.scale.y = .55 * pulse;
      ripple.material.opacity = .09 + (Math.sin(performance.now() * .00055 + i) + 1) * .035;
    }
  });
  floatingDiyas.forEach(diya => {
    if (!reducedMotion) {
      const t = performance.now() * .001 + diya.userData.phase;
      diya.position.y = .16 + Math.sin(t * .8) * .055;
      diya.userData.flame.scale.y = 1.5 + Math.sin(t * 4) * .22;
    }
  });
  controls.update();
  renderer.render(scene, camera);
}
function setFocus(id) {
  const focus = stories[id].focus;
  const target = new THREE.Vector3(...focus);
  controls.target.copy(target);
  camera.position.set(focus[0] + 7, focus[1] + 12, focus[2] + 31);
  controls.update();
}
function openStory(id) {
  const story = stories[id];
  if (!story) return;
  const modalAlreadyOpen = $("storyModal").classList.contains("open");
  if (!modalAlreadyOpen) rotationBeforeModal = rotating;
  activeStory = id;
  discovered.add(id);
  $("modalKicker").textContent = story.kicker;
  $("modalTitle").textContent = story.title;
  $("modalBody").replaceChildren(...story.paragraphs.map(paragraph => {
    const p = document.createElement("p");
    p.textContent = paragraph;
    return p;
  }));
  $("storyExcerpt").textContent = story.excerpt;
  $("panelTitle").textContent = story.title;
  $("panelLead").textContent = story.excerpt;
  $("storyModal").classList.add("open");
  $("storyModal").setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  updateDiscoveries();
  if (controls) controls.autoRotate = false;
  rotating = false;
  $("autoRotate").classList.remove("selected");
  $("autoRotate").setAttribute("aria-pressed", "false");
  if (controls) setFocus(id);
  const chapterIndex = storyOrder.indexOf(id);
  $("modalProgress").textContent = "CHAPTER " + String(chapterIndex + 1).padStart(2, "0") + " OF " + String(storyOrder.length).padStart(2, "0") + " · ORIGINAL RETELLING";
  $("previousScene").disabled = chapterIndex === 0;
  $("nextScene").textContent = chapterIndex === storyOrder.length - 1 ? "Finish expedition ✓" : "Continue journey →";
  saveProgress();
  $("closeModal").focus();
}
function closeStory() {
  $("storyModal").classList.remove("open");
  $("storyModal").setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  $("readStory").focus();
  rotating = rotationBeforeModal;
  if (controls) controls.autoRotate = rotating;
  $("autoRotate").classList.toggle("selected", rotating);
  $("autoRotate").setAttribute("aria-pressed", String(rotating));
}
function updateDiscoveries() {
  $("discoveryCount").textContent = discovered.size;
  $("chapterCount").textContent = String(discovered.size).padStart(2, "0") + " / " + String(storyOrder.length).padStart(2, "0") + " FOUND";
  $("progressFill").style.width = (discovered.size / storyOrder.length * 100) + "%";
  $("progressFill").setAttribute("aria-valuenow", String(discovered.size));
  document.querySelectorAll("[data-hotspot]").forEach(button => {
    const found = discovered.has(button.dataset.hotspot);
    button.classList.toggle("found", found);
    button.querySelector(".discovery-state").textContent = found ? "✓" : "○";
    button.setAttribute("aria-current", found && button.dataset.hotspot === activeStory ? "step" : "false");
  });
}
function scrollToExplorer() {
  $("journey").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
function setRotation() {
  rotating = !rotating;
  controls.autoRotate = rotating;
  $("autoRotate").classList.toggle("selected", rotating);
  $("autoRotate").setAttribute("aria-pressed", String(rotating));
}
function toggleFullscreen() {
  const target = $("panorama");
  if (!document.fullscreenElement) target.requestFullscreen?.();
  else document.exitFullscreen?.();
}

$("beginJourney").addEventListener("click", scrollToExplorer);
$("enterWorld").addEventListener("click", scrollToExplorer);
$("returnToExplorer").addEventListener("click", scrollToExplorer);
$("readStory").addEventListener("click", () => openStory(activeStory));
$("closeModal").addEventListener("click", closeStory);
document.querySelector("[data-close-modal]").addEventListener("click", closeStory);
function moveStory(direction) {
  const next = storyOrder.indexOf(activeStory) + direction;
  if (next >= 0 && next < storyOrder.length) openStory(storyOrder[next]);
  else if (direction > 0) closeStory();
}
$("previousScene").addEventListener("click", () => moveStory(-1));
$("nextScene").addEventListener("click", () => moveStory(1));
$("resetProgress").addEventListener("click", () => {
  if (!window.confirm("Reset all seven discoveries and start the Ayodhya expedition again?")) return;
  discovered.clear();
  activeStory = storyOrder[0];
  saveProgress();
  updateDiscoveries();
  $("storyExcerpt").textContent = stories[activeStory].excerpt;
  $("panelTitle").textContent = stories[activeStory].title;
  $("panelLead").textContent = stories[activeStory].excerpt;
});
document.querySelectorAll("[data-hotspot]").forEach(button => button.addEventListener("click", () => openStory(button.dataset.hotspot)));
$("zoomIn").addEventListener("click", () => controls?.dollyIn(1.18));
$("zoomOut").addEventListener("click", () => controls?.dollyOut(1.18));
$("autoRotate").addEventListener("click", setRotation);
$("fullscreen").addEventListener("click", toggleFullscreen);
document.addEventListener("keydown", event => {
  if (!$("storyModal").classList.contains("open")) return;
  if (event.key === "Escape") closeStory();
  if (event.key === "ArrowRight" && !event.altKey && !event.ctrlKey && !event.metaKey) moveStory(1);
  if (event.key === "ArrowLeft" && !event.altKey && !event.ctrlKey && !event.metaKey) moveStory(-1);
  if (event.key === "Tab") {
    const focusable = [...$("storyModal").querySelectorAll("button:not([disabled])")];
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && controls) controls.autoRotate = false;
  else if (!document.hidden && controls) controls.autoRotate = rotating;
});

loadProgress();
updateDiscoveries();
if (stories[activeStory]) { $("storyExcerpt").textContent = stories[activeStory].excerpt; $("panelTitle").textContent = stories[activeStory].title; $("panelLead").textContent = stories[activeStory].excerpt; }

try {
  if (!window.THREE || !THREE.OrbitControls) throw new Error("3D engine unavailable");
  createWorld();
} catch (error) {
  console.error("KATHAAYA world initialisation failed:", error);
  $("worldLoading").innerHTML = "<span class='loading-mark'>!</span><span>THE 3D WORLD COULD NOT START. PLEASE REFRESH OR TRY A MODERN BROWSER.</span>";
  viewHint.textContent = "3D WORLD UNAVAILABLE";
  document.querySelectorAll(".viewer-controls button").forEach(button => { button.disabled = true; });
}
