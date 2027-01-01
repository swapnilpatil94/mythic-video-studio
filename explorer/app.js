const PANORAMA_URL = "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Mysore_palace_panorama_%286%29.jpg/4096px-Mysore_palace_panorama_%286%29.jpg";

const stories = {
  court: {
    title: "The royal court",
    kicker: "RAMAYANA · AYODHYA KANDA",
    paragraphs: [
      "Ayodhya was preparing for a celebration. King Dasharatha had resolved to appoint Rama, his eldest son, as the heir to the throne. The people welcomed the news with joy.",
      "The royal court stood at the heart of the kingdom. Yet the decision that would change the city was being shaped elsewhere, behind palace doors."
    ]
  },
  promise: {
    title: "Two ancient promises",
    kicker: "RAMAYANA · AYODHYA KANDA",
    paragraphs: [
      "Kaikeyi recalled two boons that Dasharatha had once promised her. She asked that Bharata be crowned king and that Rama spend fourteen years in forest exile.",
      "Dasharatha was overcome with grief. Bound by his word, he faced a choice that would bring sorrow to the kingdom. This retelling follows the broad account of the Ayodhya Kanda; details vary across Ramayana traditions."
    ]
  },
  departure: {
    title: "The city gates",
    kicker: "RAMAYANA · AYODHYA KANDA",
    paragraphs: [
      "Rama accepted the exile. Sita chose to accompany him, and Lakshmana would not remain behind. Together they prepared to leave the life they had known.",
      "The people of Ayodhya watched their prince depart. A coronation had become a farewell, and the forest journey had begun."
    ]
  }
};

const discovered = new Set();
const viewer = pannellum.viewer("panorama", {
  default: {
    firstScene: "palace-reference",
    autoLoad: true,
    showControls: false,
    showFullscreenCtrl: false,
    showZoomCtrl: false,
    compass: false,
    mouseZoom: true,
    draggable: true,
    friction: 0.12,
    autoRotate: -1.2,
    autoRotateInactivityDelay: 5000,
    autoRotateStopDelay: 1500,
    minHfov: 45,
    maxHfov: 110,
    hfov: 92,
    pitch: -3,
    yaw: 0
  },
  scenes: {
    "palace-reference": {
      title: "Mysore Palace · 360° reference panorama",
      type: "equirectangular",
      panorama: PANORAMA_URL,
      hotSpots: [
        { pitch: -2, yaw: -42, type: "info", text: "The royal court", cssClass: "kathaaya-hotspot", createTooltipFunc: makeHotspot, createTooltipArgs: "court" },
        { pitch: -7, yaw: 4, type: "info", text: "Two ancient promises", cssClass: "kathaaya-hotspot", createTooltipFunc: makeHotspot, createTooltipArgs: "promise" },
        { pitch: -5, yaw: 48, type: "info", text: "The city gates", cssClass: "kathaaya-hotspot", createTooltipFunc: makeHotspot, createTooltipArgs: "departure" }
      ]
    }
  }
});

function makeHotspot(hotSpotDiv, id) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "kathaaya-hotspot";
  button.textContent = "✦";
  button.setAttribute("aria-label", stories[id].title);
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    openStory(id);
  });
  hotSpotDiv.appendChild(button);
}

function openStory(id) {
  const story = stories[id];
  if (!story) return;
  discovered.add(id);
  document.getElementById("modalKicker").textContent = story.kicker;
  document.getElementById("modalTitle").textContent = story.title;
  document.getElementById("modalBody").innerHTML = story.paragraphs.map(p => "<p>" + escapeHtml(p) + "</p>").join("");
  document.getElementById("storyModal").classList.add("open");
  document.getElementById("storyModal").setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  updateDiscoveries();
}
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}
function closeStory() {
  document.getElementById("storyModal").classList.remove("open");
  document.getElementById("storyModal").setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}
function updateDiscoveries() {
  document.getElementById("discoveryCount").textContent = discovered.size;
  document.querySelectorAll("[data-hotspot]").forEach(button => {
    const found = discovered.has(button.dataset.hotspot);
    button.classList.toggle("found", found);
    button.querySelector(".discovery-state").textContent = found ? "✓" : "○";
  });
}
function scrollToExplorer() { document.getElementById("journey").scrollIntoView({ behavior: "smooth" }); }

document.getElementById("beginJourney").addEventListener("click", scrollToExplorer);
document.getElementById("enterWorld").addEventListener("click", scrollToExplorer);
document.getElementById("returnToExplorer").addEventListener("click", scrollToExplorer);
document.getElementById("readStory").addEventListener("click", () => openStory("court"));
document.getElementById("closeModal").addEventListener("click", closeStory);
document.querySelector("[data-close-modal]").addEventListener("click", closeStory);
document.getElementById("nextScene").addEventListener("click", () => {
  closeStory();
  document.getElementById("discoveryList").scrollIntoView({ behavior: "smooth", block: "nearest" });
});
document.querySelectorAll("[data-hotspot]").forEach(button => button.addEventListener("click", () => openStory(button.dataset.hotspot)));

document.getElementById("zoomIn").addEventListener("click", () => viewer.setHfov(Math.max(45, viewer.getHfov() - 8), 250));
document.getElementById("zoomOut").addEventListener("click", () => viewer.setHfov(Math.min(110, viewer.getHfov() + 8), 250));
document.getElementById("autoRotate").addEventListener("click", event => {
  if (viewer.isOrientationActive && viewer.isOrientationActive()) viewer.stopOrientation();
  if (rotating) { viewer.stopAutoRotate(); rotating = false; event.currentTarget.classList.remove("selected"); }
  else { viewer.startAutoRotate(-1.2); rotating = true; event.currentTarget.classList.add("selected"); }
});
let rotating = true;
document.getElementById("fullscreen").addEventListener("click", () => viewer.toggleFullscreen());
document.addEventListener("keydown", event => { if (event.key === "Escape") closeStory(); });
viewer.on("load", () => {
  document.getElementById("viewHint").textContent = "DRAG TO LOOK AROUND · SCROLL TO ZOOM";
});
viewer.on("error", () => {
  document.getElementById("viewHint").textContent = "PANORAMA COULD NOT LOAD · CHECK YOUR CONNECTION";
  document.getElementById("panorama").classList.add("viewer-error");
});
