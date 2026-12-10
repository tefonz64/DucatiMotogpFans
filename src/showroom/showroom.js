/**
 * SHOWROOM.JS — Ducati Desmosedici GP26 Factory 2026 (3D viewer)
 *
 * Dipakai oleh nav.js:
 *   const showroom = createShowroom(rootElement);
 *   showroom.start();     // saat menu 3D Showroom dibuka
 *   showroom.pause();     // saat pindah ke menu lain (animation loop berhenti)
 *   showroom.dispose();   // membersihkan listener, GPU resource, dan canvas
 *
 * Catatan desain:
 *  - Hanya ada SATU animation loop (requestAnimationFrame). `rafId` menjaga
 *    agar loop tidak pernah dobel.
 *  - Auto-rotate memutar motor (pivot Group) pada sumbu Y memakai delta time,
 *    bukan menggerakkan kamera, sehingga kamera hanya digerakkan pengguna.
 *  - Tidak ada alokasi objek Three.js di dalam frame loop.
 */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/* ---------- Konfigurasi ---------- */

const MODEL_URL = "assets/models/ducati-factory-2026.glb";

const BIKE_LENGTH = 4;            // sisi terpanjang model diskalakan ke 4 unit
const PLATFORM_RADIUS = 4.8;
const PLATFORM_HEIGHT = 0.18;
const PLATFORM_TOP = 0;           // permukaan platform = y 0
const GROUND_CLEARANCE = 0.01;    // roda sedikit di atas platform, tidak terbenam

const ROTATION_PERIOD = 40;       // detik untuk satu putaran penuh 360°
const RESUME_DELAY = 3000;        // ms tanpa interaksi sebelum auto-rotate lanjut
const ROTATION_RATE = (Math.PI * 2) / ROTATION_PERIOD; // rad/detik

const MIN_DISTANCE = 2.5;
const MAX_DISTANCE = 16;
const BASE_DISTANCE = 8.4;
const BIKE_HALF_EXTENT = 2.6;     // setengah panjang motor + margin (untuk fit layar portrait)
const ZOOM_STEP = 0.78;           // faktor jarak per klik Zoom In (Zoom Out = 1 / nilai ini)
const CAMERA_DIRECTION = new THREE.Vector3(5, 3.4, 7).normalize();

const TAU = Math.PI * 2;

/* ---------- Helper bebas-state ---------- */

function makeRadialFade() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(
    size / 2, size / 2, size * 0.1,
    size / 2, size / 2, size / 2
  );
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.5, "#8c8c8c");
  gradient.addColorStop(1, "#000000");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

function disposeMaterial(material) {
  (Array.isArray(material) ? material : [material]).forEach((item) => {
    for (const key in item) {
      const value = item[key];
      if (value && value.isTexture) value.dispose();
    }
    item.dispose();
  });
}

const easeInOutCubic = (k) =>
  k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

/* =========================================================
   FACTORY
   ========================================================= */

export function createShowroom(root) {
  const q = (name) => root.querySelector(`[data-sr="${name}"]`);

  const el = {
    viewer: q("viewer"),
    loading: q("loading"),
    error: q("error"),
    hint: q("hint"),
    auto: q("auto"),
    autoState: q("autoState"),
    zoomIn: q("zoomIn"),
    zoomOut: q("zoomOut"),
    reset: q("reset"),
    status: q("status"),
    statusText: q("statusText")
  };

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;

  // Seluruh listener DOM memakai signal ini → dibersihkan sekali saat dispose().
  const abort = new AbortController();
  const { signal } = abort;

  /* ---------- State ---------- */

  const state = {
    // Pengguna dengan "reduced motion" memulai dengan Auto Rotate OFF (bisa dinyalakan).
    autoRotate: !reducedMotion,
    interacting: false,
    resumeAt: 0,
    speed: 0
  };

  const stats = { frames: 0, time: 0 };

  let disposed = false;
  let wanted = false;       // start() sudah dipanggil dan belum pause()
  let rafId = 0;
  let lastTime = 0;
  let modelReady = false;
  let userMoved = false;
  let bikeHeight = 1.8;
  let lastStatusKey = "";
  let lastWidth = 0;
  let lastHeight = 0;

  /* ---------- Renderer ---------- */

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const canvas = renderer.domElement;
  canvas.classList.add("sr-canvas");
  canvas.setAttribute("aria-hidden", "true");
  el.viewer.prepend(canvas);

  /* ---------- Scene & camera ---------- */

  const scene = new THREE.Scene();
  scene.background = null; // latar sinematik dibuat dengan CSS di belakang canvas

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);

  /* ---------- Lighting ---------- */
  // Lima cahaya asli dipertahankan apa adanya; spotlight atas & red under-glow ditambahkan.

  scene.add(new THREE.AmbientLight(0xffffff, 1.5));

  const keyLight = new THREE.DirectionalLight(0xffffff, 3);
  keyLight.position.set(5, 8, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(coarsePointer ? 1024 : 2048, coarsePointer ? 1024 : 2048);
  keyLight.shadow.camera.left = -5.5;
  keyLight.shadow.camera.right = 5.5;
  keyLight.shadow.camera.top = 5.5;
  keyLight.shadow.camera.bottom = -5.5;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 24;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.03;
  scene.add(keyLight);

  const redLight = new THREE.PointLight(0xe10600, 35, 15);
  redLight.position.set(-4, 2, -3);
  scene.add(redLight);

  const fillLight = new THREE.DirectionalLight(0xffffff, 1.5);
  fillLight.position.set(-5, 3, 5);
  scene.add(fillLight);

  const platformLight = new THREE.PointLight(0xe10600, 18, 12);
  platformLight.position.set(0, 1, -4);
  scene.add(platformLight);

  // Spotlight dari atas (hangat) — menyorot motor di tengah platform.
  const spotLight = new THREE.SpotLight(0xfff1e2, 170, 24, Math.PI / 9, 0.95, 2);
  spotLight.position.set(0, 9.5, 0.4);
  spotLight.target.position.set(0, 0, 0);
  scene.add(spotLight, spotLight.target);

  // Cahaya merah rendah di sekitar LED ring.
  const underGlow = new THREE.PointLight(0xe10600, 7, 9, 2);
  underGlow.position.set(0, 0.2, 0);
  scene.add(underGlow);

  /* ---------- Environment map (hanya untuk lantai & platform) ---------- */
  // Model GLB TIDAK memakai environment map → material & tampilannya tetap seperti semula.

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnvironment = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnvironment, 0.04);
  roomEnvironment.dispose();
  pmrem.dispose();

  /* ---------- Platform, LED ring, lantai ---------- */

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(PLATFORM_RADIUS, PLATFORM_RADIUS, PLATFORM_HEIGHT, 96),
    new THREE.MeshStandardMaterial({
      color: 0x2a2a2d,
      metalness: 0.55,
      roughness: 0.46,
      envMap: envTarget.texture,
      envMapIntensity: 0.12
    })
  );
  platform.position.y = PLATFORM_TOP - PLATFORM_HEIGHT / 2;
  platform.receiveShadow = true;
  scene.add(platform);

  const LED_BASE = new THREE.Color(0xe10600);
  const ledMaterial = new THREE.MeshBasicMaterial({ color: 0xe10600, toneMapped: false });
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.035, 12, 120), ledMaterial);
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = PLATFORM_TOP + 0.012;
  scene.add(ledRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.35, 0.018, 10, 120),
    new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 1, roughness: 0.25 })
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = PLATFORM_TOP + 0.01;
  scene.add(innerRing);

  const floorFade = makeRadialFade();
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(16, 96),
    new THREE.MeshStandardMaterial({
      color: 0x0a0a0b,
      metalness: 0.85,
      roughness: 0.5,
      envMap: envTarget.texture,
      envMapIntensity: 0.16,
      transparent: true,
      alphaMap: floorFade,
      depthWrite: false
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = PLATFORM_TOP - PLATFORM_HEIGHT - 0.005;
  floor.receiveShadow = true;
  scene.add(floor);

  /* ---------- Pivot putar + model ---------- */

  const pivot = new THREE.Group();
  scene.add(pivot);

  let motorcycle = null;

  /* ---------- Controls ---------- */

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = MIN_DISTANCE;
  controls.maxDistance = MAX_DISTANCE;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;

  const defaultTarget = new THREE.Vector3(0, 0.9, 0);
  const _offset = new THREE.Vector3();
  const _toPosition = new THREE.Vector3();

  function defaultDistance() {
    // Landscape → jarak dasar. Portrait → jauhkan kamera agar motor tetap utuh di layar.
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const needed = BIKE_HALF_EXTENT /
      (Math.tan(vFov / 2) * Math.min(camera.aspect, 1));
    return THREE.MathUtils.clamp(Math.max(BASE_DISTANCE, needed), MIN_DISTANCE, MAX_DISTANCE);
  }

  function defaultPosition(out) {
    return out.copy(defaultTarget).addScaledVector(CAMERA_DIRECTION, defaultDistance());
  }

  function placeCameraAtDefault() {
    controls.target.copy(defaultTarget);
    defaultPosition(camera.position);
    controls.update();
  }

  placeCameraAtDefault();

  /* ---------- Tween kamera (zoom & reset) — interpolasi bola, tanpa alokasi ---------- */

  const tween = {
    active: false,
    t0: 0,
    duration: 0,
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
    from: new THREE.Spherical(),
    to: new THREE.Spherical(),
    current: new THREE.Spherical()
  };

  function startTween(toPosition, toTarget, duration) {
    tween.fromTarget.copy(controls.target);
    tween.toTarget.copy(toTarget);

    tween.from.setFromVector3(_offset.copy(camera.position).sub(controls.target));
    tween.to.setFromVector3(_offset.copy(toPosition).sub(toTarget));

    // Putar lewat jalur azimuth terpendek agar kamera tidak menembus motor.
    let delta = tween.to.theta - tween.from.theta;
    delta = ((((delta + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
    tween.to.theta = tween.from.theta + delta;

    tween.t0 = performance.now();
    tween.duration = reducedMotion ? 1 : duration;
    tween.active = true;
  }

  function stepTween(now) {
    if (!tween.active) return;

    let k = (now - tween.t0) / tween.duration;
    if (k >= 1) {
      k = 1;
      tween.active = false;
    }
    const e = easeInOutCubic(k);

    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, e);
    tween.current.radius = THREE.MathUtils.lerp(tween.from.radius, tween.to.radius, e);
    tween.current.phi = THREE.MathUtils.lerp(tween.from.phi, tween.to.phi, e);
    tween.current.theta = THREE.MathUtils.lerp(tween.from.theta, tween.to.theta, e);

    _offset.setFromSpherical(tween.current);
    camera.position.copy(controls.target).add(_offset);
  }

  /* ---------- Auto-rotate state machine ---------- */

  function markInteraction(extraMs = 0) {
    state.resumeAt = performance.now() + RESUME_DELAY + extraMs;
  }

  function onInteractStart() {
    state.interacting = true;
    state.speed = 0;
    userMoved = true;
    tween.active = false;
    el.hint?.classList.add("is-hidden");
  }

  function onInteractEnd() {
    state.interacting = false;
    markInteraction();
  }

  controls.addEventListener("start", onInteractStart);
  controls.addEventListener("end", onInteractEnd);

  const STATUS_TEXT = {
    loading: () => "AUTO ROTATE · MENUNGGU MODEL",
    rotating: () => "AUTO ROTATE · BERPUTAR 360°",
    paused: () => "AUTO ROTATE · DIJEDA",
    resuming: (seconds) => `AUTO ROTATE · LANJUT DALAM ${seconds} DETIK`,
    off: () => "AUTO ROTATE · NONAKTIF"
  };

  function setStatus(key, seconds = 0) {
    const composite = key === "resuming" ? `${key}:${seconds}` : key;
    if (composite === lastStatusKey) return; // sentuh DOM hanya saat berubah
    lastStatusKey = composite;

    el.status.dataset.state = key;
    el.statusText.textContent = STATUS_TEXT[key](seconds);
  }

  function updateRotation(dt, now) {
    const waiting = now < state.resumeAt;
    const canRotate =
      modelReady && state.autoRotate && !state.interacting && !tween.active && !waiting;

    if (canRotate) {
      // Easing kecepatan agar rotasi mulai halus setelah jeda.
      state.speed += (ROTATION_RATE - state.speed) * (1 - Math.exp(-dt * 3));
      pivot.rotation.y = (pivot.rotation.y + state.speed * dt) % TAU;
      setStatus("rotating");
      return;
    }

    state.speed = 0;

    if (!modelReady) setStatus("loading");
    else if (!state.autoRotate) setStatus("off");
    else if (state.interacting || tween.active) setStatus("paused");
    else setStatus("resuming", Math.max(1, Math.ceil((state.resumeAt - now) / 1000)));
  }

  /* ---------- Animation loop (satu-satunya) ---------- */

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    stats.frames += 1;

    const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.1);
    lastTime = now;
    stats.time += dt;

    stepTween(now);
    updateRotation(dt, now);

    if (!reducedMotion) {
      ledMaterial.color.copy(LED_BASE).multiplyScalar(0.82 + 0.18 * Math.sin(now * 0.0022));
    }

    controls.update();
    renderer.render(scene, camera);
  }

  function loopStart() {
    if (rafId || disposed) return; // jangan pernah membuat loop kedua
    lastTime = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function loopStop() {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  /* ---------- Resize ---------- */

  function resize() {
    if (disposed) return;
    const width = el.viewer.clientWidth;
    const height = el.viewer.clientHeight;
    if (!width || !height) return;                 // view sedang tersembunyi
    if (width === lastWidth && height === lastHeight) return;

    lastWidth = width;
    lastHeight = height;

    renderer.setSize(width, height, false);        // ukuran CSS diatur oleh stylesheet
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    if (!userMoved && !tween.active) placeCameraAtDefault();
    if (!rafId) renderer.render(scene, camera);    // jaga canvas tidak kosong saat dijeda
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(el.viewer);
  resize();

  /* ---------- Tombol ---------- */

  function syncAutoButton() {
    el.auto.setAttribute("aria-pressed", String(state.autoRotate));
    el.autoState.textContent = state.autoRotate ? "ON" : "OFF";
    lastStatusKey = "";
  }

  function toggleAutoRotate() {
    state.autoRotate = !state.autoRotate;
    if (state.autoRotate) state.resumeAt = performance.now();
    syncAutoButton();
  }

  function zoomBy(factor) {
    const distance = camera.position.distanceTo(controls.target);
    const next = THREE.MathUtils.clamp(distance * factor, MIN_DISTANCE, MAX_DISTANCE);

    _toPosition
      .copy(camera.position)
      .sub(controls.target)
      .setLength(next)
      .add(controls.target);

    userMoved = true;
    markInteraction();
    startTween(_toPosition, controls.target, 280);
  }

  function resetCamera() {
    userMoved = false;
    markInteraction();
    startTween(defaultPosition(_toPosition), defaultTarget, 650);
  }

  el.auto.addEventListener("click", toggleAutoRotate, { signal });
  el.zoomIn.addEventListener("click", () => zoomBy(ZOOM_STEP), { signal });
  el.zoomOut.addEventListener("click", () => zoomBy(1 / ZOOM_STEP), { signal });
  el.reset.addEventListener("click", resetCamera, { signal });

  syncAutoButton();
  if (coarsePointer && el.hint) {
    el.hint.textContent = "GESER UNTUK MEMUTAR · CUBIT UNTUK ZOOM";
  }

  /* ---------- Visibilitas tab & WebGL context ---------- */

  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) loopStop();
      else if (wanted) loopStart();
    },
    { signal }
  );

  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      loopStop();
    },
    { signal }
  );

  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      if (wanted) loopStart();
    },
    { signal }
  );

  /* ---------- Muat model GLB ---------- */

  function onModelLoaded(gltf) {
    if (disposed) {
      gltf.scene.traverse((object) => {
        object.geometry?.dispose();
        if (object.material) disposeMaterial(object.material);
      });
      return;
    }

    motorcycle = gltf.scene;

    // 1) Skalakan ke panjang tetap.
    const box = new THREE.Box3().setFromObject(motorcycle);
    const size = box.getSize(new THREE.Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z);
    if (maxDimension > 0) motorcycle.scale.setScalar(BIKE_LENGTH / maxDimension);

    // 2) Pusatkan pada sumbu X/Z, letakkan tepat di atas platform.
    const scaledBox = new THREE.Box3().setFromObject(motorcycle);
    const center = scaledBox.getCenter(new THREE.Vector3());
    motorcycle.position.x -= center.x;
    motorcycle.position.z -= center.z;
    motorcycle.position.y += PLATFORM_TOP + GROUND_CLEARANCE - scaledBox.min.y;

    const finalBox = new THREE.Box3().setFromObject(motorcycle);
    bikeHeight = finalBox.max.y - finalBox.min.y;

    // 3) Bayangan (material & tekstur model tidak disentuh).
    motorcycle.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    pivot.add(motorcycle);

    // 4) Titik pandang di tengah tinggi motor.
    defaultTarget.set(0, bikeHeight * 0.42, 0);
    modelReady = true;
    if (!userMoved) placeCameraAtDefault();

    el.loading.hidden = true;
    state.resumeAt = 0; // mulai berputar segera setelah model tampil
    if (!rafId) renderer.render(scene, camera);
  }

  function onModelProgress(event) {
    if (event.total > 0) {
      const percent = Math.round((event.loaded / event.total) * 100);
      el.loading.textContent = `MEMUAT MODEL 3D… ${percent}%`;
    }
  }

  function onModelError(error) {
    if (disposed) return;
    console.error("Gagal memuat model GLB:", error);
    el.loading.hidden = true;
    el.error.textContent = "Model gagal dimuat. Periksa nama file dan lokasi GLB (assets/models/ducati-factory-2026.glb).";
    el.error.hidden = false;
    el.statusText.textContent = "AUTO ROTATE · MODEL TIDAK TERSEDIA";
  }

  new GLTFLoader()
    .loadAsync(new URL(MODEL_URL, document.baseURI).href, onModelProgress)
    .then(onModelLoaded)
    .catch(onModelError);

  /* ---------- API publik ---------- */

  function start() {
    if (disposed) return;
    wanted = true;
    state.interacting = false;
    state.resumeAt = 0;
    resize();
    if (!document.hidden) loopStart();
  }

  function pause() {
    wanted = false;
    loopStop();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    wanted = false;
    loopStop();

    abort.abort();                       // semua listener DOM
    resizeObserver.disconnect();
    controls.removeEventListener("start", onInteractStart);
    controls.removeEventListener("end", onInteractEnd);
    controls.dispose();

    scene.traverse((object) => {
      object.geometry?.dispose();
      if (object.material) disposeMaterial(object.material);
    });

    keyLight.dispose();
    spotLight.dispose();
    floorFade.dispose();
    envTarget.dispose();

    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();

    if (import.meta.env?.DEV && window.__showroom === api) {
      delete window.__showroom;
    }
  }

  const api = { start, pause, dispose, zoomBy, resetCamera, toggleAutoRotate };

  // Hook diagnostik — hanya ada di mode development (vite dev), tidak ikut build produksi.
  if (import.meta.env?.DEV) {
    api.debug = () => {
      const modelBox = motorcycle ? new THREE.Box3().setFromObject(motorcycle) : null;
      return {
        ready: modelReady,
        running: !!rafId,
        frames: stats.frames,
        time: stats.time,
        autoRotate: state.autoRotate,
        interacting: state.interacting,
        speed: state.speed,
        rotationY: pivot.rotation.y,
        cameraDistance: camera.position.distanceTo(controls.target),
        tweenActive: tween.active,
        modelMinY: modelBox ? modelBox.min.y : null,
        modelMaxY: modelBox ? modelBox.max.y : null,
        platformTop: PLATFORM_TOP,
        resumeInMs: Math.max(0, state.resumeAt - performance.now()),
        statusKey: lastStatusKey
      };
    };
    window.__showroom = api;
  }

  return api;
}
