const localTime = document.querySelector("#local time");

function brusselsClock(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Brussels",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (type) => parts.find((item) => item.type === type).value;
  return `${part("hour")}:${part("minute")}:${part("second")}`;
}

function paintClock() {
  const now = new Date();
  localTime.textContent = brusselsClock(now);
  localTime.dateTime = now.toISOString();
}

paintClock();
setInterval(paintClock, 1000);

const site = document.querySelector(".site");

function clearIntro() {
  delete site.dataset.intro;
}

function preload(src) {
  const img = new Image();
  img.src = src;
  return img.decode().catch(() => {});
}

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  clearIntro();
} else {
  const ready = Promise.race([
    Promise.all([
      preload("assets/flower-flat-mask.png"),
      preload("assets/flower-rise-mask.png"),
      preload("assets/flower-mask.png"),
    ]),
    new Promise((resolve) => window.setTimeout(resolve, 1200)),
  ]);
  ready.then(() => {
    requestAnimationFrame(() => {
      site.dataset.intro = "flat";
    });
    window.setTimeout(() => {
      site.dataset.intro = "mid";
    }, 780);
    window.setTimeout(() => {
      site.dataset.intro = "face";
    }, 1560);
    window.setTimeout(() => {
      site.dataset.intro = "settle";
    }, 2460);
    window.setTimeout(() => {
      site.dataset.intro = "reveal";
    }, 3100);
    window.setTimeout(clearIntro, 4100);
  });
}

const rail = document.getElementById("rail");
const buttons = document.querySelectorAll(".nav button");

const hashToView = {
  "": "projects",
  "#projects": "projects",
  "#contact": "contact",
};

const viewToHash = {
  projects: "#projects",
  contact: "#contact",
};

function applyView(view) {
  site.dataset.view = view;
  buttons.forEach((button) => {
    if (button.dataset.view === "cv") return;
    const current = button.dataset.view === view;
    if (current) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  });
}

function viewFromHash() {
  return hashToView[location.hash] || "projects";
}

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    const view = button.dataset.view;
    if (view === "cv") return;
    const next = viewToHash[view];
    if (location.hash === next) applyView(view);
    else location.hash = next;
  });
});

const cvButton = document.querySelector('.nav button[data-view="cv"]');
const directory = document.getElementById("directory");
let closeCvTimer = null;

function openCv() {
  clearTimeout(closeCvTimer);
  site.dataset.cv = "open";
  cvButton.setAttribute("aria-expanded", "true");
  cvButton.setAttribute("aria-current", "true");
}

function scheduleCloseCv() {
  clearTimeout(closeCvTimer);
  closeCvTimer = setTimeout(() => {
    delete site.dataset.cv;
    cvButton.setAttribute("aria-expanded", "false");
    cvButton.removeAttribute("aria-current");
  }, 160);
}

cvButton.addEventListener("pointerenter", openCv);
cvButton.addEventListener("pointerleave", scheduleCloseCv);
cvButton.addEventListener("focus", openCv);
cvButton.addEventListener("blur", scheduleCloseCv);
directory.querySelectorAll(".col").forEach((col) => {
  col.addEventListener("pointerenter", openCv);
  col.addEventListener("pointerleave", scheduleCloseCv);
});

window.addEventListener("hashchange", () => applyView(viewFromHash()));

rail.addEventListener(
  "wheel",
  (event) => {
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    rail.scrollLeft += event.deltaY;
    event.preventDefault();
  },
  { passive: false }
);

let drag = null;
rail.addEventListener("pointerdown", (event) => {
  if (event.target.closest("a, button")) return;
  drag = { x: event.clientX, left: rail.scrollLeft, pointer: event.pointerId };
  rail.classList.add("is-dragging");
  rail.setPointerCapture(event.pointerId);
});

rail.addEventListener("pointermove", (event) => {
  if (!drag || drag.pointer !== event.pointerId) return;
  rail.scrollLeft = drag.left - (event.clientX - drag.x);
});

function endDrag(event) {
  if (!drag || drag.pointer !== event.pointerId) return;
  drag = null;
  rail.classList.remove("is-dragging");
}

rail.addEventListener("pointerup", endDrag);
rail.addEventListener("pointercancel", endDrag);

applyView(viewFromHash());

const hud = document.getElementById("hud");
const cycles = {
  color: [
    { label: "white", ink: "#ffffff" },
    { label: "ff0055", ink: "#ff0055" },
    { label: "bone", ink: "#f3ead7" },
    { label: "red", ink: "#ff3b30" },
    { label: "blue", ink: "#8eb6ff" },
  ],
  face: [
    { label: "helvetica", family: '"Helvetica Neue", Helvetica, "Liberation Sans", Arial, sans-serif' },
    { label: "inter", family: "Inter, Helvetica, Arial, sans-serif" },
    { label: "serif", family: '"Times New Roman", Times, "Liberation Serif", serif' },
    { label: "mono", family: '"Courier New", "Liberation Mono", ui-monospace, monospace' },
  ],
  grid: [
    { label: "50", row: "50vh" },
    { label: "60", row: "60vh" },
    { label: "70", row: "70vh" },
    { label: "80", row: "80vh" },
    { label: "90", row: "90vh" },
  ],
  opacity: [
    { label: "0%", tint: "0%" },
    { label: "20%", tint: "20%" },
    { label: "40%", tint: "40%" },
    { label: "60%", tint: "60%" },
    { label: "80%", tint: "80%" },
    { label: "100%", tint: "100%" },
  ],
  mode: [
    { label: "dark", page: "#000", scheme: "dark" },
    { label: "light", page: "#ffffff", scheme: "light" },
  ],
};
const cycleIndex = { color: 0, face: 0, grid: 2, opacity: 3, mode: 0 };

function inkFor(option) {
  const light = cycles.mode[cycleIndex.mode].scheme === "light";
  if (light && option.ink.toLowerCase() === "#ffffff") return "#141414";
  return option.ink;
}

function applyCycle(name) {
  const option = cycles[name][cycleIndex[name]];
  const root = document.documentElement;
  if (name === "color") root.style.setProperty("--ink", inkFor(option));
  if (name === "face") root.style.setProperty("--face", option.family);
  if (name === "grid") root.style.setProperty("--row", option.row);
  if (name === "opacity") root.style.setProperty("--tint", option.tint);
  if (name === "mode") {
    root.style.setProperty("--page", option.page);
    root.style.setProperty("color-scheme", option.scheme);
    const color = cycles.color[cycleIndex.color];
    root.style.setProperty("--ink", inkFor(color));
    const colorLabel = option.scheme === "light" && color.ink.toLowerCase() === "#ffffff" ? "black" : color.label;
    hud.querySelector('[data-value="color"]').textContent = colorLabel;
  }
  const label = name === "color" && cycles.mode[cycleIndex.mode].scheme === "light" && option.ink.toLowerCase() === "#ffffff"
    ? "black"
    : option.label;
  hud.querySelector(`[data-value="${name}"]`).textContent = label;
}

hud.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cycle]");
  if (!button) return;
  const name = button.dataset.cycle;
  cycleIndex[name] = (cycleIndex[name] + 1) % cycles[name].length;
  applyCycle(name);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "h" && event.key !== "H") return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.target.closest("input, textarea")) return;
  event.preventDefault();
  hud.hidden = !hud.hidden;
});
