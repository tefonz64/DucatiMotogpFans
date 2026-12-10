/**
 * HOME — bagian Overview yang digerakkan data (starting grid, panel tim,
 * ticker, hitung angka) + Podium Wall di Achievements + efek reveal.
 */

import { ridersData, liveryData, TEAMS, splitName, podiumPhotos } from "./data.js";
import { openRiderByName, openLightbox, setTeam } from "./roster.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ARROW = '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-arrow"/></svg>';
const SEASON = "2026";

const teamStyle = (key) => `--team:${TEAMS[key].color};--team-ink:${TEAMS[key].ink}`;

/* ---------- Starting grid (hero) ---------- */

function renderGridBoard() {
  const board = $("#gridBoard");
  if (!board) return;

  board.innerHTML = ridersData
    .map((rider, index) => {
      const { first, last } = splitName(rider.name);
      return `
      <li class="slot" style="${teamStyle(rider.category)};--i:${index}">
        <button type="button" data-rider="${rider.name}" aria-label="Buka profil ${rider.name}">
          <span class="slot-photo"><img src="${rider.images[SEASON]}" alt="" loading="eager" decoding="async"></span>
          <span class="slot-no display">${rider.number}</span>
          <span class="slot-name"><small>${first}</small>${last}</span>
          <span class="slot-team mono">${TEAMS[rider.category].short}</span>
        </button>
      </li>`;
    })
    .join("");

  board.addEventListener("click", (event) => {
    const button = event.target.closest("[data-rider]");
    if (button) openRiderByName(button.dataset.rider, SEASON);
  });
}

/* ---------- Ticker ---------- */

function renderTicker() {
  const track = $("#tickerTrack");
  if (!track) return;

  const facts = [
    "100 kemenangan MotoGP",
    "Satu abad Ducati · 1926–2026",
    "Desmosedici GP26",
    `${ridersData.length} pembalap · ${liveryData.length} tim`,
    "Ducati Lenovo Team",
    "Pertamina Enduro VR46 Racing Team",
    "Gresini Racing MotoGP"
  ];

  const group = (hidden) =>
    `<div class="ticker-group"${hidden ? ' aria-hidden="true"' : ""}>${facts
      .map((fact) => `<span class="ticker-item">${fact}</span>`)
      .join("")}</div>`;

  track.innerHTML = group(false) + group(true);
}

/* ---------- Panel tim ---------- */

function renderTeamPanels() {
  const wrap = $("#teamPanels");
  if (!wrap) return;

  wrap.innerHTML = Object.values(TEAMS)
    .map((team, index) => {
      const livery = liveryData.find((item) => item.category === team.key);
      const riders = ridersData.filter((rider) => rider.category === team.key);

      return `
      <article class="tpanel reveal" style="${teamStyle(team.key)};--d:${index}">
        <a class="tpanel-media" href="#/liveries" data-team-link="${team.key}" tabindex="-1" aria-hidden="true">
          <img src="${livery.images[SEASON]}" alt="" loading="lazy" decoding="async">
        </a>
        <div class="tpanel-body">
          <p class="team-line"><i></i>${team.short}</p>
          <h3 class="display">${team.name}</h3>
          <ul class="tpanel-riders">
            ${riders
              .map(
                (rider) => `
              <li>
                <img src="${rider.images[SEASON]}" alt="" loading="lazy" decoding="async">
                <span class="mono">#${rider.number}</span>
                <b>${rider.name}</b>
              </li>`
              )
              .join("")}
          </ul>
          <dl class="data-rows">
            <div><dt class="mono">Motor ${SEASON}</dt><dd>${livery.bike[SEASON]}</dd></div>
            <div><dt class="mono">Warna dominan</dt><dd>${livery.colors}</dd></div>
          </dl>
          <div class="tpanel-links">
            <a href="#/riders" data-team-link="${team.key}">Pembalap ${ARROW}</a>
            <a href="#/liveries" data-team-link="${team.key}">Livery ${ARROW}</a>
          </div>
        </div>
      </article>`;
    })
    .join("");

  // Pilih tim → daftar rider/livery langsung terfilter pada tim itu.
  wrap.addEventListener("click", (event) => {
    const link = event.target.closest("[data-team-link]");
    if (link) setTeam(link.dataset.teamLink);
  });
}

/* ---------- Podium wall ---------- */

function renderPodiumWall() {
  const wall = $("#podiumWall");
  if (!wall) return;

  wall.innerHTML = podiumPhotos()
    .map(({ src, rider, season, team }, index) => {
      const caption = `${rider} · musim ${season} · Podium`;
      return `
      <figure class="podium-item reveal" style="${teamStyle(team)};--d:${index % 3}">
        <button type="button" data-src="${src}" data-caption="${caption}" aria-label="Perbesar foto podium ${rider} ${season}">
          <img src="${src}" alt="${caption}" loading="lazy" decoding="async">
          <figcaption><b>${rider}</b><span class="mono">${season}</span></figcaption>
        </button>
      </figure>`;
    })
    .join("");

  wall.addEventListener("click", (event) => {
    const button = event.target.closest("[data-src]");
    if (button) openLightbox(button.dataset.src, button.dataset.caption);
  });
}

/* ---------- Efek: reveal & hitung angka ---------- */

function countUp(element) {
  const target = Number(element.dataset.count);
  const pad = Number(element.dataset.pad || 0);
  const format = (value) => String(Math.round(value)).padStart(pad, "0");

  if (reducedMotion) {
    element.textContent = format(target);
    return;
  }

  const duration = 1300;
  const start = performance.now();

  const step = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = format(target * eased);
    if (progress < 1) requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}

function initObservers() {
  if (!("IntersectionObserver" in window)) {
    $$(".reveal").forEach((element) => element.classList.add("is-in"));
    return;
  }

  const reveal = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        reveal.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  $$(".reveal").forEach((element) => reveal.observe(element));

  const stats = $(".stats-band");
  if (stats) {
    const counter = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        $$("[data-count]", stats).forEach(countUp);
        counter.disconnect();
      },
      { threshold: 0.4 }
    );
    counter.observe(stats);
  }
}

renderGridBoard();
renderTicker();
renderTeamPanels();
renderPodiumWall();
initObservers();
