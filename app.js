(() => {
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  window.scrollTo(0, 0);
  window.addEventListener("beforeunload", () => {
    window.scrollTo(0, 0);
  });

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =========================================================
     1. LOADING SCREEN: 1.5-CIRCLE PARTICLE LOGO ASSEMBLY
     ========================================================= */
  const logoCanvas = document.getElementById("logo-particles");
  const logoImg = document.getElementById("logo-source");
  const startTitle = document.getElementById("start-title");
  const startCue = document.getElementById("start-scroll-cue");

  function unlockScroll() {
    document.documentElement.classList.remove("is-loading");
    document.body.classList.remove("is-loading");
  }

  function revealSequence() {
    if (logoImg) logoImg.classList.add("is-solid");
    setTimeout(() => {
      if (startTitle) startTitle.classList.add("is-visible");
    }, 180);
    setTimeout(() => {
      if (startCue) startCue.classList.add("is-visible");
      unlockScroll();
    }, 460);
  }

  function smoothstep(edge0, edge1, x) {
    const k = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return k * k * (3 - 2 * k);
  }

  if (logoCanvas && logoImg && !reducedMotion) {
    document.documentElement.classList.add("is-loading");
    document.body.classList.add("is-loading");

    const ctx = logoCanvas.getContext("2d");
    const ICON_DRAW = 144;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let logoLeft = 0;
    let logoTop = 0;

    function measureStage() {
      const canvasRect = logoCanvas.getBoundingClientRect();
      vw = canvasRect.width || window.innerWidth;
      vh = canvasRect.height || window.innerHeight;
      logoCanvas.width = Math.round(vw * dpr);
      logoCanvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const rect = logoImg.getBoundingClientRect();
      logoLeft = rect.left - canvasRect.left;
      logoTop = rect.top - canvasRect.top;
    }

    function startLogoParticles() {
      measureStage();

      const off = document.createElement("canvas");
      off.width = ICON_DRAW;
      off.height = ICON_DRAW;
      const octx = off.getContext("2d");
      octx.drawImage(logoImg, 0, 0, ICON_DRAW, ICON_DRAW);

      const data = octx.getImageData(0, 0, ICON_DRAW, ICON_DRAW).data;
      const bricks = [];
      const step = vw < 640 ? 3 : 2;
      const maxOrbit = Math.min(vw, vh) * 0.45;
      const minOrbit = Math.min(130, maxOrbit * 0.44);

      for (let y = 0; y < ICON_DRAW; y += step) {
        for (let x = 0; x < ICON_DRAW; x += step) {
          const idx = (y * ICON_DRAW + x) * 4;
          const a = data[idx + 3];
          if (a > 40) {
            bricks.push({
              rx: x,
              ry: y,
              color: `rgb(${data[idx]}, ${data[idx + 1]}, ${data[idx + 2]})`,
            });
          }
        }
      }

      if (bricks.length === 0) {
        revealSequence();
        return;
      }

      for (let i = bricks.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bricks[i], bricks[j]] = [bricks[j], bricks[i]];
      }

      const total = bricks.length;
      const DURATION = 6200;
      const JOURNEY = 0.58;
      const SPAWN_SPAN = 1 - JOURNEY;
      const EMERGE_ANGLE = -Math.PI * 0.5;

      for (let i = 0; i < total; i++) {
        const t = i / total;
        bricks[i].radius = minOrbit + Math.random() * (maxOrbit - minOrbit);
        bricks[i].angleJitter = (Math.random() - 0.5) * 0.45;
        bricks[i].spawnAt = t * SPAWN_SPAN;
      }

      const startTime = performance.now();

      function tick(now) {
        const elapsed = now - startTime;
        const globalT = Math.min(1, elapsed / DURATION);

        // Keep target coordinates locked 1:1 to canvas-relative DOM bounds
        const canvasRect = logoCanvas.getBoundingClientRect();
        const liveRect = logoImg.getBoundingClientRect();
        logoLeft = liveRect.left - canvasRect.left;
        logoTop = liveRect.top - canvasRect.top;

        ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
        ctx.fillRect(0, 0, vw, vh);

        const cx0 = vw / 2;
        const cy0 = vh / 2;

        for (let i = 0; i < total; i++) {
          const b = bricks[i];
          if (globalT < b.spawnAt) continue;

          const u = Math.min(1, (globalT - b.spawnAt) / JOURNEY);
          const spawnAlpha = Math.min(1, u / 0.08);
          const inward = smoothstep(0.42, 1.0, u);
          const a = EMERGE_ANGLE + b.angleJitter + u * Math.PI * 3;
          const r = b.radius * (1 - inward * 0.85);

          const ox = cx0 + Math.cos(a) * r;
          const oy = cy0 + Math.sin(a) * r;

          const tx = logoLeft + b.rx;
          const ty = logoTop + b.ry;
          const blend = smoothstep(0.5, 1.0, u);
          const px = ox + (tx - ox) * blend;
          const py = oy + (ty - oy) * blend;

          ctx.globalAlpha = spawnAlpha;
          ctx.fillStyle = b.color;
          ctx.fillRect(px, py, step, step);
        }
        ctx.globalAlpha = 1;

        if (globalT < 1) {
          requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, vw, vh);
          for (let i = 0; i < total; i++) {
            const b = bricks[i];
            ctx.fillStyle = b.color;
            ctx.fillRect(logoLeft + b.rx, logoTop + b.ry, step, step);
          }
          revealSequence();
          setTimeout(() => ctx.clearRect(0, 0, vw, vh), 420);
        }
      }

      window.addEventListener("resize", measureStage, { passive: true });
      requestAnimationFrame(tick);
    }

    const scheduleStart = () => {
      setTimeout(() => {
        requestAnimationFrame(startLogoParticles);
      }, 90);
    };

    if (logoImg.complete && logoImg.naturalWidth > 0) {
      scheduleStart();
    } else {
      logoImg.addEventListener("load", scheduleStart, { once: true });
      logoImg.addEventListener("error", revealSequence, { once: true });
    }
  } else {
    if (logoImg) logoImg.classList.add("is-solid");
    if (startTitle) startTitle.classList.add("is-visible");
    if (startCue) startCue.classList.add("is-visible");
  }

  /* =========================================================
     2. SCROLL-SCRUBBED LOGO -> HEADER MORPH
     ========================================================= */
  const startScreen = document.getElementById("start-screen");
  const siteHeader = document.querySelector(".site-header");
  const headerLogo = document.querySelector(".site-header .brand-mark img");
  const headerBrandText = document.querySelector(".site-header .brand-mark span");
  let morphMetrics = null;

  function computeMorphMetrics() {
    if (!startScreen || !logoImg || !startTitle || !headerLogo || !headerBrandText) return;
    const prevLogoTx = logoImg.style.transform;
    const prevTitleTx = startTitle.style.transform;
    logoImg.style.transform = "none";
    startTitle.style.transform = "none";

    const sy = window.scrollY;
    const srcLogo = logoImg.getBoundingClientRect();
    const srcTitle = startTitle.getBoundingClientRect();
    const dstLogo = headerLogo.getBoundingClientRect();
    const dstTitle = headerBrandText.getBoundingClientRect();

    logoImg.style.transform = prevLogoTx;
    startTitle.style.transform = prevTitleTx;

    morphMetrics = {
      srcLogoCx: srcLogo.left + srcLogo.width / 2,
      srcLogoCy: srcLogo.top + sy + srcLogo.height / 2,
      srcLogoW: srcLogo.width || 144,
      dstLogoCx: dstLogo.left + dstLogo.width / 2,
      dstLogoCy: dstLogo.top + dstLogo.height / 2,
      dstLogoW: dstLogo.width || 24,
      srcTitleCx: srcTitle.left + srcTitle.width / 2,
      srcTitleCy: srcTitle.top + sy + srcTitle.height / 2,
      srcTitleW: srcTitle.width || 220,
      dstTitleCx: dstTitle.left + dstTitle.width / 2,
      dstTitleCy: dstTitle.top + dstTitle.height / 2,
      dstTitleW: dstTitle.width || 110,
      endY: Math.max(260, startScreen.offsetHeight * 0.94),
    };
  }

  function updateHeaderMorph() {
    if (!startScreen || !siteHeader || !logoImg || !startTitle) return;

    if (reducedMotion) {
      const pastIntro = window.scrollY > startScreen.offsetHeight * 0.5;
      siteHeader.classList.toggle("is-active", pastIntro);
      siteHeader.classList.toggle("is-docked", pastIntro);
      return;
    }

    if (!morphMetrics) computeMorphMetrics();
    const m = morphMetrics;
    if (!m) return;

    const sy = window.scrollY;
    const p = Math.max(0, Math.min(1, sy / m.endY));

    if (p <= 0.002) {
      logoImg.style.transition = "";
      logoImg.style.transform = "";
      logoImg.style.visibility = "";
      startTitle.style.transition = "";
      startTitle.style.transform = "";
      startTitle.style.visibility = "";
      if (startCue) startCue.style.opacity = "";
      siteHeader.classList.remove("is-active", "is-docked");
      return;
    }

    const easeP = 1 - Math.pow(1 - p, 2);
    const logoScale = 1 + (m.dstLogoW / m.srcLogoW - 1) * easeP;
    const logoDx = (m.dstLogoCx - m.srcLogoCx) * easeP;
    const logoDy = (m.dstLogoCy - (m.srcLogoCy - sy)) * easeP;

    const titleScale = 1 + (m.dstTitleW / m.srcTitleW - 1) * easeP;
    const titleDx = (m.dstTitleCx - m.srcTitleCx) * easeP;
    const titleDy = (m.dstTitleCy - (m.srcTitleCy - sy)) * easeP;

    logoImg.style.transition = "none";
    logoImg.style.transform = `translate3d(${logoDx.toFixed(1)}px, ${logoDy.toFixed(1)}px, 0) scale(${logoScale.toFixed(4)})`;

    startTitle.style.transition = "none";
    startTitle.style.transform = `translate3d(${titleDx.toFixed(1)}px, ${titleDy.toFixed(1)}px, 0) scale(${titleScale.toFixed(4)})`;

    if (startCue) startCue.style.opacity = String(Math.max(0, 1 - p * 4));

    const headerVisible = p > 0.65;
    const docked = p >= 0.98;
    siteHeader.classList.toggle("is-active", headerVisible);
    siteHeader.classList.toggle("is-docked", docked);
    logoImg.style.visibility = docked ? "hidden" : "visible";
    startTitle.style.visibility = docked ? "hidden" : "visible";
  }

  window.addEventListener("scroll", updateHeaderMorph, { passive: true });
  window.addEventListener("resize", () => {
    morphMetrics = null;
    updateHeaderMorph();
  }, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      morphMetrics = null;
      updateHeaderMorph();
    });
  }

  /* =========================================================
     3. UNIFIED 3D FLIP -> MAXIMIZE -> 5-TAB WALKTHROUGH
     ========================================================= */
  const browseSection = document.getElementById("sec-network");
  const flipCard = document.getElementById("flip-card");
  const flipFront = document.querySelector(".flip-face--front");
  const flipBack = document.querySelector(".flip-face--back");
  const presentingHeader = document.getElementById("presenting-header");
  const tourHeader = document.getElementById("tour-header");
  const tourDash = document.getElementById("tour-dash");
  const tourImg = document.getElementById("tour-img");
  const tourTitle = document.getElementById("tour-title");
  const tourDesc = document.getElementById("tour-desc");
  const tourPills = Array.from(document.querySelectorAll(".tour-pill"));
  const typedUrlEl = document.getElementById("wb-typed-url");
  const wbCounterEl = document.getElementById("wb-counter");
  const wbSites = Array.from(document.querySelectorAll(".wb-site"));
  const rotMessageEl = document.getElementById("rot-message");

  const SEARCH_DOMAINS = [
    "xyz.com",
    "atlas-notes.io",
    "old-docs.net/v1",
    "pixelvault.co",
    "study-archive.dev",
    "dev-recipes.org",
  ];

  const DEATH_ORDER = [
    { idx: 0, status: "404 Not Found" },
    { idx: 2, status: "301 Parked" },
    { idx: 4, status: "DNS Failed" },
    { idx: 3, status: "404 Gone" },
  ];

  const TOUR_TABS = [
    {
      img: "./assets/linkresurrector-ui.png",
      alt: "LinkResurrector v1.3.0 Overview tab",
      title: "Overview & Vault Integrity",
      desc: "See the live ratio of Active, Verified, and Dead 404 links, plus Total Saved, Active, Resurrected, and Dead counters.",
      tilt: "perspective(1500px) rotateY(3deg) rotateX(2deg) scale(1.0)",
    },
    {
      img: "./assets/tab-saved.png",
      alt: "LinkResurrector v1.3.0 Saved Links tab",
      title: "Saved Links & Auto-Categorization",
      desc: "All monitored URLs organized by category, with save dates, status filters, and instant search across your local vault.",
      tilt: "perspective(1500px) rotateY(-3deg) rotateX(2deg) scale(1.01)",
    },
    {
      img: "./assets/tab-dead.png",
      alt: "LinkResurrector v1.3.0 Dead 404s tab",
      title: "Dead · 404s Quarantine",
      desc: "Unreachable links are isolated and locked here until a live migration or historical successor is independently verified.",
      tilt: "perspective(1500px) rotateY(3deg) rotateX(-2deg) scale(1.01)",
    },
    {
      img: "./assets/tab-resurrector.png",
      alt: "LinkResurrector v1.3.0 Resurrector tab",
      title: "Resurrector URL Tracer",
      desc: "Enter any broken or moved URL to trace redirects, query Wayback CDX history, and verify the live destination.",
      tilt: "perspective(1500px) rotateY(-3deg) rotateX(-2deg) scale(1.02)",
    },
    {
      img: "./assets/tab-settings.png",
      alt: "LinkResurrector v1.3.0 Settings tab",
      title: "Settings & Auto-Check Schedule",
      desc: "Configure periodic background monitoring, local storage controls, and the optional on-device native messaging helper.",
      tilt: "perspective(1500px) rotateY(0deg) rotateX(0deg) scale(1.0)",
    },
  ];

  TOUR_TABS.forEach((t) => {
    const pre = new Image();
    pre.src = t.img;
  });

  let activeTourIdx = 0;

  function applyTourTab(idx, animateSwap = true) {
    const b = TOUR_TABS[idx] || TOUR_TABS[0];
    tourPills.forEach((p, i) => p.classList.toggle("is-active", i === idx));
    if (tourTitle) tourTitle.textContent = b.title;
    if (tourDesc) tourDesc.textContent = b.desc;

    if (idx !== activeTourIdx && tourImg && animateSwap && !reducedMotion) {
      tourImg.classList.add("is-swapping");
      setTimeout(() => {
        tourImg.src = b.img;
        tourImg.alt = b.alt;
        tourImg.classList.remove("is-swapping");
      }, 140);
    } else if (tourImg) {
      tourImg.src = b.img;
      tourImg.alt = b.alt;
    }
    activeTourIdx = idx;
  }

  tourPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const idx = Number(pill.dataset.tour || 0);
      applyTourTab(idx, true);
      if (tourDash && !reducedMotion) {
        tourDash.style.transform = TOUR_TABS[idx].tilt;
      }
    });
  });

  function updateUnifiedStage() {
    if (!browseSection || wbSites.length === 0) return;

    if (reducedMotion) {
      wbSites.forEach((s) => s.classList.add("is-open"));
      DEATH_ORDER.forEach((d) => {
        const el = wbSites[d.idx];
        if (!el) return;
        el.classList.add("is-dead");
        const st = el.querySelector("[data-site-status]");
        if (st) st.textContent = d.status;
      });
      if (rotMessageEl) rotMessageEl.classList.add("is-visible");
      if (tourHeader) tourHeader.classList.add("is-visible");
      if (presentingHeader) presentingHeader.classList.add("is-hidden");
      return;
    }

    const rect = browseSection.getBoundingClientRect();
    const scrollable = Math.max(1, browseSection.offsetHeight - window.innerHeight);
    const p = Math.max(0, Math.min(1, -rect.top / scrollable));

    // Beat 1: Open random sites
    const openCount = Math.min(wbSites.length, Math.max(1, Math.floor((p / 0.22) * wbSites.length) + 1));
    wbSites.forEach((el, i) => el.classList.toggle("is-open", i < openCount));

    if (typedUrlEl) {
      typedUrlEl.textContent =
        p < 0.24
          ? SEARCH_DOMAINS[Math.min(SEARCH_DOMAINS.length - 1, openCount - 1)]
          : "xyz.com — 404 Not Found";
    }

    // Beat 2: Sites break
    let deadCount = 0;
    wbSites.forEach((el) => {
      el.classList.remove("is-dead");
      const st = el.querySelector("[data-site-status]");
      if (st) st.textContent = "200 OK";
    });
    if (p >= 0.24) {
      const deathProgress = Math.min(1, (p - 0.24) / 0.14);
      deadCount = Math.min(DEATH_ORDER.length, Math.floor(deathProgress * DEATH_ORDER.length + 0.99));
      for (let k = 0; k < deadCount; k++) {
        const d = DEATH_ORDER[k];
        const el = wbSites[d.idx];
        if (el) {
          el.classList.add("is-dead");
          const st = el.querySelector("[data-site-status]");
          if (st) st.textContent = d.status;
        }
      }
    }
    if (wbCounterEl) {
      wbCounterEl.textContent =
        deadCount > 0 ? `${deadCount} of ${wbSites.length} dead` : `${openCount} open sites`;
    }

    // Beat 3: Message appears
    if (rotMessageEl) rotMessageEl.classList.toggle("is-visible", p >= 0.36);

    // Beat 4: 180-degree 3D flip with 90-degree visibility gating
    let flipDeg = 0;
    if (flipCard) {
      if (p > 0.44) {
        const flipT = Math.min(1, (p - 0.44) / 0.12);
        const easeFlip = flipT < 0.5 ? 2 * flipT * flipT : 1 - Math.pow(-2 * flipT + 2, 2) / 2;
        flipDeg = easeFlip * 180;
        const scale = 1 - Math.sin(easeFlip * Math.PI) * 0.08;
        flipCard.style.transform = `rotateY(${flipDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      } else {
        flipCard.style.transform = "";
      }
    }
    if (flipFront) flipFront.style.visibility = flipDeg >= 90 ? "hidden" : "visible";
    if (flipBack) flipBack.style.visibility = flipDeg >= 90 ? "visible" : "hidden";

    // Beat 5: Presenting 1.3.0 -> Maximize -> 5-tab walkthrough
    const showInside = p >= 0.62;
    if (presentingHeader) presentingHeader.classList.toggle("is-hidden", showInside);
    if (tourHeader) tourHeader.classList.toggle("is-visible", showInside);

    if (tourDash) {
      if (p <= 0.58) {
        tourDash.style.transform = "perspective(1500px) rotateX(6deg) scale(0.82)";
        applyTourTab(0, false);
      } else if (p < 0.68) {
        const maxT = (p - 0.58) / 0.1;
        const easeMax = 1 - Math.pow(1 - maxT, 3);
        const sc = 0.82 + easeMax * 0.18;
        const rx = (1 - easeMax) * 6;
        tourDash.style.transform = `perspective(1500px) rotateX(${rx.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
        applyTourTab(0, false);
      } else {
        const tabP = Math.min(1, (p - 0.68) / 0.32);
        const idx = Math.min(TOUR_TABS.length - 1, Math.floor(tabP * TOUR_TABS.length));
        applyTourTab(idx, true);
        tourDash.style.transform = TOUR_TABS[idx].tilt;
      }
    }
  }

  window.addEventListener("scroll", updateUnifiedStage, { passive: true });
  applyTourTab(0, false);
  updateUnifiedStage();

  /* =========================================================
     3.5. PINNED 3D BACKGROUND TAB -> CENTER UI CARD FLIGHT
     ========================================================= */
  const envStage = document.getElementById("env-stage");
  const emergeSections = Array.from(document.querySelectorAll("#env-stage .env-section"));
  const START_Z = -900;
  const FALLBACK_SLOTS = [
    { xRatio: -0.34, y: -210, ry: 28, rx: 10 },
    { xRatio: 0.34, y: -195, ry: -28, rx: 9 },
    { xRatio: 0.32, y: 175, ry: -26, rx: -9 },
    { xRatio: -0.31, y: -185, ry: 26, rx: 9 },
    { xRatio: 0.30, y: 165, ry: -24, rx: -8 },
  ].sort(() => Math.random() - 0.5);

  const emergeItems = emergeSections.map((section, idx) => {
    const shell = section.querySelector(".shell");
    if (!shell) return null;

    // Wrap existing readable UI in .tab-content and transfer layout classes so grids fill the card
    const content = document.createElement("div");
    content.className = "tab-content";
    ["how-grid", "security-grid", "install-center", "faq-shell"].forEach((cls) => {
      if (shell.classList.contains(cls)) {
        shell.classList.remove(cls);
        content.classList.add(cls);
      }
    });
    while (shell.firstChild) {
      content.appendChild(shell.firstChild);
    }

    const wf = document.createElement("div");
    wf.className = "tab-wireframe";
    wf.setAttribute("aria-hidden", "true");
    wf.innerHTML = `
      <div class="wf-bar">
        <div class="wf-dots"><span></span><span></span><span></span></div>
        <span class="wf-signal"></span>
      </div>
      <div class="wf-lines">
        <span></span><span></span><span></span><span></span>
      </div>
    `;

    shell.appendChild(content);
    shell.appendChild(wf);

    return {
      section,
      shell,
      content,
      wf,
      slot: FALLBACK_SLOTS[idx % FALLBACK_SLOTS.length],
    };
  }).filter(Boolean);

  const worldBg = window.__worldBg;
  if (worldBg && emergeItems.length > 0) {
    worldBg.assignTargets(emergeItems.length);
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function updateSectionEmerge() {
    if (!envStage || emergeItems.length === 0) return;

    if (reducedMotion) {
      for (let i = 0; i < emergeItems.length; i++) {
        const item = emergeItems[i];
        item.section.style.zIndex = "";
        item.section.style.pointerEvents = "";
        item.shell.style.transform = "";
        item.shell.style.opacity = "";
        item.shell.style.backgroundColor = "";
        item.shell.style.borderColor = "";
        item.content.style.opacity = "1";
        item.wf.style.opacity = "0";
      }
      return;
    }

    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const stageRect = envStage.getBoundingClientRect();
    const scrollable = Math.max(1, envStage.offsetHeight - vh);
    const stageP = clamp01(-stageRect.top / scrollable);
    const count = emergeItems.length;
    const slice = 1 / count;
    let hasActiveFlight = false;

    for (let i = 0; i < count; i++) {
      const item = emergeItems[i];
      const localP = (stageP - i * slice) / slice;
      const isLast = i === count - 1;

      if (localP <= 0) {
        // Hidden until its turn; the 3D wireframe tab lives only in the background world
        if (worldBg) worldBg.setTargetEmerge(i, 0);
        item.section.style.zIndex = "1";
        item.section.style.pointerEvents = "none";
        item.shell.style.transform = `perspective(1200px) translate3d(0px, 0px, ${START_Z}px) scale(0.25)`;
        item.shell.style.opacity = "0";
        item.shell.style.backgroundColor = "rgba(11, 13, 18, 0.42)";
        item.shell.style.borderColor = "rgba(96, 165, 250, 0.44)";
        item.wf.style.opacity = "0";
        item.content.style.opacity = "0";
      } else if (localP < 0.58) {
        hasActiveFlight = true;
        const progress = localP / 0.58;
        const s = progress * progress * (3 - 2 * progress);

        if (worldBg) worldBg.setTargetEmerge(i, progress);
        const proj = worldBg
          ? worldBg.getTargetProjection(i, item.shell.offsetWidth, item.shell.offsetHeight)
          : null;

        const startX = proj ? proj.dx : Math.max(-460, Math.min(460, vw * item.slot.xRatio));
        const startY = proj ? proj.dy : item.slot.y;
        const startScale = proj ? proj.startScale : 0.28;
        const startRy = proj ? proj.rotYDeg : item.slot.ry;
        const startRz = proj ? proj.rotZDeg : 0;
        const startRx = proj ? 0 : item.slot.rx;

        const tx = (1 - s) * startX;
        const ty = (1 - s) * startY;
        const tz = proj ? 0 : (1 - s) * START_Z;
        const ry = (1 - s) * startRy;
        const rx = (1 - s) * startRx;
        const rz = (1 - s) * startRz;
        const sc = startScale + s * (1 - startScale);

        // Hand off from the 3D world wireframe tab (0 -> 0.16), then reveal solid card + text (0.60 -> 1.0)
        const handoffOp = clamp01(progress / 0.16);
        const wfOp = progress < 0.60 ? 1 : 1 - clamp01((progress - 0.60) / 0.18);
        const ctOp = progress < 0.76 ? 0 : clamp01((progress - 0.76) / 0.24);
        const bgAlpha = 0.42 + clamp01((progress - 0.60) / 0.32) * 0.58;

        item.section.style.zIndex = String(2 + Math.round(progress * 8));
        item.section.style.pointerEvents = progress > 0.9 ? "auto" : "none";
        item.shell.style.transform = `perspective(1200px) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
        item.shell.style.opacity = (handoffOp * (0.82 + s * 0.18)).toFixed(3);
        item.shell.style.backgroundColor = `rgba(11, 13, 18, ${bgAlpha.toFixed(3)})`;
        item.shell.style.borderColor = "";
        item.wf.style.opacity = wfOp.toFixed(3);
        item.content.style.opacity = ctOp.toFixed(3);
      } else if (isLast || localP <= 0.80) {
        if (worldBg) worldBg.setTargetEmerge(i, 1);
        // Arrived at front center: solid opaque #0b0d12 card, 0deg, 100% readable
        item.section.style.zIndex = "10";
        item.section.style.pointerEvents = "auto";
        item.shell.style.transform = "perspective(1200px) translate3d(0px, 0px, 0px) rotateY(0deg) rotateX(0deg) rotateZ(0deg) scale(1)";
        item.shell.style.opacity = "1";
        item.shell.style.backgroundColor = "#0b0d12";
        item.shell.style.borderColor = "";
        item.wf.style.opacity = "0";
        item.content.style.opacity = "1";
      } else {
        if (worldBg) worldBg.setTargetEmerge(i, 1);
        // Overtake past camera as next tab emerges from the background world
        const xOut = clamp01((localP - 0.80) / 0.20);
        const tz = xOut * 320;
        const ty = -xOut * 56;
        const sc = 1 + xOut * 0.08;
        item.section.style.zIndex = "12";
        item.section.style.pointerEvents = "none";
        item.shell.style.transform = `perspective(1200px) translate3d(0px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) scale(${sc.toFixed(4)})`;
        item.shell.style.opacity = (1 - xOut).toFixed(3);
        item.shell.style.backgroundColor = "#0b0d12";
        item.shell.style.borderColor = "";
        item.wf.style.opacity = "0";
        item.content.style.opacity = "1";
      }
    }

    return hasActiveFlight;
  }

  if (worldBg) {
    worldBg.setFrameCallback(() => {
      updateSectionEmerge();
    });
  }

  // Mobile 3-dash sidebar drawer + opaque end-to-end split-logo portal transition
  const navToggle = document.getElementById("nav-toggle");
  const mobileSidebar = document.getElementById("mobile-sidebar");
  const mobileBackdrop = document.getElementById("mobile-sidebar-backdrop");
  const mobileClose = document.getElementById("mobile-sidebar-close");

  function setSidebarOpen(open) {
    if (!mobileSidebar || !navToggle) return;
    mobileSidebar.classList.toggle("is-open", open);
    mobileSidebar.setAttribute("aria-hidden", open ? "false" : "true");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (navToggle) navToggle.addEventListener("click", () => setSidebarOpen(true));
  if (mobileBackdrop) mobileBackdrop.addEventListener("click", () => setSidebarOpen(false));
  if (mobileClose) mobileClose.addEventListener("click", () => setSidebarOpen(false));

  const logoPortal = document.getElementById("logo-portal");
  let portalTimers = [];

  function clearPortalTimers() {
    portalTimers.forEach((id) => clearTimeout(id));
    portalTimers = [];
  }

  function getSectionScrollTop(id) {
    if (id === "sec-network" && browseSection) {
      const top = browseSection.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, browseSection.offsetHeight - window.innerHeight);
      return top + 0.72 * scrollable;
    }
    const idx = emergeSections.findIndex((s) => s.id === id);
    if (idx !== -1 && envStage) {
      const stageTop = envStage.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, envStage.offsetHeight - window.innerHeight);
      const targetP = (idx + 0.66) / emergeSections.length;
      return stageTop + targetP * scrollable;
    }
    const el = document.getElementById(id);
    return el ? el.getBoundingClientRect().top + window.scrollY : 0;
  }

  document.querySelectorAll('a[href^="#sec-"]').forEach((anchor) => {
    const id = anchor.getAttribute("href").slice(1);
    anchor.addEventListener("click", (ev) => {
      setSidebarOpen(false);
      if (reducedMotion) return;
      ev.preventDefault();
      const targetTop = getSectionScrollTop(id);

      if (!logoPortal) {
        window.scrollTo({ top: targetTop, behavior: "smooth" });
        return;
      }

      clearPortalTimers();
      logoPortal.classList.add("is-resetting");
      logoPortal.classList.remove("is-entering", "is-expanding");

      // Flush reset state with transitions disabled so rapid clicks never inherit mid-flight transforms
      void logoPortal.offsetWidth;
      logoPortal.classList.remove("is-resetting");
      void logoPortal.offsetWidth;
      logoPortal.classList.add("is-entering");

      portalTimers.push(
        setTimeout(() => {
          const root = document.documentElement;
          const prevBehavior = root.style.scrollBehavior;
          root.style.scrollBehavior = "auto";
          window.scrollTo(0, targetTop);
          root.style.scrollBehavior = prevBehavior;

          updateHeaderMorph();
          updateUnifiedStage();
          updateSectionEmerge();
          logoPortal.classList.remove("is-entering");
          logoPortal.classList.add("is-expanding");
        }, 480)
      );

      portalTimers.push(
        setTimeout(() => {
          logoPortal.classList.remove("is-expanding");
        }, 1680)
      );
    });
  });

  window.addEventListener("scroll", updateSectionEmerge, { passive: true });
  window.addEventListener("resize", updateSectionEmerge, { passive: true });
  updateSectionEmerge();

  /* =========================================================
     4. OPEN-LAYOUT LIVE URL TRACER
     ========================================================= */
  const TRACE_CASES = [
    {
      url: "https://docs.legacy-auth.io/v1/tokens",
      outcomeClass: "is-ok",
      summary: "Restored → https://authcore.dev/docs/tokens (96% confidence)",
      steps: [
        ["Health check", "HTTP 404 Not Found"],
        ["Wayback CDX", "Snapshot 2024-11 · migration notice"],
        ["Redirect & crt.sh", "SAN match: authcore.dev"],
        ["Candidate verify", "200 OK · successorUrl saved"],
      ],
    },
    {
      url: "https://studio-k.dev/engine",
      outcomeClass: "is-ok",
      summary: "Restored → https://kinetics.build/engine (91% confidence)",
      steps: [
        ["Health check", "301 → parked-ads-exchange.com"],
        ["Parked detector", "Flagged ad-parked host"],
        ["Archive & HN", "Brand relocation verified"],
        ["Candidate verify", "200 OK · successorUrl saved"],
      ],
    },
    {
      url: "https://notes.ephemeral-lab.org/2021/draft",
      outcomeClass: "is-dead",
      summary: "Marked Permanently Unavailable · No replacement fabricated",
      steps: [
        ["Health check", "NXDOMAIN / host unreachable"],
        ["Wayback CDX", "0 snapshots found"],
        ["Redirect & search", "No forwarding domain or mirror"],
        ["Conservative result", "Permanently Unavailable"],
      ],
    },
  ];

  const caseButtons = Array.from(document.querySelectorAll(".tracer-option[data-case]"));
  const runTraceBtn = document.getElementById("btn-run-trace");
  const engReadout = document.getElementById("engine-readout");
  let selectedCase = 0;
  let traceTimerIds = [];

  function clearTraceTimers() {
    traceTimerIds.forEach((id) => clearTimeout(id));
    traceTimerIds = [];
  }

  function renderTrace(idx, animate) {
    clearTraceTimers();
    selectedCase = idx;
    const tc = TRACE_CASES[idx] || TRACE_CASES[0];
    caseButtons.forEach((b, i) => b.classList.toggle("is-active", i === idx));

    if (!engReadout) return;
    engReadout.classList.remove("is-ok", "is-dead", "is-scanning");
    if (animate && !reducedMotion) {
      engReadout.classList.add("is-scanning");
    } else {
      engReadout.classList.add(tc.outcomeClass);
    }

    engReadout.innerHTML = `
      <div class="trace-target">Target: ${tc.url}</div>
      <div class="trace-step-list">
        ${tc.steps
          .map(
            ([label, detail]) =>
              `<div class="trace-step-row ${animate ? "" : `is-done ${tc.outcomeClass}`}"><span>${label}</span><span>${detail}</span></div>`
          )
          .join("")}
      </div>
      <div class="trace-summary" style="opacity:${animate ? 0.35 : 1};" id="trace-summary">${tc.summary}</div>
    `;

    if (animate && !reducedMotion) {
      const rows = engReadout.querySelectorAll(".trace-step-row");
      const summaryEl = document.getElementById("trace-summary");
      rows.forEach((row, i) => {
        const tid = setTimeout(() => {
          row.classList.add("is-done");
          if (i === rows.length - 1) {
            row.classList.add(tc.outcomeClass);
            engReadout.classList.remove("is-scanning");
            engReadout.classList.add(tc.outcomeClass);
            if (summaryEl) summaryEl.style.opacity = "1";
          }
        }, i * 170);
        traceTimerIds.push(tid);
      });
    }
  }

  caseButtons.forEach((b) => {
    b.addEventListener("click", () => renderTrace(Number(b.dataset.case || 0), true));
  });
  if (runTraceBtn) {
    runTraceBtn.addEventListener("click", () => renderTrace(selectedCase, true));
  }
  renderTrace(0, false);

  /* =========================================================
     4.5. INTERACTIVE WORKFLOW STEPS & FAQ ANIMATED ACCORDION
     ========================================================= */
  const HOW_STEPS_META = [
    { status: "accent", label: "Step 1 · Capture activeTab", badge: "QUEUED" },
    { status: "warn", label: "Step 2 · Sweep 301–308", badge: "REDIRECT" },
    { status: "dead", label: "Step 3 · Query Wayback CDX", badge: "404 TRACE" },
    { status: "ok", label: "Step 4 · Save successorUrl", badge: "200 OK" },
  ];
  const howStepRows = Array.from(document.querySelectorAll("#how-steps .arch-row"));
  const howHud = document.getElementById("how-pipeline-hud");
  const howHudLabel = document.getElementById("how-hud-label");
  const howHudBadge = document.getElementById("how-hud-badge");
  const howPopupFrame = document.getElementById("how-popup-frame");
  let activeHowStep = 0;

  function setHowStep(stepIdx) {
    activeHowStep = stepIdx % HOW_STEPS_META.length;
    const meta = HOW_STEPS_META[activeHowStep];
    howStepRows.forEach((r, i) => r.classList.toggle("is-active", i === activeHowStep));
    if (howHud) howHud.setAttribute("data-status", meta.status);
    if (howPopupFrame) howPopupFrame.setAttribute("data-status", meta.status);
    if (howHudLabel) howHudLabel.textContent = meta.label;
    if (howHudBadge) howHudBadge.textContent = meta.badge;
  }

  howStepRows.forEach((row, i) => {
    row.addEventListener("click", () => setHowStep(i));
    row.addEventListener("mouseenter", () => setHowStep(i));
  });

  if (howStepRows.length > 0 && !reducedMotion) {
    setInterval(() => {
      const secHow = document.getElementById("sec-how");
      if (secHow && Number(secHow.style.zIndex || 0) >= 10) {
        setHowStep(activeHowStep + 1);
      }
    }, 2800);
  }

  // Interactive 2-column FAQ with animated card transition & link-health color shift
  const FAQ_ITEMS = [
    {
      status: "dead",
      badge: "404 · PERMANENTLY UNAVAILABLE",
      title: "Can every broken link be restored?",
      body: "No. If a site vanished without Wayback CDX snapshots, redirects, or verifiable clues, LinkResurrector marks it permanently unavailable rather than fabricating a replacement.",
    },
    {
      status: "warn",
      badge: "301 · UNPACKED SETUP",
      title: "How does installation work after clicking Add to Chrome?",
      body: "Clicking Add to Chrome downloads the verified <code>LinkResurrector-v1.3.0.zip</code> extension package. Because Chrome requires Developer Mode for unpacked builds outside the Chrome Web Store, you unzip the file and load it at <code>chrome://extensions</code>.",
    },
    {
      status: "ok",
      badge: "200 OK · LOCAL-FIRST STORAGE",
      title: "Does the extension send my bookmarks to a server?",
      body: "No. Saved links persist locally in <code>chrome.storage.local</code> inside your browser profile.",
    },
    {
      status: "ok",
      badge: "200 OK · MANIFEST V3",
      title: "Which Chrome versions are supported?",
      body: "Manifest V3 targeting Chrome 102+ and Chromium-based browsers such as Brave.",
    },
  ];

  const faqTabs = Array.from(document.querySelectorAll(".faq-tab[data-faq]"));
  const faqPanel = document.getElementById("faq-panel");
  const faqPanelStatus = document.getElementById("faq-panel-status");
  const faqPanelTitle = document.getElementById("faq-panel-title");
  const faqPanelBody = document.getElementById("faq-panel-body");
  let faqSwitchTimer = 0;

  faqTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const idx = Number(tab.dataset.faq || 0);
      const item = FAQ_ITEMS[idx];
      if (!item || !faqPanel) return;

      faqTabs.forEach((t, i) => {
        const active = i === idx;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });

      clearTimeout(faqSwitchTimer);
      faqPanel.setAttribute("data-status", item.status);

      if (reducedMotion) {
        if (faqPanelStatus) faqPanelStatus.textContent = item.badge;
        if (faqPanelTitle) faqPanelTitle.textContent = item.title;
        if (faqPanelBody) faqPanelBody.innerHTML = item.body;
        return;
      }

      faqPanel.classList.add("is-switching");
      faqSwitchTimer = setTimeout(() => {
        if (faqPanelStatus) faqPanelStatus.textContent = item.badge;
        if (faqPanelTitle) faqPanelTitle.textContent = item.title;
        if (faqPanelBody) faqPanelBody.innerHTML = item.body;
        faqPanel.classList.remove("is-switching");
      }, 150);
    });
  });

  /* =========================================================
     5. SINGLE ADD TO CHROME BUTTON (v1.3.0 ZIP DOWNLOAD)
     ========================================================= */
  const addBtn = document.getElementById("add-to-chrome-btn");
  const feedback = document.getElementById("download-feedback");
  const installGuide = document.getElementById("install-guide");
  const copyExtBtn = document.getElementById("copy-extensions-btn");
  const copyExtStatus = document.getElementById("copy-extensions-status");

  if (addBtn) {
    addBtn.addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = "./downloads/LinkResurrector-v1.3.0.zip";
      a.download = "LinkResurrector-v1.3.0.zip";
      document.body.appendChild(a);
      a.click();
      a.remove();

      if (feedback) {
        feedback.textContent = "Downloading LinkResurrector-v1.3.0.zip...";
        feedback.hidden = false;
      }
      if (installGuide) installGuide.hidden = false;
    });
  }

  if (copyExtBtn) {
    copyExtBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("chrome://extensions");
        if (copyExtStatus) copyExtStatus.textContent = "Copied";
        setTimeout(() => {
          if (copyExtStatus) copyExtStatus.textContent = "Copy";
        }, 1600);
      } catch {
        if (copyExtStatus) copyExtStatus.textContent = "Select";
      }
    });
  }
})();
