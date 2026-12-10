export const NOT_DISCLOSED = "Not officially disclosed";

export const SPEC_SOURCE = {
  label: "ducati.com — Desmosedici GP26",
  url: "https://www.ducati.com/jp/ja/racing/motogp/ducati-lenovo-team-bike-desmosedici-gp",
  checked: "14 November 2026"
};

export const SPECS = [
  {
    label: "Engine Configuration",
    value: "90° V4",
    detail: "4-stroke, liquid-cooled"
  },
  {
    label: "Engine Displacement",
    value: "1,000 cc"
  },
  {
    label: "Valve System",
    value: "Desmodromic",
    detail: "DOHC, 4 valves per cylinder",
    wide: true
  },
  {
    label: "Maximum Power",
    value: "Over 250 PS"
  },
  {
    label: "Top Speed",
    value: "Over 350 km/h"
  },
  {
    label: "Suspension",
    value: "Öhlins",
    detail:
      "USD front fork with carbon-fibre outer tubes; rear shock. " +
      "Preload and damping adjustable.",
    wide: true
  },
  {
    label: "Brake System",
    value: "Brembo",
    detail:
      "Front: twin carbon discs, 4-piston calipers. " +
      "Rear: single stainless-steel disc, 2-piston caliper.",
    wide: true
  },
  {
    label: "Team",
    value: "Ducati Lenovo Team"
  },
  {
    label: "Season",
    value: "MotoGP 2026"
  }
];

/** Render kartu spesifikasi ke elemen <dl>. Memakai textContent (aman dari injeksi). */
export function renderSpecs(grid, sourceEl) {
  if (!grid) return;

  grid.textContent = "";

  SPECS.forEach((spec, index) => {
    const card = document.createElement("div");
    card.className = "sr-spec";
    if (spec.wide) card.classList.add("sr-spec-wide");
    card.style.setProperty("--i", index);

    const term = document.createElement("dt");
    term.textContent = spec.label;

    const desc = document.createElement("dd");
    const disclosed = spec.value !== null && spec.value !== undefined;

    const value = document.createElement("strong");
    value.textContent = disclosed ? spec.value : NOT_DISCLOSED;
    if (!disclosed) value.classList.add("is-muted");
    desc.append(value);

    if (disclosed && spec.detail) {
      const detail = document.createElement("span");
      detail.textContent = spec.detail;
      desc.append(detail);
    }

    card.append(term, desc);
    grid.append(card);
  });

  if (sourceEl) {
    sourceEl.textContent = "Sumber: ";
    const link = document.createElement("a");
    link.href = SPEC_SOURCE.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `${SPEC_SOURCE.label} ↗`;
    sourceEl.append(link, ` · diverifikasi ${SPEC_SOURCE.checked}`);
  }
}
