import { setCategory } from "./roster.js";
import { renderSpecs } from "./showroom/specs.js";

const $ = (selector, root = document) => root.querySelector(selector);

const body = document.body;
const app = $("#app");
const main = $("#main");
const sidebar = $("#sidebar");
const mobileBar = $("#mobileBar");
const scrim = $("#scrim");
const drawerToggle = $("#drawerToggle");
const collapseButton = $("#sidebarCollapse");
const closeButton = $("#sidebarClose");
const tooltip = $("#navTooltip");
const mobileSection = $("#mobileSection");

const links = [...document.querySelectorAll(".nav-link")];
const views = new Map(
  [...document.querySelectorAll(".view")].map((el) => [el.dataset.view, el])
);

const mqMobile = window.matchMedia("(max-width: 899px)");
const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");

/* =========================================================
   ROUTES
   ========================================================= */

const ROUTES = {
  overview: {
    view: "overview",
    title: "Overview",
    doc: "Ducati Corse | MotoGP Rider Lineup 2025–2026"
  },
  riders: {
    view: "roster",
    category: "rider",
    title: "Riders",
    doc: "Riders | Ducati Corse MotoGP"
  },
  liveries: {
    view: "roster",
    category: "livery",
    title: "Liveries",
    doc: "Liveries | Ducati Corse MotoGP"
  },
  showroom: {
    view: "showroom",
    title: "3D Showroom",
    doc: "3D Showroom — Desmosedici GP26 | Ducati Corse"
  },
  achievements: {
    view: "achievements",
    title: "Achievements",
    doc: "Achievements — 100 Kemenangan MotoGP | Ducati Corse"
  }
};

// Anchor lama dari versi sebelum sidebar.
const LEGACY_HASHES = {
  lineup: "riders",
  "ducati-centenary": "achievements"
};

// State modul — dideklarasikan di atas agar aman dipakai fungsi mana pun.
let tooltipTimer = 0;

const DEFAULT_ROUTE = "overview";

function routeFromHash() {
  const raw = window.location.hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  const key = LEGACY_HASHES[raw] ?? raw;
  return Object.hasOwn(ROUTES, key) ? key : null;
}

let currentRoute = null;
let isFirstRender = true;

function showRoute(key) {
  const route = ROUTES[key];
  const previous = currentRoute ? ROUTES[currentRoute] : null;
  const changed = currentRoute !== key;

  currentRoute = key;
  hideTooltip(true);

  // Berhenti merender showroom saat meninggalkannya.
  if (previous?.view === "showroom" && route.view !== "showroom") {
    showroom?.pause();
  }

  views.forEach((element, name) => {
    const active = name === route.view;

    if (!active) {
      element.hidden = true;
      element.classList.remove("is-entering");
      return;
    }

    if (element.hidden || changed) {
      element.hidden = false;
      element.classList.remove("is-entering");
      void element.offsetWidth; // restart animasi
      element.classList.add("is-entering");
    }
  });

  if (route.category) {
    setCategory(route.category);
  }

  links.forEach((link) => {
    if (link.dataset.route === key) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  document.title = route.doc;
  mobileSection.textContent = route.title.toUpperCase();

  if (changed) {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });

    if (!isFirstRender) {
      const heading = $("h1[tabindex], h2[tabindex]", views.get(route.view));
      (heading ?? main).focus({ preventScroll: true });
    }
  }

  isFirstRender = false;

  if (route.view === "showroom") {
    enterShowroom();
  }
}

function handleHashChange() {
  const key = routeFromHash();

  if (!key) {
    // Hash kosong / tidak dikenal → Overview tanpa menambah riwayat browser.
    window.history.replaceState(null, "", `#/${DEFAULT_ROUTE}`);
    showRoute(DEFAULT_ROUTE);
    return;
  }

  // Normalisasi hash lama (#lineup → #/riders).
  if (window.location.hash !== `#/${key}`) {
    window.history.replaceState(null, "", `#/${key}`);
  }

  showRoute(key);
}

window.addEventListener("hashchange", handleHashChange);

/* =========================================================
   3D SHOWROOM — dimuat lazy, dijeda saat menu lain dibuka
   ========================================================= */

let showroom = null;
let showroomPromise = null;

function showShowroomError(message) {
  const root = views.get("showroom");
  const error = $('[data-sr="error"]', root);
  const loading = $('[data-sr="loading"]', root);
  if (loading) loading.hidden = true;
  if (error) {
    error.textContent = message;
    error.hidden = false;
  }
}

async function enterShowroom() {
  const root = views.get("showroom");

  try {
    if (!showroom) {
      showroomPromise ??= import("./showroom/showroom.js").then((module) =>
        module.createShowroom(root)
      );
      showroom = await showroomPromise;
    }

    // Pengguna bisa saja sudah pindah menu selama modul/model dimuat.
    if (currentRoute === "showroom") {
      showroom.start();
    }
  } catch (error) {
    showroomPromise = null;
    console.error("3D Showroom gagal dimulai:", error);
    showShowroomError(
      "3D Showroom tidak dapat dimuat. Pastikan browser mendukung WebGL, lalu muat ulang halaman."
    );
  }
}

window.addEventListener("pagehide", () => {
  showroom?.dispose();
  showroom = null;
  showroomPromise = null;
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => showroom?.dispose());
}

/* =========================================================
   SIDEBAR — collapse / expand (desktop)
   ========================================================= */

const STORAGE_KEY = "ducati.sidebar";

function isCollapsed() {
  return body.dataset.sidebar === "collapsed";
}

function setCollapsed(collapsed, persist = true) {
  body.dataset.sidebar = collapsed ? "collapsed" : "expanded";
  collapseButton.setAttribute("aria-pressed", String(collapsed));
  collapseButton.setAttribute(
    "aria-label",
    collapsed ? "Perluas sidebar" : "Ciutkan sidebar"
  );
  hideTooltip(true);

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, collapsed ? "collapsed" : "expanded");
    } catch {
      /* penyimpanan tidak tersedia — abaikan */
    }
  }
}

(function initSidebarState() {
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    /* abaikan */
  }

  const collapsed =
    saved !== null ? saved === "collapsed" : window.innerWidth < 1100;
  setCollapsed(collapsed, false);
})();

collapseButton.addEventListener("click", () => setCollapsed(!isCollapsed()));

/* =========================================================
   TOOLTIP — hanya saat sidebar collapse (desktop)
   ========================================================= */

function showTooltip(link) {
  if (!isCollapsed() || mqMobile.matches) return;

  clearTimeout(tooltipTimer);
  const rect = link.getBoundingClientRect();

  tooltip.textContent = link.dataset.tooltip ?? "";
  tooltip.style.left = `${Math.round(rect.right + 12)}px`;
  tooltip.style.top = `${Math.round(rect.top + rect.height / 2)}px`;
  tooltip.hidden = false;

  requestAnimationFrame(() => tooltip.classList.add("is-visible"));
}

function hideTooltip(immediate = false) {
  clearTimeout(tooltipTimer);
  tooltip.classList.remove("is-visible");

  if (immediate) {
    tooltip.hidden = true;
    return;
  }

  tooltipTimer = window.setTimeout(() => {
    tooltip.hidden = true;
  }, 160);
}

links.forEach((link) => {
  link.addEventListener("pointerenter", () => showTooltip(link));
  link.addEventListener("pointerleave", () => hideTooltip());
  link.addEventListener("focus", () => showTooltip(link));
  link.addEventListener("blur", () => hideTooltip());
});

window.addEventListener("scroll", () => hideTooltip(true), { passive: true });
window.addEventListener("resize", () => hideTooltip(true));

/* =========================================================
   MOBILE DRAWER
   ========================================================= */

let drawerOpen = false;
let drawerReturnFocus = null;
let scrimTimer = 0;

function openDrawer() {
  if (drawerOpen) return;
  drawerOpen = true;
  drawerReturnFocus = document.activeElement;

  clearTimeout(scrimTimer);
  sidebar.inert = false;
  sidebar.classList.add("is-open");
  scrim.hidden = false;
  requestAnimationFrame(() => scrim.classList.add("is-visible"));

  drawerToggle.setAttribute("aria-expanded", "true");
  drawerToggle.setAttribute("aria-label", "Tutup menu navigasi");
  app.inert = true;
  mobileBar.inert = true;
  body.classList.add("drawer-open");

  const target = $('.nav-link[aria-current="page"]', sidebar) ?? links[0];
  window.setTimeout(() => target?.focus(), 60);
}

function closeDrawer({ restoreFocus = true } = {}) {
  if (!drawerOpen) return;
  drawerOpen = false;

  sidebar.classList.remove("is-open");
  scrim.classList.remove("is-visible");
  drawerToggle.setAttribute("aria-expanded", "false");
  drawerToggle.setAttribute("aria-label", "Buka menu navigasi");
  app.inert = false;
  mobileBar.inert = false;
  body.classList.remove("drawer-open");

  scrimTimer = window.setTimeout(() => {
    if (drawerOpen) return;
    scrim.hidden = true;
    if (mqMobile.matches) sidebar.inert = true;
  }, 320);

  if (restoreFocus && drawerReturnFocus?.focus) {
    drawerReturnFocus.focus();
  }
}

function syncLayoutMode() {
  if (mqMobile.matches) {
    sidebar.inert = !drawerOpen;
  } else {
    // Pindah ke desktop: pastikan drawer tertutup dan sidebar interaktif.
    if (drawerOpen) closeDrawer({ restoreFocus: false });
    sidebar.inert = false;
    sidebar.classList.remove("is-open");
    scrim.hidden = true;
    app.inert = false;
    mobileBar.inert = false;
  }
}

drawerToggle.addEventListener("click", () =>
  drawerOpen ? closeDrawer() : openDrawer()
);
closeButton.addEventListener("click", () => closeDrawer());
scrim.addEventListener("click", () => closeDrawer());

sidebar.addEventListener("click", (event) => {
  if (event.target.closest(".nav-link, .sidebar-brand") && mqMobile.matches) {
    closeDrawer({ restoreFocus: false });
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && drawerOpen) closeDrawer();
});

mqMobile.addEventListener("change", syncLayoutMode);
syncLayoutMode();

/* =========================================================
   ACHIEVEMENTS — lompat antar bagian
   ========================================================= */

document.querySelectorAll("[data-scroll-to]").forEach((button) => {
  button.addEventListener("click", () => {
    document.getElementById(button.dataset.scrollTo)?.scrollIntoView({
      behavior: mqReduced.matches ? "auto" : "smooth",
      block: "start"
    });
  });
});

/* =========================================================
   INIT
   ========================================================= */

renderSpecs($("#srSpecGrid"), $("#srSource"));
handleHashChange();
