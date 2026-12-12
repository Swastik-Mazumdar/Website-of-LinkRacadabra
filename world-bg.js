(() => {
  const canvas = document.getElementById("bg-world");
  const startScreen = document.getElementById("start-screen");
  const secNetwork = document.getElementById("sec-network");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isCoarse = window.matchMedia("(pointer: coarse)").matches;

  if (!canvas || typeof window.THREE === "undefined" || reducedMotion) return;

  const THREE = window.THREE;
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b0c0e, 0.028);

  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 18);

  // Obsidian perspective corridor grids (higher visibility for depth cues)
  const floorGrid = new THREE.GridHelper(96, 36, 0x263145, 0x161b26);
  floorGrid.position.set(0, -6.5, -18);
  floorGrid.material.transparent = true;
  floorGrid.material.opacity = 0.65;
  scene.add(floorGrid);

  const ceilGrid = new THREE.GridHelper(96, 36, 0x263145, 0x161b26);
  ceilGrid.position.set(0, 6.5, -18);
  ceilGrid.material.transparent = true;
  ceilGrid.material.opacity = 0.38;
  scene.add(ceilGrid);

  // Suspended 3D webpage wireframe frames (clearly visible in deep Z-space)
  const PLANE_COUNT = isCoarse ? 14 : 26;
  const planes = [];
  const baseGeo = new THREE.PlaneGeometry(3.6, 2.3);
  const edgesGeo = new THREE.EdgesGeometry(baseGeo);
  const pointGeo = new THREE.CircleGeometry(0.065, 12);

  const COL_SLATE = new THREE.Color(0x4b5c78);
  const COL_COBALT = new THREE.Color(0x60a5fa);
  const COL_RED = new THREE.Color(0xf87171);

  const panelLines = [];
  const signalPoints = [];
  const fillMats = [];
  const dotMatGroups = [];

  for (let i = 0; i < PLANE_COUNT; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    // Place peripheral background tabs in deep Z-space framing the center
    const x = side * (6.2 + Math.random() * 6.4);
    const y = (Math.random() - 0.5) * 8.6;
    const z = -6 - i * 2.6;

    const lineMat = new THREE.LineBasicMaterial({
      color: i % 3 === 0 ? COL_COBALT.clone() : COL_SLATE.clone(),
      transparent: true,
      opacity: 0.78,
    });
    const frame = new THREE.LineSegments(edgesGeo, lineMat);
    frame.position.set(x, y, z);
    frame.rotation.y = -side * (0.28 + Math.random() * 0.24);

    const fillMat = new THREE.MeshBasicMaterial({
      color: 0x111520,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    });
    fillMats.push(fillMat);
    frame.add(new THREE.Mesh(baseGeo, fillMat));

    // Visible tab header divider + 3 window dots + content rule lines
    const rulePositions = new Float32Array([
      -1.8, 0.72, 0.035, 1.8, 0.72, 0.035,
      -1.45, 0.34, 0.035, 1.35, 0.34, 0.035,
      -1.45, -0.04, 0.035, 0.95, -0.04, 0.035,
      -1.45, -0.42, 0.035, 1.15, -0.42, 0.035,
      -1.45, -0.78, 0.035, 0.45, -0.78, 0.035,
    ]);
    const ruleGeo = new THREE.BufferGeometry();
    ruleGeo.setAttribute("position", new THREE.BufferAttribute(rulePositions, 3));
    const ruleMat = new THREE.LineBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.45,
    });
    frame.add(new THREE.LineSegments(ruleGeo, ruleMat));
    panelLines.push(ruleMat);

    // 3 tab window dots on top-left + signal dot on top-right
    const dots = [];
    for (let d = 0; d < 3; d++) {
      const dotMat = new THREE.MeshBasicMaterial({
        color: 0x64748b,
        transparent: true,
        opacity: 0.65,
      });
      dots.push(dotMat);
      const dot = new THREE.Mesh(pointGeo, dotMat);
      dot.position.set(-1.52 + d * 0.18, 0.92, 0.05);
      frame.add(dot);
    }
    dotMatGroups.push(dots);

    const signalMat = new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? COL_COBALT : COL_SLATE,
      transparent: true,
      opacity: 0.95,
    });
    const signal = new THREE.Mesh(pointGeo, signalMat);
    signal.position.set(1.52, 0.92, 0.06);
    frame.add(signal);
    signalPoints.push(signalMat);

    scene.add(frame);
    planes.push({
      frame,
      lineMat,
      fillMat,
      ruleMat,
      dotMats: dotMatGroups[i],
      signalMat,
      baseY: y,
      baseRotZ: (Math.random() - 0.5) * 0.12,
      brokenCandidate: i % 3 === 0,
      phase: Math.random() * Math.PI * 2,
      emergeFactor: 0,
    });
  }

  // Connecting link filaments
  const linkPositions = new Float32Array((PLANE_COUNT - 1) * 6);
  for (let i = 0; i < PLANE_COUNT - 1; i++) {
    const a = planes[i].frame.position;
    const b = planes[i + 1].frame.position;
    linkPositions[i * 6] = a.x;
    linkPositions[i * 6 + 1] = a.y;
    linkPositions[i * 6 + 2] = a.z;
    linkPositions[i * 6 + 3] = b.x;
    linkPositions[i * 6 + 4] = b.y;
    linkPositions[i * 6 + 5] = b.z;
  }
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute("position", new THREE.BufferAttribute(linkPositions, 3));
  const linkMat = new THREE.LineBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.34,
  });
  scene.add(new THREE.LineSegments(linkGeo, linkMat));

  let scrollPct = 0;
  let rotStress = 0;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let isActive = false;
  let rafId = 0;
  let targetPlaneIndices = [];
  let frameCallback = null;
  const projVec = new THREE.Vector3();

  function wake() {
    if (!rafId && isActive) {
      rafId = requestAnimationFrame(render);
    }
  }

  function onScroll() {
    const sy = window.scrollY;
    const startH = startScreen ? startScreen.offsetHeight : window.innerHeight;
    const shouldShow = sy > startH * 0.32;
    if (shouldShow !== isActive) {
      isActive = shouldShow;
      canvas.classList.toggle("is-active", isActive);
      if (isActive) wake();
    }

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollPct = Math.max(0, Math.min(1, sy / maxScroll));

    if (secNetwork) {
      const r = secNetwork.getBoundingClientRect();
      const span = Math.max(1, secNetwork.offsetHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, -r.top / span));
      rotStress = p >= 0.22 && p <= 0.44 ? 1 : 0;
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (!isCoarse) {
    window.addEventListener(
      "pointermove",
      (e) => {
        pointerX = (e.clientX / window.innerWidth - 0.5) * 1.4;
        pointerY = -(e.clientY / window.innerHeight - 0.5) * 0.9;
      },
      { passive: true }
    );
  }

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function render(now) {
    rafId = 0;
    if (!isActive) return;

    const t = now * 0.001;
    smoothPX += (pointerX - smoothPX) * 0.06;
    smoothPY += (pointerY - smoothPY) * 0.06;

    const targetZ = 18 - scrollPct * 42;
    camera.position.z += (targetZ - camera.position.z) * 0.08;
    camera.position.x += (smoothPX - camera.position.x) * 0.06;
    camera.position.y += (smoothPY - camera.position.y) * 0.06;
    camera.lookAt(0, 0, camera.position.z - 14);

    floorGrid.position.z = Math.round(camera.position.z / 2.5) * 2.5 - 18;
    ceilGrid.position.z = floorGrid.position.z;

    for (let i = 0; i < planes.length; i++) {
      const p = planes[i];
      p.frame.position.y = p.baseY + Math.sin(t * 0.6 + p.phase) * 0.18;

      const targetRotZ = p.brokenCandidate && rotStress ? p.baseRotZ * 2.5 : p.baseRotZ * 0.25;
      p.frame.rotation.z += (targetRotZ - p.frame.rotation.z) * 0.06;

      const targetCol =
        p.brokenCandidate && rotStress
          ? COL_RED
          : i % 4 === 0
          ? COL_COBALT
          : COL_SLATE;
      p.lineMat.color.lerp(targetCol, 0.06);
      panelLines[i].color.lerp(targetCol, 0.045);
      signalPoints[i].color.lerp(targetCol, 0.08);

      const fade = Math.max(0, 1 - Math.min(1, p.emergeFactor / 0.24));
      p.frame.visible = fade > 0.01;
      p.lineMat.opacity = 0.78 * fade;
      p.fillMat.opacity = 0.52 * fade;
      p.ruleMat.opacity = 0.45 * fade;
      for (let d = 0; d < p.dotMats.length; d++) {
        p.dotMats[d].opacity = 0.65 * fade;
      }
      signalPoints[i].opacity = (0.58 + Math.sin(t * 2.2 + p.phase) * 0.25) * fade;
    }

    linkMat.color.lerp(rotStress ? COL_RED : COL_COBALT, 0.05);
    linkMat.opacity = rotStress ? 0.2 : 0.34;

    if (frameCallback) frameCallback();

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(render);
  }

  window.__worldBg = {
    assignTargets(sectionCount) {
      const envStage = document.getElementById("env-stage");
      const stageTop = envStage ? envStage.getBoundingClientRect().top + window.scrollY : window.innerHeight * 5.6;
      const stageScrollable = envStage ? Math.max(1, envStage.offsetHeight - window.innerHeight) : window.innerHeight * 6.5;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

      const used = new Set();
      targetPlaneIndices = [];

      for (let idx = 0; idx < sectionCount; idx++) {
        const sectionStartScroll = stageTop + (idx / sectionCount) * stageScrollable;
        const sectionScrollPct = Math.max(0, Math.min(1, sectionStartScroll / maxScroll));
        const camZAtStart = 18 - sectionScrollPct * 42;

        let candidates = [];
        for (let i = 0; i < planes.length; i++) {
          if (used.has(i)) continue;
          const pz = planes[i].frame.position.z;
          if (pz <= camZAtStart - 10 && pz >= camZAtStart - 26) {
            candidates.push(i);
          }
        }
        if (candidates.length === 0) {
          for (let i = 0; i < planes.length; i++) {
            if (used.has(i)) continue;
            const pz = planes[i].frame.position.z;
            if (pz <= camZAtStart - 6 && pz >= camZAtStart - 34) {
              candidates.push(i);
            }
          }
        }
        if (candidates.length === 0) {
          for (let i = 0; i < planes.length; i++) {
            if (!used.has(i)) candidates.push(i);
          }
        }

        const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? (idx % planes.length);
        used.add(chosen);
        targetPlaneIndices.push(chosen);
      }
    },

    getTargetProjection(idx, shellW, shellH) {
      const planeIdx = targetPlaneIndices[idx];
      const p = planes[planeIdx];
      if (!p) return null;

      camera.updateMatrixWorld();
      p.frame.updateMatrixWorld();

      projVec.copy(p.frame.position).project(camera);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dx = projVec.x * (vw * 0.5);
      const dy = -projVec.y * (vh * 0.5);

      const dist = Math.max(3, camera.position.z - p.frame.position.z);
      const vFovRad = (camera.fov * Math.PI) / 180;
      const projH = (2.3 / (2 * dist * Math.tan(vFovRad * 0.5))) * vh;
      const projW = (3.6 / 2.3) * projH;
      const startScale = Math.max(0.14, Math.min(0.45, projW / Math.max(320, shellW || 800)));

      return {
        dx,
        dy,
        startScale,
        rotYDeg: (p.frame.rotation.y * 180) / Math.PI,
        rotZDeg: (p.frame.rotation.z * 180) / Math.PI,
      };
    },

    setTargetEmerge(idx, emergeProgress) {
      const planeIdx = targetPlaneIndices[idx];
      const p = planes[planeIdx];
      if (p) p.emergeFactor = emergeProgress;
    },

    setFrameCallback(fn) {
      frameCallback = fn;
    },
  };

  wake();
})();
