/**
 * DATA — pembalap & livery Ducati MotoGP 2025–2026.
 * Isi data berasal dari website asli; yang ditambahkan hanya meta tim & helper.
 *
 * Foto kartu memakai versi web (assets/Riders/web, assets/Liveries/web).
 * Foto galeri (tab PHOTO): gallery[musim] = [path, ...]
 *   sufiks "W" pada nama file = momen podium, "R" = aksi balap.
 */

export const ridersData = [
  {
    name: "Marc Márquez",
    number: 93,
    country: "Spanyol",
    birth: "17 Februari 1993",
    category: "factory",
    team: "Ducati Lenovo Team",
    seasons: {
      2025: { bike: "Desmosedici GP25" },
      2026: { bike: "Desmosedici GP26" }
    },
    
achievements: {
  2025: "Juara Dunia MotoGP 8 kali",
  2026: "Juara Dunia MotoGP 9 kali"
},

    images: {
      2025: "assets/Riders/web/Marc-Marquez.jpg",
      2026: "assets/Riders/web/Marc-Marquez.jpg"
    },

    gallery: {
      2025: ["assets/Riders/gallery/marc-1.jpg", 
        "assets/Riders/gallery/MM_2025R.jpg"],
      2026: ["assets/Riders/gallery/MM_2026W.jpg", 
            "assets/Riders/gallery/marc-2.jpeg"]
    }
  },
  {
    name: "Francesco Bagnaia",
    number: 63,
    country: "Italia",
    birth: "14 Januari 1997",
    category: "factory",
    team: "Ducati Lenovo Team",
    seasons: {
      2025: { bike: "Desmosedici GP25" },
      2026: { bike: "Desmosedici GP26" }
    },
    achievement: "Juara Dunia MotoGP 2022 dan 2023",
    images: {
      2025: "assets/Riders/web/Francesco-Bagnaia.jpg",
      2026: "assets/Riders/web/Francesco-Bagnaia.jpg"
    },

    gallery: {
      2025: ["assets/Riders/gallery/Pecco_2025W.jpg", 
              "assets/Riders/gallery/Pecco_2025R.jpg"],
      2026: ["assets/Riders/gallery/Pecco_2026W.jpg", 
            "assets/Riders/gallery/Pecco_2026R.jpg"]
    }
  },
  {
    name: "Fabio Di Giannantonio",
    number: 49,
    country: "Italia",
    birth: "10 Oktober 1998",
    category: "vr46",
    team: "Pertamina Enduro VR46 Racing Team",
    seasons: {
      2025: { bike: "Ducati Desmosedici GP25" },
      2026: { bike: "Ducati Desmosedici" }
    },
    achievement: "Pembalap MotoGP",
    images: {
      2025: "assets/Riders/web/Fabio-Diggia.jpg",
      2026: "assets/Riders/web/Fabio-Diggia.jpg"
    },

    gallery: {
      2025: ["assets/Riders/gallery/FG_2025W.jpg", 
          "assets/Riders/gallery/FG_2025R.jpg"],
      2026: ["assets/Riders/gallery/FG_2026W.jpg", 
          "assets/Riders/gallery/FG_2026R.jpg"]
    }
  },
  {
    name: "Franco Morbidelli",
    number: 21,
    country: "Italia",
    birth: "4 Desember 1994",
    category: "vr46",
    team: "Pertamina Enduro VR46 Racing Team",
    seasons: {
      2025: { bike: "Ducati Desmosedici GP24" },
      2026: { bike: "Ducati Desmosedici" }
    },
    achievement: "Runner-up Kejuaraan Dunia MotoGP 2020",
    images: {
      2025: "assets/Riders/web/Franco-Morbidelli.jpg",
      2026: "assets/Riders/web/Franco-Morbidelli.jpg"
    },

    gallery: {
      2025: ["assets/Riders/gallery/FM_2025W.jpg", 
          "assets/Riders/gallery/FM_2025R.jpg"],
      2026: ["assets/Riders/gallery/FM_2026W.jpg", 
          "assets/Riders/gallery/FM_2026R.jpg"]
    }
  },
  {
    name: "Álex Márquez",
    number: 73,
    country: "Spanyol",
    birth: "23 April 1996",
    category: "gresini",
    team: "Gresini Racing MotoGP",
    seasons: {
      2025: { bike: "Ducati Desmosedici GP24" },
      2026: { bike: "Ducati Desmosedici" }
    },
    achievement: "Juara Dunia Moto2 dan Moto3",
    images: {
      2025: "assets/Riders/web/Alex-Marquez.jpg",
      2026: "assets/Riders/web/Alex-Marquez.jpg"
    },

    gallery: {
      2025: ["assets/Riders/gallery/AM_2025W.jpg", 
          "assets/Riders/gallery/AM_2025R.jpeg"],
      2026: ["assets/Riders/gallery/AM_2026W.jpg", 
          "assets/Riders/gallery/AM_2026R.jpg"]
    }
  },
  {
    name: "Fermín Aldeguer",
    number: 54,
    country: "Spanyol",
    birth: "5 April 2005",
    category: "gresini",
    team: "Gresini Racing MotoGP",
    seasons: {
      2025: { bike: "Ducati Desmosedici GP24" },
      2026: { bike: "Ducati Desmosedici" }
    },
    achievement: "Rookie MotoGP musim 2025",
    images: {
      2025: "assets/Riders/web/Fermin-Aldeguer.jpg",
      2026: "assets/Riders/web/Fermin-Aldeguer.jpg"
    },

    gallery: {
      2025: ["assets/Riders/gallery/FA_2025W.jpg", 
          "assets/Riders/gallery/FA_2025R.jpg"],
      2026: ["assets/Riders/gallery/FA_2026W.jpeg", 
          "assets/Riders/gallery/FA_2026R.jpg"]
    }
  }
];

export const liveryData = [
  {
    category: "factory",
    team: "Ducati Lenovo Team",
    bike: {
      2025: "Desmosedici GP25",
      2026: "Desmosedici GP26"
    },
    images: {
      2025: "assets/Liveries/web/factory-2025.jpg",
      2026: "assets/Liveries/web/factory-2026.jpg"
    },
    colors: "Merah",
    riders: "Marc Márquez, Francesco Bagnaia"
  },
  {
    category: "vr46",
    team: "Pertamina Enduro VR46 Racing Team",
    bike: {
      2025: "Ducati Desmosedici 25",
      2026: "Ducati Desmosedici 26"
    },
    images: {
      2025: "assets/Liveries/web/vr46-2025.jpg",
      2026: "assets/Liveries/web/vr46-2026.jpg"
    },
    colors: "Kuning, hitam, dan putih",
    riders: "Fabio Di Giannantonio, Franco Morbidelli"
  },
  {
    category: "gresini",
    team: "Gresini Racing MotoGP",
    bike: {
      2025: "Ducati Desmosedici 24",
      2026: "Ducati Desmosedici 26"
    },
    images: {
      2025: "assets/Liveries/web/gresini-2025.jpg",
      2026: "assets/Liveries/web/gresini-2026.jpg"
    },
    colors: "Biru",
    riders: "Álex Márquez, Fermín Aldeguer"
  }
];

/* ---------- Meta tim ---------- */

export const TEAMS = {
  factory: {
    key: "factory",
    short: "Factory",
    name: "Ducati Lenovo Team",
    color: "var(--team-factory)",
    ink: "#ffffff"
  },
  vr46: {
    key: "vr46",
    short: "VR46 Racing",
    name: "Pertamina Enduro VR46 Racing Team",
    color: "var(--team-vr46)",
    ink: "#0b0b0d"
  },
  gresini: {
    key: "gresini",
    short: "Gresini Racing",
    name: "Gresini Racing MotoGP",
    color: "var(--team-gresini)",
    ink: "#0b0b0d"
  }
};

export const SEASONS = ["2025", "2026"];

/* ---------- Helper ---------- */

const COUNTRY_CODE = { Spanyol: "ESP", Italia: "ITA" };

export const countryCode = (country) =>
  COUNTRY_CODE[country] ?? country.slice(0, 3).toUpperCase();

/** "Fabio Di Giannantonio" → { first: "Fabio", last: "Di Giannantonio" } */
export function splitName(fullName) {
  const index = fullName.indexOf(" ");
  return index === -1
    ? { first: "", last: fullName }
    : { first: fullName.slice(0, index), last: fullName.slice(index + 1) };
}

/** Prestasi rider untuk musim tertentu (data asli memakai dua bentuk). */
export const achievementOf = (rider, season) =>
  rider.achievements?.[season] || rider.achievement || "Pembalap Ducati MotoGP";

/** Hilangkan aksen & huruf besar agar "alex" cocok dengan "Álex". */
export const normalize = (text) =>
  String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Foto galeri musim terpilih; kosong → pakai foto profil. */
export function galleryOf(rider, season) {
  const list = Array.isArray(rider.gallery)
    ? rider.gallery
    : rider.gallery?.[season];
  return Array.isArray(list) && list.length ? list : [];
}

/** Jenis foto dari sufiks nama file: ..._2025W.jpg → podium, ..._2025R.jpg → aksi. */
export function photoKind(path) {
  const match = /_\d{4}([WR])\.[a-z]+$/i.exec(path);
  if (!match) return "Foto";
  return match[1].toUpperCase() === "W" ? "Podium" : "Aksi balap";
}

/** Semua foto podium (W) lintas rider & musim — untuk Podium Wall. */
export function podiumPhotos() {
  const items = [];
  ridersData.forEach((rider) => {
    Object.entries(rider.gallery ?? {}).forEach(([season, list]) => {
      list.forEach((src) => {
        if (photoKind(src) === "Podium") {
          items.push({ src, rider: rider.name, season, team: rider.category });
        }
      });
    });
  });
  return items;
}
