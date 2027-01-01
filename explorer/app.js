const PANORAMA_URL = "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Mysore_palace_panorama_%286%29.jpg/4096px-Mysore_palace_panorama_%286%29.jpg";

const stories = {
  court: {
    title: "The royal court",
    kicker: "RAMAYANA · AYODHYA KANDA",
    excerpt: "Ayodhya was preparing for a celebration. King Dasharatha had resolved to appoint Rama, his eldest son, as heir to the throne.",
    paragraphs: [
      "Ayodhya was preparing for a celebration. King Dasharatha had resolved to appoint Rama, his eldest son, as the heir to the throne. The people welcomed the news with joy.",
      "The royal court stood at the heart of the kingdom. Yet the decision that would change the city was being shaped elsewhere, behind palace doors."
    ]
  },
  promise: {
    title: "Two ancient promises",
    kicker: "RAMAYANA · AYODHYA KANDA",
    excerpt: "A queen recalled two promises. Her requests would turn a coronation into a crisis.",
    paragraphs: [
      "Kaikeyi recalled two boons that Dasharatha had once promised her. She asked that Bharata be crowned king and that Rama spend fourteen years in forest exile.",
      "Dasharatha was overcome with grief. Bound by his word, he faced a choice that would bring sorrow to the kingdom. Details vary across Ramayana traditions."
    ]
  },
  departure: {
    title: "The city gates",
    kicker: "RAMAYANA · AYODHYA KANDA",
    excerpt: "Rama accepted exile. Sita and Lakshmana chose to accompany him beyond the city.",
    paragraphs: [
      "Rama accepted the exile. Sita chose to accompany him, and Lakshmana would not remain behind. Together they prepared to leave the life they had known.",
      "The people of Ayodhya watched their prince depart. A coronation had become a farewell, and the forest journey had begun."
    ]
  }
};

const storyOrder = ["court", "promise", "departure"];
const discovered = new Set();
let activeStory = "court";
let rotating = true;
let viewer;

const panorama = document.getElementById("panorama");
const viewHint = document.getElementById("viewHint");

function setViewerError(message) {
  viewHint.textContent = message;
  panorama.classList.add("viewer-error");
}

if (window.pannellum) {
  viewer = pannellum.viewer("panorama", {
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
  viewer.on("load", () => { viewHint.textContent = "DRAG TO LOOK AROUND · SCROLL TO ZOOM"; });
  viewer.on("error", () => { setViewerError("PANORAMA COULD NOT LOAD · CHECK YOUR CONNECTION"); });
} else {
  setViewerError("THE 360° VIEWER COULD NOT LOAD · REFRESH TO TRY AGAIN");
  document.querySelectorAll(".viewer-controls button").forEach(button => { button.disabled = true; });
}

function makeHotspot(hotSpotDiv, id) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "kathaaya-hotspot";
  button.textContent = "✦";
  button.setAttribute("aria-label", "Discover: " + stories[id].title);
  button.addEventListener("click", event => {
    event.stopPropagation();
    openStory(id);
  });
  hotSpotDiv.appendChild(button);
}

function openStory(id) {
  const story = stories[id];
  if (!story) return;
  activeStory = id;
  discovered.add(id);
  document.getElementById("modalKicker").textContent = story.kicker;
  document.getElementById("modalTitle").textContent = story.title;
  const body = document.getElementById("modalBody");
  body.replaceChildren(...story.paragraphs.map(paragraph => {
    const p = document.createElement("p");
    p.textContent = paragraph;
    return p;
  }));
  document.getElementById("storyExcerpt").textContent = story.excerpt;
  document.getElementById("readStory").setAttribute("aria-label", "Read " + story.title);
  document.getElementById("storyModal").classList.add("open");
  document.getElementById("storyModal").setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  updateDiscoveries();
  document.getElementById("closeModal").focus();
}

function closeStory() {
  document.getElementById("storyModal").classList.remove("open");
  document.getElementById("storyModal").setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  document.getElementById("readStory").focus();
}

function updateDiscoveries() {
  document.getElementById("discoveryCount").textContent = discovered.size;
  document.querySelector(".panel-kicker span").textContent = String(discovered.size).padStart(2, "0") + " / 03 FOUND";
  document.querySelector(".progress-fill").style.width = (discovered.size / storyOrder.length * 100) + "%";
  document.querySelectorAll("[data-hotspot]").forEach(button => {
    const found = discovered.has(button.dataset.hotspot);
    button.classList.toggle("found", found);
    button.querySelector(".discovery-state").textContent = found ? "✓" : "○";
  });
}

function scrollToExplorer() {
  document.getElementById("journey").scrollIntoView({ behavior: "smooth" });
}

document.getElementById("beginJourney").addEventListener("click", scrollToExplorer);
document.getElementById("enterWorld").addEventListener("click", scrollToExplorer);
document.getElementById("returnToExplorer").addEventListener("click", scrollToExplorer);
document.getElementById("readStory").addEventListener("click", () => openStory(activeStory));
document.getElementById("closeModal").addEventListener("click", closeStory);
document.querySelector("[data-close-modal]").addEventListener("click", closeStory);
document.getElementById("nextScene").addEventListener("click", () => {
  const nextIndex = storyOrder.indexOf(activeStory) + 1;
  if (nextIndex < storyOrder.length) {
    openStory(storyOrder[nextIndex]);
  } else {
    closeStory();
  }
});
document.querySelectorAll("[data-hotspot]").forEach(button => {
  button.addEventListener("click", () => openStory(button.dataset.hotspot));
});

if (viewer) {
  document.getElementById("zoomIn").addEventListener("click", () => viewer.setHfov(Math.max(45, viewer.getHfov() - 8), 250));
  document.getElementById("zoomOut").addEventListener("click", () => viewer.setHfov(Math.min(110, viewer.getHfov() + 8), 250));
  document.getElementById("autoRotate").setAttribute("aria-pressed", "true");
  document.getElementById("autoRotate").classList.add("selected");
  document.getElementById("autoRotate").addEventListener("click", event => {
    if (rotating) {
      viewer.stopAutoRotate();
      rotating = false;
    } else {
      viewer.startAutoRotate(-1.2);
      rotating = true;
    }
    event.currentTarget.classList.toggle("selected", rotating);
    event.currentTarget.setAttribute("aria-pressed", String(rotating));
  });
  document.getElementById("fullscreen").addEventListener("click", () => viewer.toggleFullscreen());
}

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && document.getElementById("storyModal").classList.contains("open")) closeStory();
});
