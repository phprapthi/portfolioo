(() => {
  const preloader = document.getElementById('preloader');
  const loaderBar = document.getElementById('loader-bar');
  const loaderCount = document.getElementById('loader-count');

  const heroSection = document.getElementById('hero-sequence');
  const helloOverlay = document.getElementById('hello-overlay');
  const imOverlay = document.getElementById('im-overlay');
  const bioOverlay = document.getElementById('bio-overlay');
  const bioLine1El = document.getElementById('bio-line-1');
  const bioLine2El = document.getElementById('bio-line-2');
  const carRig = document.getElementById('car-rig');
  const wheelRear = document.getElementById('wheel-rear');
  const wheelFront = document.getElementById('wheel-front');

  const contactCircle = document.getElementById('contact-circle');
  const contactOverlay = document.getElementById('contact-overlay');
  const contactHeading = document.getElementById('contact-heading');
  const contactCopy = document.getElementById('contact-copy');
  const contactBadge = document.getElementById('contact-badge');
  const contactLinks = document.getElementById('contact-links');
  const contactResume = document.getElementById('contact-resume');
  const contactMeta = document.getElementById('contact-meta');

  const BIO_LINE_1 = 'I build thoughtful web experiences with code,';
  const BIO_LINE_2 = 'creativity, and a little AI magic.';
  const BIO_TOTAL_CHARS = BIO_LINE_1.length + BIO_LINE_2.length;

  const HERO_PART1_LAST = 41; // frames 0..41 (42 frames)
  const HERO_TOTAL_FRAMES = 92; // 42 intro frames + 50 dissolve frames (frames-slide1b/007..056)

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function sampleEdgeColor(img, fallback) {
    try {
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = 4;
      sampleCanvas.height = 4;
      const sCtx = sampleCanvas.getContext('2d');
      sCtx.drawImage(img, 0, 0, 4, 4, 0, 0, 4, 4);
      const [r, g, b] = sCtx.getImageData(1, 1, 1, 1).data;
      return `rgb(${r}, ${g}, ${b})`;
    } catch {
      return fallback;
    }
  }

  /**
   * Creates a sticky scroll-driven frame sequence controller for a canvas section.
   */
  function createScrollSequence({
    sectionEl,
    canvasEl,
    totalFrames,
    framePath,
    defaultBgColor,
    dynamicEdgeBg = false,
    scrollToFrame,
    onFrameLoaded,
    onUpdate,
  }) {
    const ctx = canvasEl.getContext('2d', { alpha: false });
    const frames = new Array(totalFrames);
    const edgeColors = new Array(totalFrames);
    let bgColor = defaultBgColor;
    let targetFrame = 0;
    let currentFrame = 0;
    let lastDrawnIndex = -1;

    function drawContain(img, index) {
      const cw = canvasEl.clientWidth;
      const ch = canvasEl.clientHeight;
      if (!cw || !ch || !img || !img.complete || !img.naturalWidth) return;

      if (dynamicEdgeBg) {
        if (!edgeColors[index]) {
          edgeColors[index] = sampleEdgeColor(img, bgColor);
        }
        bgColor = edgeColors[index];
        sectionEl.style.setProperty('--stage-bg', bgColor);
      }

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, cw, ch);

      const imgRatio = img.naturalWidth / img.naturalHeight;
      const canvasRatio = cw / ch;

      let drawWidth;
      let drawHeight;
      if (canvasRatio > imgRatio) {
        drawHeight = ch;
        drawWidth = ch * imgRatio;
      } else {
        drawWidth = cw;
        drawHeight = cw / imgRatio;
      }

      const offsetX = (cw - drawWidth) * 0.5;
      const offsetY = (ch - drawHeight) * 0.5;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    }

    function renderFrame(index) {
      const clamped = Math.max(0, Math.min(totalFrames - 1, index));
      if (clamped === lastDrawnIndex) return;
      const img = frames[clamped];
      if (img && img.complete && img.naturalWidth > 0) {
        drawContain(img, clamped);
        lastDrawnIndex = clamped;
      }
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvasEl.clientWidth;
      const height = canvasEl.clientHeight;
      if (!width || !height) return;

      canvasEl.width = Math.round(width * dpr);
      canvasEl.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastDrawnIndex = -1;
      renderFrame(Math.round(currentFrame));
    }

    function syncScroll() {
      const rect = sectionEl.getBoundingClientRect();
      const scrollable = sectionEl.offsetHeight - window.innerHeight;
      if (scrollable <= 0) {
        targetFrame = 0;
        return;
      }
      const scrolled = Math.max(0, Math.min(scrollable, -rect.top));
      if (scrollToFrame) {
        targetFrame = scrollToFrame(scrolled, scrollable);
      } else {
        targetFrame = (scrolled / scrollable) * (totalFrames - 1);
      }
    }

    function setDirectFrame(frameFloat) {
      const clamped = Math.max(0, Math.min(totalFrames - 1, frameFloat));
      targetFrame = clamped;
      currentFrame = clamped;
    }

    function getCurrentFrame() {
      return currentFrame;
    }

    function step(snapDirectly = false) {
      if (snapDirectly) {
        currentFrame = targetFrame;
      } else {
        const diff = targetFrame - currentFrame;
        if (Math.abs(diff) > 0.004) {
          currentFrame += diff * 0.18;
        } else {
          currentFrame = targetFrame;
        }
      }

      renderFrame(Math.round(currentFrame));
      if (onUpdate) {
        onUpdate(currentFrame);
      }
    }

    function preload() {
      for (let i = 0; i < totalFrames; i++) {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (i === 0) {
            bgColor = sampleEdgeColor(img, defaultBgColor);
            edgeColors[0] = bgColor;
            sectionEl.style.setProperty('--stage-bg', bgColor);
            resize();
            renderFrame(0);
          }
          if (onFrameLoaded) onFrameLoaded(i, true);
        };
        img.onerror = () => {
          if (onFrameLoaded) onFrameLoaded(i, false);
        };
        img.src = framePath(i);
        frames[i] = img;
      }
    }

    return { resize, syncScroll, setDirectFrame, getCurrentFrame, step, preload };
  }

  function getHeroScrollBounds() {
    const scrollable = Math.max(0, heroSection.offsetHeight - window.innerHeight);
    const part1EndY = Math.min(scrollable * 0.25, window.innerHeight * 0.65);
    return { scrollable, part1EndY };
  }

  function heroScrollToFrame(scrolled, scrollable) {
    const part1EndY = Math.min(scrollable * 0.25, window.innerHeight * 0.65);
    if (scrolled <= part1EndY) {
      const t = part1EndY > 0 ? scrolled / part1EndY : 0;
      return t * HERO_PART1_LAST;
    }
    const part2Span = Math.max(1, scrollable - part1EndY);
    const t2 = (scrolled - part1EndY) / part2Span;
    return HERO_PART1_LAST + t2 * (HERO_TOTAL_FRAMES - 1 - HERO_PART1_LAST);
  }

  function updateHeroOverlays(frameFloat) {
    const helloFade = 1 - smoothstep(0.3, 8.5, frameFloat);
    const helloLift = (1 - helloFade) * -28;
    const helloScale = 0.96 + 0.04 * helloFade;
    helloOverlay.style.opacity = helloFade.toFixed(4);
    helloOverlay.style.transform = `translate(-50%, calc(-50% + ${helloLift.toFixed(1)}px)) scale(${helloScale.toFixed(4)})`;

    // Fade "I'M" in as PRAPTHI settles (17.5..21.5), then fade out smoothly as Part 2 dissolve starts (41.2..43.2)
    const imIn = smoothstep(17.5, 21.5, frameFloat);
    const imOut = 1 - smoothstep(41.2, 43.2, frameFloat);
    const imOpacity = imIn * imOut;
    const imDrop = (1 - imIn) * 14;
    imOverlay.style.opacity = imOpacity.toFixed(4);
    imOverlay.style.transform = `translateY(${imDrop.toFixed(1)}px)`;

    // Car drives left -> right across Part 1 (frames 0.5..40)
    const carT = Math.max(0, Math.min(1, (frameFloat - 0.5) / 39.5));
    const startXPct = -108;
    const endXPct = 460;
    const xPct = startXPct + (endXPct - startXPct) * carT;
    carRig.style.transform = `translate3d(${xPct.toFixed(2)}%, 0, 0)`;

    const wheelDeg = ((xPct - startXPct) / 66) * 360;
    const rot = `rotate(${wheelDeg.toFixed(1)}deg)`;
    wheelRear.style.transform = rot;
    wheelFront.style.transform = rot;

    // Bio typewriter completes across frames 33.0..40.8, then fades out cleanly as Part 2 dissolve begins
    const bioProgress = Math.max(0, Math.min(1, (frameFloat - 33.0) / 7.8));
    const bioOut = 1 - smoothstep(41.2, 43.2, frameFloat);
    const charCount = Math.round(bioProgress * BIO_TOTAL_CHARS);
    bioOverlay.style.opacity = charCount > 0 ? bioOut.toFixed(4) : '0';
    bioLine1El.textContent = BIO_LINE_1.slice(0, Math.min(charCount, BIO_LINE_1.length));
    bioLine2El.textContent =
      charCount > BIO_LINE_1.length
        ? BIO_LINE_2.slice(0, charCount - BIO_LINE_1.length)
        : '';
  }

  let heroPart1Loaded = 0;
  const heroSequence = createScrollSequence({
    sectionEl: heroSection,
    canvasEl: document.getElementById('sequence-canvas'),
    totalFrames: HERO_TOTAL_FRAMES,
    framePath: (i) => {
      if (i <= HERO_PART1_LAST) {
        return `frames/ezgif-frame-${String(i + 1).padStart(3, '0')}.jpg?v=6`;
      }
      // Map frames 42..91 -> frames-slide1b/ezgif-frame-007..056
      return `frames-slide1b/ezgif-frame-${String(i - 35).padStart(3, '0')}.jpg?v=2`;
    },
    defaultBgColor: '#f4efe4',
    dynamicEdgeBg: true,
    scrollToFrame: heroScrollToFrame,
    onFrameLoaded: (idx) => {
      if (idx <= HERO_PART1_LAST) {
        heroPart1Loaded += 1;
        const total = HERO_PART1_LAST + 1;
        const pct = (heroPart1Loaded / total) * 100;
        loaderBar.style.width = `${pct}%`;
        loaderCount.textContent = `[ LOADING ${pad2(heroPart1Loaded)} / ${total} ]`;
        if (heroPart1Loaded === total) {
          setTimeout(() => {
            preloader.classList.add('is-hidden');
          }, 180);
        }
      }
    },
    onUpdate: updateHeroOverlays,
  });

  function updateAboutOverlays(frameFloat) {
    // Contact section corresponds to frames 165..220 (frames-slide3/001..056)
    // Crisp vector circle & headline appear seamlessly as 360p animated intro settles (frames 176..182)
    const circleP = smoothstep(175.5, 180.5, frameFloat);
    const headingP = smoothstep(176.5, 183.0, frameFloat);
    const copyP = smoothstep(183, 192, frameFloat);
    const badgeP = smoothstep(192, 199, frameFloat);
    const linksP = smoothstep(198, 206, frameFloat);
    const resumeP = smoothstep(205, 213, frameFloat);
    const metaP = smoothstep(186, 198, frameFloat);

    contactCircle.style.opacity = circleP.toFixed(4);
    contactCircle.style.transform = `scale(${(0.94 + 0.06 * circleP).toFixed(4)})`;

    contactOverlay.style.opacity = headingP > 0.01 ? '1' : '0';
    contactOverlay.classList.toggle('is-active', copyP > 0.3);

    contactHeading.style.opacity = headingP.toFixed(4);
    contactHeading.style.transform = `translateY(${((1 - headingP) * 10).toFixed(1)}px)`;

    contactCopy.style.opacity = copyP.toFixed(4);
    contactCopy.style.transform = `translateY(${((1 - copyP) * 10).toFixed(1)}px)`;

    contactBadge.style.opacity = badgeP.toFixed(4);
    contactBadge.style.transform = `translateY(${((1 - badgeP) * 10).toFixed(1)}px)`;

    contactLinks.style.opacity = linksP.toFixed(4);
    contactLinks.style.transform = `translateY(${((1 - linksP) * 10).toFixed(1)}px)`;

    contactResume.style.opacity = resumeP.toFixed(4);
    contactResume.style.transform = `translateY(${((1 - resumeP) * 10).toFixed(1)}px)`;

    contactMeta.style.opacity = metaP.toFixed(4);
  }

  const aboutSequence = createScrollSequence({
    sectionEl: document.getElementById('about-sequence'),
    canvasEl: document.getElementById('about-canvas'),
    totalFrames: 221,
    framePath: (i) => {
      if (i < 56) {
        return `frames-slide2/ezgif-frame-${String(i + 1).padStart(3, '0')}.jpg?v=4`;
      }
      if (i < 111) {
        return `frames-slide2b/ezgif-frame-${String(i - 54).padStart(3, '0')}.jpg?v=2`;
      }
      if (i < 166) {
        return `frames-slide2c/ezgif-frame-${String(i - 109).padStart(3, '0')}.jpg?v=2`;
      }
      return `frames-slide3/ezgif-frame-${String(i - 164).padStart(3, '0')}.jpg?v=4`;
    },
    defaultBgColor: '#080806',
    onUpdate: updateAboutOverlays,
  });

  // Single-scroll Hero Part 1 playback:
  // Scrolling down once at HELLO. plays frames 1 -> 42 one by one until the completed Hero.
  // Scrolling further down inside the same Hero slide plays the liquid dissolve (frames-slide1b) into Slide 2.
  let heroAnimState = null;
  let heroPart1Done = false;
  let touchStartY = null;

  function startHeroAutoPlay(direction) {
    const fromFrame = heroSequence.getCurrentFrame();
    const targetEnd = direction === 1 ? HERO_PART1_LAST : 0;
    const distanceRatio = Math.abs(targetEnd - fromFrame) / HERO_PART1_LAST;
    if (distanceRatio < 0.005) {
      heroPart1Done = direction === 1;
      return;
    }
    const baseDuration = direction === 1 ? 1500 : 950;
    heroAnimState = {
      direction,
      startTime: performance.now(),
      startFrame: fromFrame,
      targetFrame: targetEnd,
      durationMs: Math.max(220, baseDuration * distanceRatio),
    };
  }

  function handleScroll() {
    if (!heroAnimState) {
      heroSequence.syncScroll();
      const { part1EndY } = getHeroScrollBounds();
      heroPart1Done = window.scrollY >= part1EndY - 2;
    }
    aboutSequence.syncScroll();
  }

  function handleResize() {
    heroSequence.resize();
    aboutSequence.resize();
  }

  window.addEventListener(
    'wheel',
    (e) => {
      const { part1EndY } = getHeroScrollBounds();
      const y = window.scrollY;

      if (heroAnimState) {
        if (heroAnimState.direction === 1 && e.deltaY < -8) {
          e.preventDefault();
          startHeroAutoPlay(-1);
        } else {
          e.preventDefault();
        }
        return;
      }

      // At HELLO. (before Part 1 finishes): one scroll down plays frames 1 -> 42 one by one
      if (e.deltaY > 0 && y < part1EndY - 2 && !heroPart1Done) {
        e.preventDefault();
        startHeroAutoPlay(1);
        return;
      }

      // At completed Part 1 Hero (before Part 2 dissolve): scrolling up rewinds smoothly back to HELLO.
      if (e.deltaY < 0 && y <= part1EndY + 4 && y > 1) {
        e.preventDefault();
        startHeroAutoPlay(-1);
      }
    },
    { passive: false }
  );

  window.addEventListener(
    'touchstart',
    (e) => {
      touchStartY = e.touches && e.touches.length ? e.touches[0].clientY : null;
    },
    { passive: true }
  );

  window.addEventListener(
    'touchmove',
    (e) => {
      if (touchStartY === null || !e.touches || !e.touches.length) return;
      const currentY = e.touches[0].clientY;
      const deltaY = touchStartY - currentY;
      const { part1EndY } = getHeroScrollBounds();
      const y = window.scrollY;

      if (heroAnimState) {
        e.preventDefault();
        return;
      }

      if (deltaY > 10 && y < part1EndY - 2 && !heroPart1Done) {
        e.preventDefault();
        touchStartY = null;
        startHeroAutoPlay(1);
      } else if (deltaY < -10 && y <= part1EndY + 4 && y > 1) {
        e.preventDefault();
        touchStartY = null;
        startHeroAutoPlay(-1);
      }
    },
    { passive: false }
  );

  window.addEventListener('keydown', (e) => {
    const { part1EndY } = getHeroScrollBounds();
    const y = window.scrollY;
    if ((e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') && y < part1EndY - 2 && !heroPart1Done) {
      e.preventDefault();
      if (!heroAnimState) startHeroAutoPlay(1);
    } else if ((e.key === 'ArrowUp' || e.key === 'PageUp') && y <= part1EndY + 4 && y > 1) {
      e.preventDefault();
      if (!heroAnimState) startHeroAutoPlay(-1);
    }
  });

  function tick(now) {
    if (heroAnimState) {
      const elapsed = now - heroAnimState.startTime;
      const t = Math.max(0, Math.min(1, elapsed / heroAnimState.durationMs));
      const frameNow =
        heroAnimState.startFrame + (heroAnimState.targetFrame - heroAnimState.startFrame) * t;
      heroSequence.setDirectFrame(frameNow);
      heroSequence.step(true);

      const { part1EndY } = getHeroScrollBounds();
      const scrollProgress = frameNow / HERO_PART1_LAST;
      window.scrollTo({ top: scrollProgress * part1EndY, behavior: 'instant' });

      if (t >= 1) {
        heroPart1Done = heroAnimState.direction === 1;
        heroAnimState = null;
      }
    } else {
      heroSequence.step(false);
    }

    aboutSequence.step(false);
    requestAnimationFrame(tick);
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('resize', handleResize);

  handleResize();
  heroSequence.preload();
  aboutSequence.preload();
  handleScroll();
  requestAnimationFrame(tick);
})();
