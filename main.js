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
const intro = document.querySelector(".intro");

function finishIntro() {
  if (!site.dataset.intro) return;
  delete site.dataset.intro;
  intro.remove();
}

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  finishIntro();
} else {
  intro.addEventListener("ended", () => {
    intro.pause();
    window.setTimeout(() => {
      if (site.dataset.intro === "play") site.dataset.intro = "move";
    }, 280);
  });

  intro.addEventListener("transitionend", (event) => {
    if (event.propertyName !== "transform" || site.dataset.intro !== "move") return;
    site.dataset.intro = "arrive";
    window.setTimeout(finishIntro, 520);
  });

  intro.addEventListener("error", finishIntro);

  const startIntro = () => {
    intro.play().catch(finishIntro);
  };

  if (intro.readyState >= 2) startIntro();
  else intro.addEventListener("canplay", startIntro, { once: true });
}

const infoButton = document.querySelector(".nav .info");
const directory = document.getElementById("directory");
let closeInfoTimer = null;

function openInfo() {
  clearTimeout(closeInfoTimer);
  site.dataset.info = "open";
  infoButton.setAttribute("aria-expanded", "true");
}

function scheduleCloseInfo() {
  clearTimeout(closeInfoTimer);
  closeInfoTimer = setTimeout(() => {
    delete site.dataset.info;
    infoButton.setAttribute("aria-expanded", "false");
  }, 160);
}

infoButton.addEventListener("pointerenter", openInfo);
infoButton.addEventListener("pointerleave", scheduleCloseInfo);
infoButton.addEventListener("focus", openInfo);
infoButton.addEventListener("blur", scheduleCloseInfo);
directory.addEventListener("pointerenter", openInfo);
directory.addEventListener("pointerleave", scheduleCloseInfo);

const rail = document.getElementById("rail");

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
  if (event.target.closest("a")) return;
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

const cycles = {
  color: [
    { label: "white", value: "#ffffff" },
    { label: "#ff0062", value: "#ff0062" },
    { label: "#ff0055", value: "#ff0055" },
  ],
  face: [
    { label: "helvetica", value: '"Helvetica Neue", Helvetica, "Liberation Sans", Arial, sans-serif' },
    { label: "times", value: '"Times New Roman", Times, serif' },
    { label: "georgia", value: 'Georgia, "Times New Roman", serif' },
    { label: "mono", value: '"Courier New", Courier, monospace' },
  ],
  grid: ["50", "56", "63", "70", "78"],
  mode: ["dark", "light"],
  info: ["rose", "dark", "black", "white"],
};

const infoStyles = {
  rose: ["rgba(255, 0, 98, 0.1)", "15px"],
  dark: ["rgba(0, 0, 0, 0.62)", "16px"],
  black: ["#000000", "0px"],
  white: ["rgba(255, 255, 255, 0.9)", "12px"],
};

const cycleIndex = { color: 0, face: 0, grid: 2, mode: 0, info: 0 };

function applyCycles() {
  const color = cycles.color[cycleIndex.color];
  const light = cycles.mode[cycleIndex.mode] === "light";
  const ink = light && color.value === "#ffffff" ? "#141414" : color.value;
  const root = document.documentElement;
  root.style.setProperty("--ink", ink);
  root.style.setProperty("--face", cycles.face[cycleIndex.face].value);
  root.style.setProperty("--row", `${cycles.grid[cycleIndex.grid]}vh`);
  root.style.setProperty("--page", light ? "#ffffff" : "#000000");
  site.dataset.mode = cycles.mode[cycleIndex.mode];
  const [bg, blur] = infoStyles[cycles.info[cycleIndex.info]];
  root.style.setProperty("--info-bg", bg);
  root.style.setProperty("--info-blur", blur);
  document.querySelector('[data-value="color"]').textContent = light && color.value === "#ffffff" ? "black" : color.label;
  document.querySelector('[data-value="face"]').textContent = cycles.face[cycleIndex.face].label;
  document.querySelector('[data-value="grid"]').textContent = cycles.grid[cycleIndex.grid];
  document.querySelector('[data-value="mode"]').textContent = cycles.mode[cycleIndex.mode];
  document.querySelector('[data-value="info"]').textContent = cycles.info[cycleIndex.info];
}

applyCycles();

document.querySelectorAll("[data-cycle]").forEach((button) => {
  button.addEventListener("click", () => {
    const key = button.dataset.cycle;
    const list = cycles[key];
    cycleIndex[key] = (cycleIndex[key] + 1) % list.length;
    applyCycles();
  });
});

window.addEventListener("keydown", (event) => {
  if (event.key !== "h" && event.key !== "H") return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  site.dataset.hud = site.dataset.hud === "off" ? "on" : "off";
});
