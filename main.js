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

const faces = {
  helvetica: '"Helvetica Neue", Helvetica, "Liberation Sans", Arial, sans-serif',
  times: '"Times New Roman", Times, serif',
  georgia: 'Georgia, "Times New Roman", serif',
  mono: '"Courier New", Courier, monospace',
};

const field = (name) => document.querySelector(`[data-setting="${name}"]`);

function readControl(input) {
  return input.type === "checkbox" ? (input.checked ? "on" : "off") : input.value;
}

function writeControl(input, value) {
  if (input.type === "checkbox") input.checked = value === "on";
  else input.value = value;
}

const pxSettings = {
  pageInset: "--page-inset",
  stripTop: "--strip-top",
  gapImages: "--gap-images",
  gapCaption: "--gap-caption",
  gapCaptionX: "--gap-caption-x",
  navLeft: "--nav-left",
  bioLeft: "--bio-left",
  infoTop: "--info-top",
  listGap: "--list-gap",
  clientsGap: "--clients-gap",
  colExperience: "--col-experience",
  colFeatures: "--col-features",
  colLectures: "--col-lectures",
};

const PRESETS_KEY = "folio-presets";

function rgba(hex, alpha) {
  const raw = hex.replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  const n = Number.parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function isLight(hex) {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 160;
}

function readoutText() {
  const face = document.querySelector(".choice.is-on").dataset.face;
  const lines = [
    `type ${field("scale").value}%`,
    `face ${face}`,
    `type color ${field("ink").value}`,
    `mode ${document.querySelector(".choice[data-mode].is-on").dataset.mode}`,
    `overlay ${field("overlay").checked ? "on" : "off"} ${field("tint").value}`,
    `title hover ${field("titleHover").checked ? field("titleHoverColor").value : "off"}`,
    `info ${field("info").value} ${field("infoOpacity").value}%`,
    `strip ${field("strip").value}vh`,
  ];
  for (const name of Object.keys(pxSettings)) {
    lines.push(`${name} ${field(name).value}px`);
  }
  return lines.join("\n");
}

function applySettings() {
  const scale = Number(field("scale").value);
  const strip = Number(field("strip").value);
  const pickedInk = field("ink").value;
  const tint = field("tint").value;
  const info = field("info").value;
  const infoOpacity = Number(field("infoOpacity").value);
  const face = document.querySelector(".choice[data-face].is-on").dataset.face;
  const mode = document.querySelector(".choice[data-mode].is-on").dataset.mode;
  const light = mode === "light";
  const ink = light && pickedInk.toLowerCase() === "#ffffff" ? "#141414" : pickedInk;
  const titleColor = field("titleHoverColor").value;
  const titleHover = field("titleHover").checked
    ? light && titleColor.toLowerCase() === "#ffffff"
      ? "#141414"
      : titleColor
    : "var(--ink-muted)";
  const root = document.documentElement;
  root.style.setProperty("--ui", String(scale / 100));
  root.style.setProperty("--row", `${strip}vh`);
  root.style.setProperty("--ink", ink);
  root.style.setProperty("--page", light ? "#ffffff" : "#000000");
  root.style.setProperty("--tint", tint);
  root.style.setProperty("--overlay", field("overlay").checked ? "0.82" : "0");
  root.style.setProperty("--title-hover", titleHover);
  root.style.setProperty("--info-bg", rgba(info, infoOpacity / 100));
  root.style.setProperty("--info-blur", infoOpacity >= 95 ? "0px" : "15px");
  root.style.setProperty("--face", faces[face]);
  for (const [name, variable] of Object.entries(pxSettings)) {
    root.style.setProperty(variable, `${field(name).value}px`);
    document.querySelector(`[data-value="${name}"]`).textContent = `${field(name).value}px`;
  }
  root.style.colorScheme = light ? "light" : "dark";
  site.dataset.mode = mode;
  document.querySelector('[data-value="scale"]').textContent = `${scale}%`;
  document.querySelector('[data-value="strip"]').textContent = `${strip}vh`;
  document.querySelector('[data-value="ink"]').textContent = pickedInk;
  document.querySelector('[data-value="mode"]').textContent = mode;
  document.querySelector('[data-value="tint"]').textContent = tint;
  document.querySelector('[data-value="titleHoverColor"]').textContent = field("titleHoverColor").value;
  document.querySelector('[data-value="info"]').textContent = info;
  document.querySelector('[data-value="infoOpacity"]').textContent = `${infoOpacity}%`;
  document.querySelector('[data-value="face"]').textContent = face;
  document.getElementById("hud-readout").textContent = readoutText();
}

function readPresets() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PRESETS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function snapshot() {
  const values = {};
  document.querySelectorAll("[data-setting]").forEach((input) => {
    values[input.dataset.setting] = readControl(input);
  });
  values.face = document.querySelector(".choice[data-face].is-on").dataset.face;
  values.mode = document.querySelector(".choice[data-mode].is-on").dataset.mode;
  return values;
}

function applySnapshot(values) {
  document.querySelectorAll("[data-setting]").forEach((input) => {
    if (values[input.dataset.setting] != null) writeControl(input, values[input.dataset.setting]);
  });
  if (values.face) {
    document.querySelectorAll(".choice[data-face]").forEach((item) => {
      item.classList.toggle("is-on", item.dataset.face === values.face);
    });
  }
  const mode = values.mode || (typeof values.page === "string" && isLight(values.page) ? "light" : values.page ? "dark" : "");
  if (mode) {
    document.querySelectorAll(".choice[data-mode]").forEach((item) => {
      item.classList.toggle("is-on", item.dataset.mode === mode);
    });
  }
  applySettings();
}

function renderPresets() {
  const list = document.getElementById("preset-list");
  list.replaceChildren();
  for (const preset of readPresets()) {
    const row = document.createElement("div");
    row.className = "preset";
    const load = document.createElement("button");
    load.type = "button";
    load.className = "preset";
    const label = document.createElement("span");
    label.textContent = preset.name;
    load.append(label);
    load.addEventListener("click", () => applySnapshot(preset.values));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "preset-delete";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => {
      writePresets(readPresets().filter((item) => item.name !== preset.name));
    });
    row.append(load, remove);
    list.append(row);
  }
}

function writePresets(presets) {
  localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
  renderPresets();
}

applySettings();

document.querySelectorAll("[data-setting]").forEach((input) => {
  input.addEventListener("input", applySettings);
  input.addEventListener("change", applySettings);
});

document.querySelectorAll(".choice[data-face]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".choice[data-face]").forEach((item) => item.classList.toggle("is-on", item === button));
    applySettings();
  });
});

document.querySelectorAll(".choice[data-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".choice[data-mode]").forEach((item) => item.classList.toggle("is-on", item === button));
    applySettings();
  });
});

document.getElementById("preset-save").addEventListener("click", () => {
  const name = document.getElementById("preset-name").value.trim();
  if (!name) return;
  const next = readPresets().filter((item) => item.name !== name);
  next.push({ name, values: snapshot() });
  writePresets(next);
  document.getElementById("preset-name").value = "";
});

document.getElementById("preset-reset").addEventListener("click", () => {
  document.querySelectorAll("[data-setting]").forEach((input) => {
    writeControl(input, input.dataset.default);
  });
  document.querySelectorAll(".choice[data-face]").forEach((item) => {
    item.classList.toggle("is-on", item.dataset.face === "helvetica");
  });
  document.querySelectorAll(".choice[data-mode]").forEach((item) => {
    item.classList.toggle("is-on", item.dataset.mode === "dark");
  });
  applySettings();
});

document.getElementById("preset-copy").addEventListener("click", async () => {
  const text = readoutText();
  try {
    await navigator.clipboard.writeText(text);
    document.getElementById("preset-copy").textContent = "Copied";
  } catch {
    document.getElementById("preset-copy").textContent = "Copy failed";
  }
  window.setTimeout(() => {
    document.getElementById("preset-copy").textContent = "Copy values";
  }, 1200);
});

renderPresets();

window.addEventListener("keydown", (event) => {
  if (event.key !== "h" && event.key !== "H") return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  site.dataset.hud = site.dataset.hud === "off" ? "on" : "off";
});
