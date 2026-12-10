/**
 * ROSTER — daftar Riders & Liveries, filter, modal profil, lightbox.
 *
 * Satu daftar melayani dua rute (#/riders dan #/liveries) lewat `setCategory`.
 * Semua data berasal dari data.js.
 */

import {
  ridersData,
  liveryData,
  TEAMS,
  countryCode,
  splitName,
  achievementOf,
  normalize,
  galleryOf,
  photoKind
} from "./data.js";

/* ---------- Util ---------- */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

const ARROW = '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-arrow"/></svg>';

const teamStyle = (key) =>
  `--team:${TEAMS[key].color};--team-ink:${TEAMS[key].ink}`;

/* ---------- State & elemen ---------- */

const state = { mode: "riders", season: "2026", team: "all", query: "" };

const root = $("#roster");
const container = $("#ridersContainer");
const searchInput = $("#riderSearch");
const emptyState = $("#emptyState");

const MODES = {
  riders: {
    eyebrow: "Meet the riders",
    title: 'Rider <span class="accent">Lineup</span>',
    countLabel: "Ducati riders",
    total: ridersData.length,
    kind: "Official rider profile",
    unit: "pembalap",
    empty: "Pembalap tidak ditemukan. Coba kata kunci atau filter lain."
  },
  liveries: {
    eyebrow: "Machine & colours",
    title: 'Livery <span class="accent">Lineup</span>',
    countLabel: "Team liveries",
    total: liveryData.length,
    kind: "Official team livery",
    unit: "tim",
    empty: "Livery tidak ditemukan. Coba kata kunci atau filter lain."
  }
};

/* =========================================================
   KARTU
   ========================================================= */

function riderCard(rider, season, index) {
  const { first, last } = splitName(rider.name);
  const bike = rider.seasons[season]?.bike ?? "-";

  return `
    <article class="rcard" data-team="${rider.category}" style="${teamStyle(rider.category)};--i:${index}">
      <div class="rcard-media" data-track>
        <img src="${rider.images[season]}" alt="Foto ${escapeHtml(rider.name)}" loading="lazy" decoding="async">
        <span class="rcard-no">${rider.number}</span>
        <span class="rcard-country mono">${countryCode(rider.country)}</span>
      </div>
      <div class="rcard-body">
        <p class="team-line"><i></i>${escapeHtml(rider.team)}</p>
        <h2 class="rcard-name display"><small>${escapeHtml(first)}</small>${escapeHtml(last)}</h2>
        <dl class="data-rows">
          <div><dt class="mono">Motor</dt><dd>${escapeHtml(bike)}</dd></div>
          <div><dt class="mono">Prestasi</dt><dd>${escapeHtml(achievementOf(rider, season))}</dd></div>
        </dl>
        <span class="rcard-cta mono">Lihat profil ${ARROW}</span>
      </div>
      <button class="rcard-hit" type="button" data-rider="${escapeHtml(rider.name)}"
              aria-label="Buka profil ${escapeHtml(rider.name)}"></button>
    </article>`;
}

function liveryCard(livery, season, index) {
  const hasShowroom = livery.category === "factory" && season === "2026";
  const media = `
      <img src="${livery.images[season]}" alt="Livery motor ${escapeHtml(livery.team)} musim ${season}" loading="lazy" decoding="async">
      <span class="lcard-season display" aria-hidden="true">${season}</span>`;

  return `
    <article class="lcard" data-team="${livery.category}" style="${teamStyle(livery.category)};--i:${index}">
      ${
        hasShowroom
          ? `<a class="lcard-media" data-track href="#/showroom" aria-label="Buka ${escapeHtml(livery.team)} di 3D Showroom">${media}<span class="lcard-flag mono">3D showroom ${ARROW}</span></a>`
          : `<div class="lcard-media" data-track>${media}</div>`
      }
      <div class="lcard-body">
        <p class="team-line"><i></i>${escapeHtml(livery.team)}</p>
        <h2 class="lcard-title display">${escapeHtml(livery.team)}</h2>
        <p class="lcard-season-label mono">Livery musim ${season}</p>

        <dl class="data-rows">
          <div><dt class="mono">Motor</dt><dd>${escapeHtml(livery.bike[season])}</dd></div>
        </dl>

        <div class="engine">
          <div class="engine-head">
            <span class="mono">Desmosedici engine sound</span>
            <span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
          </div>
          <p>Dengarkan karakter suara mesin Ducati Desmosedici.</p>
          <audio controls preload="none"><source src="assets/desmosedici-sound.mp3" type="audio/mpeg"></audio>
        </div>

        <dl class="data-rows">
          <div><dt class="mono">Warna dominan</dt><dd>${escapeHtml(livery.colors)}</dd></div>
          <div><dt class="mono">Pembalap</dt><dd>${escapeHtml(livery.riders)}</dd></div>
        </dl>

        ${hasShowroom ? `<a class="btn btn--primary" href="#/showroom">Buka di 3D showroom ${ARROW}</a>` : ""}
      </div>
    </article>`;
}

/* =========================================================
   RENDER
   ========================================================= */

function matchesTeam(item) {
  return state.team === "all" || item.category === state.team;
}

function render() {
  if (!container) return;

  const { mode, season } = state;
  const config = MODES[mode];
  const query = normalize(state.query.trim());

  let items;
  let html;

  if (mode === "riders") {
    items = ridersData.filter(
      (rider) =>
        matchesTeam(rider) &&
        normalize(
          [rider.name, rider.team, rider.country, rider.number, achievementOf(rider, season)].join(" ")
        ).includes(query)
    );
    html = items.map((rider, index) => riderCard(rider, season, index)).join("");
  } else {
    items = liveryData.filter(
      (livery) =>
        matchesTeam(livery) &&
        normalize(
          [livery.team, livery.bike[season], livery.colors, livery.riders].join(" ")
        ).includes(query)
    );
    html = items.map((livery, index) => liveryCard(livery, season, index)).join("");
  }

  container.innerHTML = html;

  $("#resultsCount").textContent = `${items.length} ${config.unit}`;
  emptyState.textContent = config.empty;
  emptyState.hidden = items.length !== 0;
  $("#rosterGhost").textContent = season;
}

function applyMode() {
  const config = MODES[state.mode];
  root.dataset.mode = state.mode;
  $("#rosterEyebrow").textContent = config.eyebrow;
  $("#rosterTitle").innerHTML = config.title;
  $("#rosterCount").textContent = String(config.total).padStart(2, "0");
  $("#rosterCountLabel").textContent = config.countLabel;
  $("#resultsKind").textContent = config.kind;
}

/* ---------- API untuk router & halaman lain ---------- */

/** Dipanggil router: "rider" atau "livery". */
export function setCategory(category) {
  const mode = category === "livery" ? "liveries" : "riders";
  if (state.mode === mode && container.childElementCount) return;

  state.mode = mode;
  state.query = "";
  if (searchInput) searchInput.value = "";
  applyMode();
  render();
}

export function setTeam(team) {
  state.team = team;
  $$("#teamFilters [data-team]").forEach((chip) => {
    const active = chip.dataset.team === team;
    chip.classList.toggle("is-active", active);
    chip.setAttribute("aria-pressed", String(active));
  });
  render();
}

export const getSeason = () => state.season;

/* ---------- Kontrol ---------- */

$$('input[name="season"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    state.season = radio.value;
    render();
  });
});

searchInput?.addEventListener("input", () => {
  state.query = searchInput.value;
  render();
});

$$("#teamFilters [data-team]").forEach((chip) => {
  chip.addEventListener("click", () => setTeam(chip.dataset.team));
});

/* ---------- Efek mouse pada foto (pergeseran halus mengikuti kursor) ---------- */

container?.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse") return;
  const media = event.target.closest("[data-track]");
  if (!media) return;

  const rect = media.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  media.style.setProperty("--mx", `${((event.clientX - rect.left) / rect.width - 0.5) * 28}px`);
  media.style.setProperty("--my", `${((event.clientY - rect.top) / rect.height - 0.5) * 28}px`);
});

container?.addEventListener("pointerout", (event) => {
  const media = event.target.closest("[data-track]");
  if (!media || media.contains(event.relatedTarget)) return;
  media.style.setProperty("--mx", "0px");
  media.style.setProperty("--my", "0px");
});

/* ---------- Audio: hanya satu suara aktif, equalizer mengikuti status ---------- */

container?.addEventListener(
  "play",
  (event) => {
    if (!(event.target instanceof HTMLAudioElement)) return;
    $$("audio", container).forEach((audio) => {
      if (audio !== event.target) audio.pause();
    });
    event.target.closest(".engine")?.classList.add("is-playing");
  },
  true
);

["pause", "ended"].forEach((type) =>
  container?.addEventListener(
    type,
    (event) => {
      if (event.target instanceof HTMLAudioElement) {
        event.target.closest(".engine")?.classList.remove("is-playing");
      }
    },
    true
  )
);

container?.addEventListener("click", (event) => {
  const hit = event.target.closest("[data-rider]");
  if (hit) openRiderByName(hit.dataset.rider);
});

/* =========================================================
   MODAL PROFIL
   ========================================================= */

const profile = $("#profile");
const panel = $("#profilePanel");
const tabs = $$(".tab", profile);

const profileState = { rider: null, season: "2026", tab: "overview" };

export function openRiderByName(name, season = state.season) {
  const rider = ridersData.find((item) => item.name === name);
  if (!rider) return;

  profileState.rider = rider;
  profileState.season = season;
  profileState.tab = "overview";

  const { first, last } = splitName(rider.name);
  const nameplate = $("#profileName");
  nameplate.innerHTML = `<small>${escapeHtml(first)}</small>${escapeHtml(last)}`;
  profile.style.cssText = teamStyle(rider.category);

  $$('input[name="profileSeason"]').forEach((radio) => {
    radio.checked = radio.value === season;
  });

  renderProfile();
  document.body.classList.add("is-locked");
  if (!profile.open) profile.showModal();
}

function renderProfile() {
  const { rider, season, tab } = profileState;
  if (!rider) return;

  const bike = rider.seasons[season]?.bike ?? "-";
  const highlight = achievementOf(rider, season);

  $("#profileImage").src = rider.images[season] ?? rider.images["2026"];
  $("#profileImage").alt = `Potret ${rider.name}`;
  $("#profileTeam").textContent = `${rider.team} / ${season} season`;

  tabs.forEach((button) => {
    const active = button.dataset.tab === tab;
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });
  panel.setAttribute("aria-labelledby", `tab-${tab}`);

  if (tab === "career") {
    panel.innerHTML = `
      <div class="p-head"><p class="eyebrow">01 / Career</p><h3 class="display">Perjalanan <span class="accent">karier</span></h3></div>
      <p class="p-bio">${escapeHtml(highlight)}</p>
      <ol class="career">
        <li><small class="mono">Team</small><strong>${escapeHtml(rider.team)}</strong><p>Bagian dari line-up Ducati pada musim ${season}.</p></li>
        <li><small class="mono">Race machine</small><strong>${escapeHtml(bike)}</strong><p>Motor yang tercatat pada data musim pilihan.</p></li>
        <li><small class="mono">Highlight</small><strong>${escapeHtml(highlight)}</strong><p>Catatan prestasi dari data profil website.</p></li>
      </ol>`;
    return;
  }

  if (tab === "gallery") {
    const custom = galleryOf(rider, season);
    const photos = custom.length ? custom : [rider.images[season]];
    const figures = photos
      .map((src, index) => {
        const kind = custom.length ? photoKind(src) : "Foto profil";
        const caption = `${rider.name} · musim ${season} · ${kind}`;
        return `
        <figure class="shot">
          <button type="button" class="shot-open" data-src="${escapeHtml(src)}" data-caption="${escapeHtml(caption)}" aria-label="Perbesar foto ${index + 1}: ${escapeHtml(kind)}">
            <img src="${escapeHtml(src)}" alt="${escapeHtml(caption)}" loading="lazy">
            <span class="shot-tag mono">${escapeHtml(kind)}</span>
          </button>
          <figcaption class="mono">${index + 1}/${photos.length}</figcaption>
        </figure>`;
      })
      .join("");

    panel.innerHTML = `
      <div class="p-head"><p class="eyebrow">02 / Photo</p><h3 class="display">Rider <span class="accent">gallery</span></h3></div>
      <div class="gallery">${figures}</div>
      <p class="p-note">${
        custom.length
          ? `Foto galeri musim ${season}. Klik foto untuk memperbesar.`
          : `Belum ada foto galeri untuk musim ${season} — menampilkan foto profil.`
      }</p>`;
    return;
  }

  panel.innerHTML = `
    <div class="p-head"><p class="eyebrow">03 / Rider data</p><h3 class="display">Rider <span class="accent">overview</span></h3></div>
    <p class="p-bio">${escapeHtml(highlight)}</p>
    <dl class="p-grid">
      <div><dt class="mono">Kebangsaan</dt><dd>${escapeHtml(rider.country)}</dd></div>
      <div><dt class="mono">Tanggal lahir</dt><dd>${escapeHtml(rider.birth ?? "—")}</dd></div>
      <div><dt class="mono">Nomor balap</dt><dd>#${rider.number}</dd></div>
      <div><dt class="mono">Motor ${season}</dt><dd>${escapeHtml(bike)}</dd></div>
    </dl>
    <div class="p-highlight"><span class="mono">Season highlight</span><strong>${escapeHtml(highlight)}</strong></div>`;
}

/* Tab: klik + navigasi panah kiri/kanan */
const selectTab = (name, focus = false) => {
  profileState.tab = name;
  renderProfile();
  if (focus) $(`#tab-${name}`).focus();
};

tabs.forEach((button, index) => {
  button.addEventListener("click", () => selectTab(button.dataset.tab));
  button.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    selectTab(tabs[(index + step + tabs.length) % tabs.length].dataset.tab, true);
  });
});

$$('input[name="profileSeason"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    profileState.season = radio.value;
    renderProfile();
  });
});

panel.addEventListener("click", (event) => {
  const open = event.target.closest(".shot-open");
  if (open) openLightbox(open.dataset.src, open.dataset.caption);
});

$("#profileClose").addEventListener("click", () => profile.close());

// Klik di luar panel (backdrop) menutup dialog.
profile.addEventListener("click", (event) => {
  if (event.target === profile) profile.close();
});

profile.addEventListener("close", () => {
  document.body.classList.remove("is-locked");
});

/* =========================================================
   LIGHTBOX
   ========================================================= */

const lightbox = $("#lightbox");

export function openLightbox(src, caption = "") {
  $("#lightboxImage").src = src;
  $("#lightboxImage").alt = caption;
  $("#lightboxCaption").textContent = caption;
  if (!lightbox.open) lightbox.showModal();
}

lightbox.addEventListener("click", () => lightbox.close());
$("#lightboxClose").addEventListener("click", () => lightbox.close());

/* ---------- Render awal ---------- */

applyMode();
render();
