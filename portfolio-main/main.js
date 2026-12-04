const site = document.querySelector(".site");
const clockEl = document.querySelector("#local-clock time");
const navWork = document.getElementById("nav-work");
const navInfo = document.getElementById("nav-info");
const brandBtn = document.getElementById("brand-btn");
const infoOverlay = document.getElementById("info-overlay");
const infoGrid = document.getElementById("info-grid");
const infoFooter = document.getElementById("info-footer");
const viewWorks = document.getElementById("view-works");
const viewProject = document.getElementById("view-project");
const rail = document.getElementById("rail");
const topbar = document.getElementById("topbar");
const clockGroup = document.getElementById("local-clock");
const projectHero = document.getElementById("project-hero");
const projectMeta = document.getElementById("project-meta");
const projectMetaTitle = document.getElementById("project-meta-title");
const projectMetaYear = document.getElementById("project-meta-year");
const projectCollaborators = document.getElementById("project-collaborators");
const projectCollaboratorsToggle = document.getElementById("project-collaborators-toggle");
const projectCollaboratorsList = document.getElementById("project-collaborators-list");
const projectPrevBtn = document.getElementById("project-prev");
const projectNextBtn = document.getElementById("project-next");
const projectStickyNav = document.getElementById("project-sticky-nav");
const projectPrevDock = document.getElementById("project-prev-dock");
const projectNextDock = document.getElementById("project-next-dock");
const projectNavSentinel = document.getElementById("project-nav-sentinel");
const projectStatementText = document.getElementById("project-statement-text");
const projectGallery = document.getElementById("project-gallery");
const projectBody = document.getElementById("project-body");
const introStage = document.getElementById("intro-stage");
const introMark = document.getElementById("intro-mark");
const introVideo = document.getElementById("intro-video");
const introFreeze = document.getElementById("intro-freeze");
let projectNavStuck = false;

const PROJECTS_CONTENT_URL = "projects-content.json";
const PROJECT_SLUGS = [
  "kvs",
  "club-mate",
  "scope",
  "komono",
  "moodfamily",
  "komorebi",
  "mesence",
  "kalei",
  "shelter",
  "arnaud",
  "petit-pain",
  "priscilla",
  "hockney",
  "lars",
  "oriana",
  "vormen",
  "macreidex",
  "designers",
];
const WORKS_THUMB_HEIGHT = 638;

/** Known thumb aspect ratios (w/h) matching Figma Works rail card sizes */
const THUMB_ASPECT = {
  moodfamily: 483 / 633,
  komono: 507 / 634,
  scope: 1781 / 2400,
  komorebi: 464 / 636,
  "club-mate": 401 / 576,
  kvs: 1607 / 2400,
  kalei: 506 / 634,
  mesence: 477 / 637,
  priscilla: 488 / 635,
  shelter: 406 / 518,
  "petit-pain": 487 / 637,
  arnaud: 1024 / 617,
  lars: 897 / 637,
  vormen: 492 / 638,
  oriana: 638 / 638,
  hockney: 485 / 638,
  macreidex: 944 / 638,
  designers: 637 / 637,
};

const themeSwatches = Array.from(document.querySelectorAll("[data-theme-choice]"));

function getThemeColor(theme = site.dataset.theme) {
  return theme === "light" ? "#ffffff" : "#000000";
}

function setBrowserThemeColor(color) {
  const prev = document.querySelector('meta[name="theme-color"]');
  if (prev) prev.remove();
  const next = document.createElement("meta");
  next.name = "theme-color";
  next.id = "theme-color";
  next.content = color;
  document.head.appendChild(next);
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
}

function applyTheme(nextTheme, { persist = true } = {}) {
  const theme = nextTheme === "light" ? "light" : "dark";
  site.dataset.theme = theme;
  document.documentElement.dataset.theme = theme;
  themeSwatches.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.themeChoice === theme));
  });
  if (persist) {
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }
  setBrowserThemeColor(getThemeColor(theme));
}

(() => {
  let savedTheme = "dark";
  try {
    const stored = localStorage.getItem("theme");
    if (stored === "light" || stored === "dark") savedTheme = stored;
  } catch {
    // Ignore storage errors
  }
  applyTheme(savedTheme, { persist: false });
})();

themeSwatches.forEach((btn) => {
  btn.addEventListener("click", (event) => {
    event.stopPropagation();
    applyTheme(btn.dataset.themeChoice);
  });
});

let projects = [];
let currentProjectIndex = 0;

function pickThumbMedia(entry) {
  if (entry?.thumb?.src) {
    return {
      type: entry.thumb.type === "video" ? "video" : "img",
      src: entry.thumb.src,
      alt: entry.thumb.alt || "",
      mobileSrc: entry.thumb.mobileSrc,
    };
  }
  const media = Array.isArray(entry.media) ? entry.media : [];
  const firstImage = media.find((item) => item.type === "img");
  return firstImage || media[0] || null;
}

function cardSizeForSlug(slug) {
  const aspect = THUMB_ASPECT[slug] || 1;
  const height = WORKS_THUMB_HEIGHT;
  const width = Math.round(height * aspect);
  return { width, height, isLandscape: width >= height };
}

function normalizeCollaborators(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      if (typeof entry === "string") {
        const name = entry.trim();
        return name ? { name, url: "" } : null;
      }
      if (entry && typeof entry.name === "string") {
        const name = entry.name.trim();
        if (!name) return null;
        const url = typeof entry.url === "string" ? entry.url.trim() : "";
        return { name, url };
      }
      return null;
    })
    .filter(Boolean);
}

let collaboratorsPinned = false;
let collaboratorsHoverSuppressed = false;

function setCollaboratorsExpanded(expanded, { pinned } = {}) {
  if (!projectCollaboratorsToggle || !projectCollaboratorsList || !projectCollaborators) return;
  if (typeof pinned === "boolean") {
    collaboratorsPinned = pinned;
  }
  if (!expanded) {
    collaboratorsPinned = false;
  }
  projectCollaboratorsToggle.setAttribute("aria-expanded", String(expanded));
  projectCollaborators.toggleAttribute("data-open", expanded);
  projectCollaborators.toggleAttribute("data-pinned", collaboratorsPinned);
  projectCollaboratorsList.hidden = !expanded;
}

function resetCollaboratorsInteraction() {
  collaboratorsPinned = false;
  collaboratorsHoverSuppressed = false;
  setCollaboratorsExpanded(false);
}

function renderCollaboratorsList(collaborators) {
  if (!projectCollaborators || !projectCollaboratorsList) return;
  const hasCollaborators = collaborators.length > 0;
  projectCollaborators.hidden = !hasCollaborators;
  projectCollaboratorsList.replaceChildren();
  collaborators.forEach(({ name, url }) => {
    const li = document.createElement("li");
    if (url) {
      const link = document.createElement("a");
      link.className = "project-collaborator-link";
      link.href = url;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = name;
      li.appendChild(link);
    } else {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "project-collaborator-link";
      button.textContent = name;
      li.appendChild(button);
    }
    projectCollaboratorsList.appendChild(li);
  });
  resetCollaboratorsInteraction();
}

function normalizeProject(slug, entry, index) {
  const thumb = pickThumbMedia(entry);
  const size = cardSizeForSlug(slug);
  const title = entry.title || slug;
  const role = entry.role || "";
  return {
    index,
    slug,
    title,
    titleLabel: role ? `${title}, ` : title,
    role,
    year: entry.year || "",
    indexYear: entry.indexYear || entry.year || "",
    statementHtml: entry.statementHtml || "",
    collaborators: normalizeCollaborators(entry.collaborators),
    media: Array.isArray(entry.media) ? entry.media : [],
    thumb,
    mediaType: thumb?.type === "video" ? "video" : "img",
    mediaSrc: thumb?.src || "",
    mediaAlt: thumb?.alt || `${title}${role ? `, ${role}` : ""}`,
    isLandscape: size.isLandscape,
    cardWidth: size.width,
    cardHeight: size.height,
  };
}

function createPortfolioMedia(item, { lazy = true, eager = false } = {}) {
  if (!item) return document.createTextNode("");

  if (item.type === "video") {
    const video = document.createElement("video");
    video.src = item.src;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.autoplay = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("aria-label", item.alt || "");
    video.preload = eager ? "auto" : "metadata";
    video.play?.().catch(() => {});
    return video;
  }

  const img = document.createElement("img");
  img.src = item.src;
  img.alt = item.alt || "";
  if (lazy && !eager) img.loading = "lazy";
  else img.loading = "eager";
  img.decoding = "async";

  if (item.mobileSrc) {
    const picture = document.createElement("picture");
    const source = document.createElement("source");
    source.media = "(max-width: 820px)";
    source.srcset = item.mobileSrc;
    picture.append(source, img);
    return picture;
  }

  return img;
}

function appendGridMedia(host, item, { crop = false } = {}) {
  const mediaNode = createPortfolioMedia(item, { lazy: true });
  if (crop) {
    const frame = document.createElement("div");
    frame.className = "crop-frame";
    frame.appendChild(mediaNode);
    host.appendChild(frame);
  } else {
    host.appendChild(mediaNode);
  }
}

function renderProjectGallery(media) {
  if (!projectGallery) return;
  projectGallery.replaceChildren();

  const bodyMedia = (media || []).filter((item) => item.layoutHint !== "hero");
  let i = 0;
  let rowCount = 0;

  while (i < bodyMedia.length) {
    const item = bodyMedia[i];
    const hint = item.layoutHint || "full-width";

    if (hint === "2-column-left" || hint === "2-column-right") {
      const row = document.createElement("div");
      row.className = "project-grid-row grid-20";
      if (rowCount === 1) row.classList.add("is-second");
      rowCount += 1;

      let leftItem = hint === "2-column-left" ? item : null;
      let rightItem = hint === "2-column-right" ? item : null;
      let consumed = 1;

      if (leftItem && bodyMedia[i + 1]?.layoutHint === "2-column-right") {
        rightItem = bodyMedia[i + 1];
        consumed = 2;
      } else if (rightItem && bodyMedia[i + 1]?.layoutHint === "2-column-left") {
        // Unusual order — still pair into one row
        leftItem = bodyMedia[i + 1];
        consumed = 2;
      }

      if (leftItem) {
        const left = document.createElement("div");
        left.className = "project-grid-left";
        appendGridMedia(left, leftItem, { crop: true });
        row.appendChild(left);
      }
      if (rightItem) {
        const right = document.createElement("div");
        right.className = "project-grid-right";
        appendGridMedia(right, rightItem, { crop: false });
        row.appendChild(right);
      }

      projectGallery.appendChild(row);
      i += consumed;
      continue;
    }

    const wrap = document.createElement("div");
    wrap.className = "project-center-media";
    appendGridMedia(wrap, item, { crop: false });
    projectGallery.appendChild(wrap);
    i += 1;
  }
}

function renderWorksRail() {
  if (!rail) return;
  rail.replaceChildren();

  projects.forEach((item) => {
    const article = document.createElement("article");
    article.className = "project";
    article.dataset.project = String(item.index);
    article.dataset.slug = item.slug;
    article.style.setProperty("--w", String(item.cardWidth));
    article.style.setProperty("--h", String(item.cardHeight));

    const media = document.createElement("div");
    media.className = "media is-cover";

    if (item.thumb) {
      media.appendChild(
        createPortfolioMedia(item.thumb, {
          lazy: item.index > 1,
          eager: item.index === 0,
        })
      );
    }

    const caption = document.createElement("div");
    caption.className = "caption";

    const title = document.createElement("p");
    title.className = "caption-title";
    if (item.role) {
      const name = document.createElement("span");
      name.textContent = item.titleLabel;
      const role = document.createElement("span");
      role.className = "muted";
      role.textContent = item.role;
      title.append(name, role);
    } else {
      title.textContent = item.title;
    }

    const year = document.createElement("p");
    year.className = "caption-year muted";
    year.textContent = item.indexYear || item.year;

    caption.append(title, year);
    article.append(media, caption);
    rail.appendChild(article);
  });
}

async function loadProjectsContent() {
  const response = await fetch(PROJECTS_CONTENT_URL, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`Failed to load ${PROJECTS_CONTENT_URL} (${response.status})`);
  }
  const data = await response.json();
  projects = PROJECT_SLUGS.filter((slug) => data[slug]).map((slug, index) =>
    normalizeProject(slug, data[slug], index)
  );
  currentProjectIndex = 0;
  renderWorksRail();
}

// Live Brussels clock
function brusselsTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Brussels",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const pick = (type) => parts.find((part) => part.type === type).value;
  return `${pick("hour")}:${pick("minute")}:${pick("second")}`;
}

function updateClock() {
  const now = new Date();
  clockEl.textContent = brusselsTime(now);
  clockEl.dateTime = now.toISOString();
}

updateClock();
setInterval(updateClock, 1000);

// Info overlay interactions (ON_HOVER -> OVERLAY, 300ms ease-out dissolve)
let closeTimer = null;

function openInfo() {
  clearTimeout(closeTimer);
  site.dataset.info = "open";
  navInfo.setAttribute("aria-expanded", "true");
  infoOverlay.setAttribute("aria-hidden", "false");
}

function scheduleCloseInfo() {
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    site.dataset.info = "closed";
    navInfo.setAttribute("aria-expanded", "false");
    infoOverlay.setAttribute("aria-hidden", "true");
  }, 120);
}

function closeInfoNow() {
  clearTimeout(closeTimer);
  site.dataset.info = "closed";
  navInfo.setAttribute("aria-expanded", "false");
  infoOverlay.setAttribute("aria-hidden", "true");
}

navInfo.addEventListener("pointerenter", openInfo);
navInfo.addEventListener("pointerleave", scheduleCloseInfo);
navInfo.addEventListener("focus", openInfo);
navInfo.addEventListener("click", () => {
  if (site.dataset.info === "open") closeInfoNow();
  else openInfo();
});

infoGrid.addEventListener("pointerenter", openInfo);
infoGrid.addEventListener("pointerleave", scheduleCloseInfo);
infoFooter.addEventListener("pointerenter", openInfo);
infoFooter.addEventListener("pointerleave", scheduleCloseInfo);
infoOverlay.addEventListener("click", (event) => {
  if (event.target === infoOverlay) closeInfoNow();
});

// Project page rendering and cycling
function renderProject(index) {
  if (!projects.length) return;
  const item = projects[index] || projects[0];
  currentProjectIndex = item.index;

  // Update metadata bar
  projectMetaTitle.replaceChildren();
  const nameSpan = document.createElement("span");
  nameSpan.className = "project-name";
  nameSpan.textContent = item.role ? `${item.title}, ` : item.title;
  projectMetaTitle.appendChild(nameSpan);

  if (item.role) {
    const roleSpan = document.createElement("span");
    roleSpan.className = "project-role";
    roleSpan.textContent = item.role;
    projectMetaTitle.appendChild(roleSpan);
  }

  projectMetaYear.textContent = item.year;

  renderCollaboratorsList(item.collaborators);

  // Hero from JSON (layoutHint: hero) + statement + ordered gallery
  projectHero.replaceChildren();
  projectHero.classList.remove("is-shelter-hero", "is-cover-hero", "is-contain-hero");
  projectHero.classList.add(item.isLandscape ? "is-cover-hero" : "is-contain-hero");

  const heroItem =
    item.media.find((media) => media.layoutHint === "hero") || item.media[0] || item.thumb;
  if (heroItem) {
    projectHero.appendChild(createPortfolioMedia(heroItem, { eager: true, lazy: false }));
  }

  projectStatementText.innerHTML = item.statementHtml || "";
  renderProjectGallery(item.media);
}

function syncScrollbarWidth() {
  const isProject = site.dataset.view === "project" && !viewProject.hidden;
  const scrollbarWidth = isProject
    ? Math.max(0, viewProject.offsetWidth - viewProject.clientWidth)
    : 0;
  site.style.setProperty("--scrollbar-w", `${scrollbarWidth}px`);
}

function clearProjectNavStick() {
  projectNavStuck = false;
  if (projectStickyNav) {
    projectStickyNav.hidden = true;
    projectStickyNav.setAttribute("aria-hidden", "true");
  }
  projectPrevBtn?.classList.remove("is-ghost");
  projectNextBtn?.classList.remove("is-ghost");
}

function syncProjectNavStick() {
  if (
    site.dataset.view !== "project" ||
    viewProject.hidden ||
    !projectPrevBtn ||
    !projectNextBtn ||
    !projectStickyNav ||
    !clockGroup ||
    !topbar
  ) {
    clearProjectNavStick();
    return;
  }

  // In-flow Prev/Next live inside .view-project and cannot paint above the fixed
  // topbar (z-index 30). Hand off to .project-sticky-nav (z-index 40) as soon as
  // they enter the solid topbar band, then clamp at clock height.
  const clockTop = clockGroup.getBoundingClientRect().top;
  const topbarBottom = topbar.getBoundingClientRect().bottom;
  const inFlowTop = projectPrevBtn.getBoundingClientRect().top;
  const dockTop = Math.max(clockTop, inFlowTop);
  site.style.setProperty("--project-nav-stick-top", `${dockTop}px`);

  const shouldDock = inFlowTop <= topbarBottom + 0.5;

  if (shouldDock) {
    projectStickyNav.hidden = false;
    projectStickyNav.setAttribute("aria-hidden", "false");
    projectPrevBtn.classList.add("is-ghost");
    projectNextBtn.classList.add("is-ghost");
    projectNavStuck = true;
  } else {
    clearProjectNavStick();
  }
}

let projectNavStickRaf = 0;
function queueProjectNavStick() {
  if (projectNavStickRaf) return;
  projectNavStickRaf = requestAnimationFrame(() => {
    projectNavStickRaf = 0;
    syncProjectNavStick();
  });
}

function openProject(index, { instant = false } = {}) {
  closeInfoNow();
  resetCollaboratorsInteraction();
  clearProjectNavStick();
  renderProject(index);
  site.dataset.view = "project";
  setBrowserThemeColor(getThemeColor());
  viewWorks.hidden = true;
  viewProject.hidden = false;
  syncScrollbarWidth();
  viewProject.scrollTo({ top: 0, behavior: instant ? "auto" : "smooth" });
  requestAnimationFrame(syncProjectNavStick);
}

function openWorks() {
  closeInfoNow();
  clearProjectNavStick();
  site.dataset.view = "works";
  setBrowserThemeColor(getThemeColor());
  viewProject.hidden = true;
  viewWorks.hidden = false;
  syncScrollbarWidth();
  viewProject.scrollTop = 0;
}

if (typeof ResizeObserver === "function") {
  const projectResizeObserver = new ResizeObserver(() => {
    syncScrollbarWidth();
    if (projectNavStuck) clearProjectNavStick();
    syncProjectNavStick();
  });
  projectResizeObserver.observe(viewProject);
  if (projectBody) projectResizeObserver.observe(projectBody);
  if (projectMeta) projectResizeObserver.observe(projectMeta);
}
window.addEventListener("resize", () => {
  syncScrollbarWidth();
  if (projectNavStuck) clearProjectNavStick();
  syncProjectNavStick();
});

viewProject.addEventListener("scroll", queueProjectNavStick, { passive: true });

if (typeof IntersectionObserver === "function" && projectNavSentinel && topbar) {
  const topbarBand = Math.max(12, Math.ceil(topbar.getBoundingClientRect().height));
  const projectNavStickObserver = new IntersectionObserver(
    () => queueProjectNavStick(),
    {
      root: viewProject,
      // Fire when the meta-row sentinel enters the solid topbar band
      rootMargin: `-${topbarBand}px 0px 0px 0px`,
      threshold: [0, 1],
    }
  );
  projectNavStickObserver.observe(projectNavSentinel);
}

navWork.addEventListener("click", (event) => {
  event.stopPropagation();
  openWorks();
});

brandBtn?.addEventListener("click", (event) => {
  event.stopPropagation();
  // Only navigate once Comp3 has finished and the logo sits in its final top-left slot
  if (site.dataset.intro !== "done") return;
  openWorks();
});

// Prototype interaction on Project page: clicking top bar scrolls smoothly to top
topbar.addEventListener("click", (event) => {
  if (site.dataset.view !== "project") return;
  if (event.target.closest("button")) return;
  viewProject.scrollTo({ top: 0, behavior: "smooth" });
});

// Cycle to the previous or next project in the list
function goToPreviousProject() {
  const prevIndex = (currentProjectIndex - 1 + projects.length) % projects.length;
  openProject(prevIndex, { instant: true });
}

function goToNextProject() {
  const nextIndex = (currentProjectIndex + 1) % projects.length;
  openProject(nextIndex, { instant: true });
}

projectPrevBtn.addEventListener("click", goToPreviousProject);
projectNextBtn.addEventListener("click", goToNextProject);
projectPrevDock?.addEventListener("click", goToPreviousProject);
projectNextDock?.addEventListener("click", goToNextProject);

if (projectCollaborators && projectCollaboratorsToggle) {
  // Hover root wraps title + list so moving onto names doesn't count as leave.
  projectCollaborators.addEventListener("mouseenter", () => {
    if (collaboratorsHoverSuppressed) return;
    setCollaboratorsExpanded(true);
  });
  projectCollaborators.addEventListener("mouseleave", () => {
    collaboratorsHoverSuppressed = false;
    if (!collaboratorsPinned) {
      setCollaboratorsExpanded(false);
    }
  });
  projectCollaboratorsToggle.addEventListener("click", (event) => {
    event.preventDefault();
    if (collaboratorsPinned) {
      // Unpin + close; suppress hover reopen until pointer leaves the root.
      collaboratorsHoverSuppressed = true;
      setCollaboratorsExpanded(false, { pinned: false });
      return;
    }
    setCollaboratorsExpanded(true, { pinned: true });
  });
}

// Horizontal rail wheel + drag scrolling + click-to-open-project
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
let draggedDistance = 0;

rail.addEventListener("pointerdown", (event) => {
  if (event.target.closest("a")) return;
  drag = {
    x: event.clientX,
    left: rail.scrollLeft,
    pointerId: event.pointerId,
    captured: false,
  };
  draggedDistance = 0;
});

rail.addEventListener("pointermove", (event) => {
  if (!drag || drag.pointerId !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  draggedDistance = Math.max(draggedDistance, Math.abs(dx));
  if (draggedDistance > 5 && !drag.captured) {
    drag.captured = true;
    rail.classList.add("is-dragging");
    rail.setPointerCapture(event.pointerId);
  }
  if (drag.captured) {
    rail.scrollLeft = drag.left - dx;
  }
});

function stopDrag(event) {
  if (!drag || drag.pointerId !== event.pointerId) return;
  if (drag.captured && rail.hasPointerCapture(event.pointerId)) {
    rail.releasePointerCapture(event.pointerId);
  }
  drag = null;
  rail.classList.remove("is-dragging");
}

rail.addEventListener("pointerup", stopDrag);
rail.addEventListener("pointercancel", stopDrag);

rail.addEventListener("click", (event) => {
  if (draggedDistance > 5) return;
  if (event.target.closest("a")) return;
  const card = event.target.closest(".project");
  if (!card) return;
  const idx = Number(card.dataset.project);
  openProject(idx, { instant: true });
});

// Close info on Escape
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && site.dataset.info === "open") {
    closeInfoNow();
  }
});

/* -------------------------------------------------------------------------- */
/* Comp3 intro: centered play → freeze → fly to brand → staggered UI reveal   */
/* -------------------------------------------------------------------------- */

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function hideIntroStage() {
  if (!introStage) return;
  introStage.hidden = true;
  introStage.setAttribute("aria-hidden", "true");
  if (introMark) {
    introMark.classList.remove("is-flying");
    introMark.style.cssText = "";
  }
  if (introFreeze) {
    introFreeze.style.opacity = "";
  }
}

function getBrandMarkRect() {
  // Prefer the visible mark (<img>), not a padded wrapper — must match flyer framing.
  const brandImg = brandBtn?.querySelector("img");
  const target = brandImg || brandBtn;
  if (!target) {
    return null;
  }
  return target.getBoundingClientRect();
}

function finishIntroReveal() {
  // Reveal brand under the flyer first (same rect / framing), then drop the flyer
  // so there is never a frame where a second logo pops in at a different spot.
  site.dataset.intro = "revealing";

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      hideIntroStage();
      window.setTimeout(() => {
        site.dataset.intro = "done";
      }, 900);
    });
  });
}

function skipIntroToFinal() {
  site.dataset.intro = "done";
  hideIntroStage();
  if (introVideo) {
    try {
      introVideo.pause();
    } catch {
      // Ignore
    }
  }
}

function freezeIntroOnLastFrame() {
  if (!introVideo) return;
  try {
    if (Number.isFinite(introVideo.duration) && introVideo.duration > 0) {
      introVideo.currentTime = Math.max(0, introVideo.duration - 0.05);
    }
    introVideo.pause();
  } catch {
    // Ignore seek errors
  }
  if (introFreeze) {
    introFreeze.hidden = false;
  }
  if (introVideo) {
    introVideo.style.opacity = "0";
  }
}

function waitForIntroVideoEnd(video) {
  return new Promise((resolve) => {
    let settled = false;
    let stallTimer = 0;
    let progressWatch = 0;
    let hardTimeout = 0;
    let readyTimeout = 0;
    let lastTime = -1;

    const cleanup = () => {
      if (!video) return;
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("error", onError);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(progressWatch);
      window.clearTimeout(hardTimeout);
      window.clearTimeout(stallTimer);
      window.clearTimeout(readyTimeout);
    };

    const done = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };

    if (!video) {
      done();
      return;
    }

    const nearEnd = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return false;
      return video.currentTime >= video.duration - 0.08 || video.ended;
    };

    const resumePlayback = () => {
      if (settled || site.dataset.intro !== "playing") return;
      if (document.hidden) return;
      if (!video.paused || video.ended) return;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Autoplay/resume blocked — fail forward so UI is never stuck hidden
          done();
        });
      }
    };

    const onEnded = () => done();
    const onError = () => done();
    const onTimeUpdate = () => {
      if (nearEnd()) done();
    };
    const onPause = () => {
      if (settled || nearEnd()) return;
      // Browsers (and backgrounded tabs) can pause mid-intro; resume or fail forward.
      window.clearTimeout(stallTimer);
      stallTimer = window.setTimeout(() => {
        if (settled || nearEnd()) return;
        resumePlayback();
      }, 120);
    };
    const onVisibility = () => {
      if (!document.hidden) resumePlayback();
    };

    video.addEventListener("ended", onEnded);
    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("pause", onPause);
    video.addEventListener("error", onError, { once: true });
    document.addEventListener("visibilitychange", onVisibility);

    // Poll progress so a silent stall (no timeupdate) cannot leave Works UI hidden.
    progressWatch = window.setInterval(() => {
      if (settled) return;
      if (nearEnd()) {
        done();
        return;
      }
      if (video.paused) {
        resumePlayback();
        return;
      }
      if (video.currentTime === lastTime && video.readyState >= 2) {
        // Decoder stalled while "playing" — nudge forward.
        resumePlayback();
      }
      lastTime = video.currentTime;
    }, 250);

    const durationMs =
      Number.isFinite(video.duration) && video.duration > 0
        ? video.duration * 1000
        : 4000;
    hardTimeout = window.setTimeout(() => {
      if (settled) return;
      done();
    }, Math.max(durationMs + 2000, 10000));

    // Fast path if already ended / never ready
    if (nearEnd()) {
      done();
      return;
    }
    if (video.readyState < 2) {
      readyTimeout = window.setTimeout(() => {
        if (settled) return;
        if (video.readyState < 2) done();
      }, 8000);
    }
  });
}

async function flyIntroMarkToBrand() {
  if (!introMark || !brandBtn) return;

  const from = introMark.getBoundingClientRect();
  // Brand sits at its final layout slot during playing (no translateY), so this
  // is the exact resting rect the flyer must cover — no vertical handoff jump.
  const to = getBrandMarkRect();
  if (!to || to.width < 1 || to.height < 1) return;

  const brandImg = brandBtn.querySelector("img");
  const endOpacity = brandImg
    ? Number.parseFloat(window.getComputedStyle(brandImg).opacity) || 1
    : 1;

  introMark.classList.add("is-flying");
  Object.assign(introMark.style, {
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
  });

  // Force layout before animating
  introMark.getBoundingClientRect();

  const animation = introMark.animate(
    [
      {
        left: `${from.left}px`,
        top: `${from.top}px`,
        width: `${from.width}px`,
        height: `${from.height}px`,
        opacity: 1,
      },
      {
        left: `${to.left}px`,
        top: `${to.top}px`,
        width: `${to.width}px`,
        height: `${to.height}px`,
        opacity: endOpacity,
      },
    ],
    {
      duration: 900,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "forwards",
    }
  );

  try {
    await animation.finished;
  } catch {
    // Animation cancelled
  }

  // Commit final geometry in style so a second measure (debug / settle) matches brand.
  Object.assign(introMark.style, {
    left: `${to.left}px`,
    top: `${to.top}px`,
    width: `${to.width}px`,
    height: `${to.height}px`,
    opacity: String(endOpacity),
  });
  animation.cancel();
}

async function runComp3Intro() {
  if (!introStage || !introMark || !introVideo) {
    skipIntroToFinal();
    return;
  }

  site.dataset.intro = "playing";
  introStage.hidden = false;
  introStage.setAttribute("aria-hidden", "false");
  if (introFreeze) introFreeze.hidden = true;
  introVideo.style.opacity = "1";

  try {
    introVideo.currentTime = 0;
  } catch {
    // Ignore
  }

  const playPromise = introVideo.play();
  if (playPromise && typeof playPromise.then === "function") {
    try {
      await playPromise;
    } catch {
      // Autoplay blocked or decode failure — freeze on poster and continue
      freezeIntroOnLastFrame();
      await new Promise((r) => setTimeout(r, 280));
      await flyIntroMarkToBrand();
      finishIntroReveal();
      return;
    }
  }

  await waitForIntroVideoEnd(introVideo);
  freezeIntroOnLastFrame();
  await new Promise((r) => setTimeout(r, 120));
  await flyIntroMarkToBrand();
  finishIntroReveal();
}

function shouldForceIntroReplay() {
  // Optional helper: ?intro=1 still accepted for explicit replay via full reload.
  // Normal visits no longer need it — intro runs on every full document load.
  try {
    return new URLSearchParams(window.location.search).get("intro") === "1";
  } catch {
    return false;
  }
}

function initComp3Intro() {
  // Once per full page load (SPA Works ↔ Project does not re-enter here).
  // No sessionStorage skip — every fresh open / hard reload plays the intro.
  // ?intro=1 (shouldForceIntroReplay) remains a valid force-reload helper URL.
  if (prefersReducedMotion() || site.dataset.view !== "works") {
    skipIntroToFinal();
    return;
  }

  // Start after first paint so brand metrics are stable for the fly animation
  requestAnimationFrame(() => {
    runComp3Intro();
  });
}

loadProjectsContent()
  .catch((error) => {
    console.error(error);
  })
  .finally(() => {
    initComp3Intro();
  });
