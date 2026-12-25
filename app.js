// Client-side gift lock only; this is not backend security.
// HIER ANPASSEN: Geschenk, Kennenlerndatum und eure Zahlen.
const GIFT = { recipient: "Sofia", sender: "Duc" };
const ACCESS_CODES = new Set(["5201314", "161210"]);
const CHRISTMAS_YEAR = 2026;
const CHRISTMAS_AT = new Date(CHRISTMAS_YEAR, 11, 24, 0, 0, 0);
const KNOWN_SINCE = new Date("2026-11-04T00:00:00");
const CALL_HOURS = 120;
const UNLOCK_STORAGE_KEY = "sofia-ascii-gift-unlocked";
const ROMANIAN_FEATURED_PHRASE = "Te iubesc";
const ROMANIAN_FEATURED_SUBPHRASE = "Mulțumesc că exiști";
const MUSIC_PAUSE_MS = 5000;
const QUIET_MUSIC_VOLUME = 0.35;

// HIER ANPASSEN: Bildpfade, Datum und Bildunterschrift.
const MEMORIES = [
  { date: "08. November 2026", title: "Ein Tag zum Festhalten", text: "Weißt du noch? Einer dieser Momente, die einfach bleiben.", image: "bilder/erinnerung-01.webp" },
  { date: "08. November 2026", title: "Ein Tag zum Festhalten", text: "Weißt du noch? Einer dieser Momente, die einfach bleiben.", image: "bilder/erinnerung-02.webp" },
  { date: "08. November 2026", title: "Ein Tag zum Festhalten", text: "Weißt du noch? Einer dieser Momente, die einfach bleiben.", image: "bilder/erinnerung-03.webp" },
  { date: "08. Dezember 2026", title: "Unser kleines Abenteuer", text: "Ein bisschen spontan, ganz viel wir, und genau deshalb so schön.", image: "bilder/erinnerung-04.webp" },
  { date: "22. Dezember 2026", title: "Unser kleines Abenteuer", text: "Ein bisschen spontan, ganz viel wir, und genau deshalb so schön.", image: "bilder/erinnerung-05.webp" },
  { date: "05. November 2026", title: "Unser kleines Abenteuer", text: "Ein bisschen spontan, ganz viel wir, und genau deshalb so schön.", image: "bilder/erinnerung-06.webp" },
  { date: "05. November 2026", title: "Unser kleines Abenteuer", text: "Ein bisschen spontan, ganz viel wir, und genau deshalb so schön.", image: "bilder/erinnerung-07.webp" },
  { date: "05. November 2026", title: "Unser kleines Abenteuer", text: "Ein bisschen spontan, ganz viel wir, und genau deshalb so schön.", image: "bilder/erinnerung-08.webp" }
];

const page = document.querySelector(".page");
const lockScreen = document.querySelector("#gift-lock");
const lockInner = document.querySelector("#lock-inner");
const lockInput = document.querySelector("#access-code");
const lockError = document.querySelector("#lock-error");
const countdownOpen = document.querySelector("#countdown-open");
const footerGreeting = document.querySelector(".footer-greeting");
const backgroundMusic = document.querySelector("#background-music");
const loadingMusic = document.querySelector("#loading-music");
const musicVolumeToggle = document.querySelector("#music-volume-toggle");
const musicVolumeIcon = musicVolumeToggle.querySelector(".music-volume-icon");
const musicVolumeLabel = musicVolumeToggle.querySelector(".music-volume-label");
const bloomTransition = document.querySelector("#bloom-transition");
const bloomCanvas = document.querySelector("#bloom-canvas");
let countdownTimer;
let musicRestartTimer = null;
let musicRestartDeadline = 0;
let hiddenRestartRemaining = null;
let musicStartPromise = null;
let musicRequestId = 0;
let loadingMusicStartPromise = null;
let loadingMusicRequestId = 0;
let musicIsQuiet = false;
let musicPausedForVisibility = false;
let musicWasPlayingWhenHidden = false;
let experienceStarted = false;
let unlocked = false;
let footerGreetingClicks = 0;
let activeArtworks = [];
let flowerArtwork = null;
let artworkAnimations = [];
let artworkFrame = 0;

document.title = `Für ${GIFT.recipient} | ein Weihnachtsbrief`;
document.querySelector(".lock-index").textContent = `Ein Weihnachtsbrief für ${GIFT.recipient}`;
document.querySelector("#closing-title").setAttribute("aria-label", `Auf viele weitere Stunden, Gespräche und Erinnerungen, ${GIFT.recipient}.`);
document.querySelector("[data-sender]").textContent = GIFT.sender;
document.querySelector("[data-recipient-name]").textContent = GIFT.recipient;
document.querySelector("[data-recipient]").textContent = `liebe ${GIFT.recipient}.`;
document.querySelector("[data-christmas-year]").textContent = String(CHRISTMAS_YEAR);
document.querySelector(".profile-caption").textContent = "Frohe Weihnachten";
backgroundMusic.loop = false;
loadingMusic.loop = true;

function updateMusicVolumeControl() {
  musicVolumeIcon.textContent = musicIsQuiet ? "♫+" : "♫−";
  musicVolumeLabel.textContent = musicIsQuiet ? "Lauter" : "Leiser";
  musicVolumeToggle.setAttribute("aria-label", musicIsQuiet ? "Musik lauter stellen" : "Musik leiser stellen");
  musicVolumeToggle.title = musicIsQuiet ? "Musik lauter stellen" : "Musik leiser stellen";
}

function isMainExperienceVisible() {
  return unlocked && lockScreen.hidden && bloomTransition.hidden && !page.inert;
}

musicVolumeToggle.addEventListener("click", () => {
  setMusicVolume(!musicIsQuiet);
  if (!unlocked && !lockScreen.hidden) void startLoadingMusic();
});

function setMusicVolume(quiet) {
  musicIsQuiet = quiet;
  const volume = musicIsQuiet ? QUIET_MUSIC_VOLUME : 1;
  loadingMusic.volume = volume;
  backgroundMusic.volume = volume;
  updateMusicVolumeControl();
}

function reportMusicPlaybackError(message, error) {
  if (error.name === "NotAllowedError") {
    console.info(`${message} Der Browser startet Audio erst nach einer Interaktion.`);
  } else if (error.name !== "AbortError") {
    console.error(message, error);
  }
}

function startLoadingMusic() {
  if (isMainExperienceVisible() || !loadingMusic.paused || loadingMusicStartPromise) return loadingMusicStartPromise;

  const requestId = ++loadingMusicRequestId;
  loadingMusicStartPromise = (async () => {
    try {
      await loadingMusic.play();
    } catch (error) {
      if (requestId === loadingMusicRequestId) {
        reportMusicPlaybackError("Die Musik im Loading-Screen konnte nicht gestartet werden.", error);
      }
    } finally {
      if (requestId === loadingMusicRequestId) loadingMusicStartPromise = null;
    }
  })();
  return loadingMusicStartPromise;
}

function stopLoadingMusic() {
  loadingMusicRequestId += 1;
  loadingMusicStartPromise = null;
  loadingMusic.pause();
  loadingMusic.currentTime = 0;
}

function startMusic() {
  if (!isMainExperienceVisible()) return Promise.resolve();
  window.clearTimeout(musicRestartTimer);
  musicRestartTimer = null;
  musicRestartDeadline = 0;
  hiddenRestartRemaining = null;
  if (musicStartPromise) return musicStartPromise;

  const requestId = ++musicRequestId;
  musicStartPromise = (async () => {
    try {
      await backgroundMusic.play();
    } catch (error) {
      reportMusicPlaybackError("Die Hintergrundmusik konnte nicht gestartet werden.", error);
    } finally {
      if (requestId === musicRequestId) musicStartPromise = null;
    }
  })();
  return musicStartPromise;
}

function scheduleMusicRestart(delay = MUSIC_PAUSE_MS) {
  window.clearTimeout(musicRestartTimer);
  musicRestartDeadline = Date.now() + delay;
  musicRestartTimer = window.setTimeout(() => {
    musicRestartTimer = null;
    musicRestartDeadline = 0;
    if (!isMainExperienceVisible() || !backgroundMusic.paused) return;
    if (document.visibilityState !== "visible") {
      musicWasPlayingWhenHidden = true;
      hiddenRestartRemaining = 0;
      return;
    }
    void startMusic();
  }, delay);
}

backgroundMusic.addEventListener("ended", () => {
  if (!isMainExperienceVisible()) return;
  scheduleMusicRestart();
});

const statDefinitions = [
  { label: "Stunden gecallt", counter: "calls", note: "und keine davon verschwendet" },
  { label: "Seit wir uns kennen", elapsed: true, note: "und jeder Tag ist ein Geschenk" },
  { label: "Gemeinsame Lacher", counter: "infinity", note: "unmöglich zu zählen" },
  { label: "Lieblingsmomente", counter: "infinity", note: "und es kommen noch mehr" }
];

const statsGrid = document.querySelector("#stats-grid");
statDefinitions.forEach((stat) => {
  const row = document.createElement("article");
  row.className = "stat reveal";
  const label = document.createElement("span");
  label.className = "stat-label";
  label.textContent = stat.label;
  const value = document.createElement("span");
  value.className = stat.elapsed ? "stat-value elapsed" : "stat-value";
  if (stat.elapsed) {
    value.dataset.elapsed = "";
    ["Tage", "Std", "Min", "Sek"].forEach((unit, index, units) => {
      const piece = document.createElement("span");
      piece.className = "elapsed-unit";
      piece.dataset.elapsedUnit = unit;
      piece.append(document.createTextNode("00 "));
      const suffix = document.createElement("small");
      suffix.textContent = unit;
      piece.append(suffix);
      value.append(piece);
      if (index < units.length - 1) {
        const divider = document.createElement("span");
        divider.className = "elapsed-separator";
        divider.textContent = "·";
        value.append(divider);
      }
    });
  } else if (stat.counter === "infinity") {
    value.dataset.infinityCounter = "";
    value.textContent = "0";
  } else {
    value.dataset.callCounter = "";
    value.textContent = "0";
  }
  const note = document.createElement("span");
  note.className = "stat-note";
  note.textContent = stat.note;
  row.append(label, value, note);
  statsGrid.append(row);
});

function updateKnownDuration() {
  const secondsKnown = Math.max(0, Math.floor((Date.now() - KNOWN_SINCE.getTime()) / 1000));
  const values = {
    Tage: Math.floor(secondsKnown / 86400),
    Std: Math.floor((secondsKnown % 86400) / 3600),
    Min: Math.floor((secondsKnown % 3600) / 60),
    Sek: secondsKnown % 60
  };
  document.querySelectorAll("[data-elapsed-unit]").forEach((element) => {
    element.firstChild.textContent = `${String(values[element.dataset.elapsedUnit]).padStart(2, "0")} `;
  });
}
updateKnownDuration();
window.setInterval(updateKnownDuration, 1000);

function updateCountdown() {
  const totalSeconds = Math.max(0, Math.floor((CHRISTMAS_AT.getTime() - Date.now()) / 1000));
  const values = {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60
  };
  Object.entries(values).forEach(([unit, value]) => {
    lockScreen.querySelector(`[data-countdown="${unit}"]`).textContent = String(value).padStart(2, "0");
  });
  const christmasHasArrived = totalSeconds === 0;
  document.querySelector("#lock-form").hidden = christmasHasArrived;
  countdownOpen.hidden = !christmasHasArrived;
  if (christmasHasArrived) {
    window.clearInterval(countdownTimer);
    if (unlocked && lockScreen.hidden) maybeStartMusic();
  }
}

function setPageInert(value) {
  page.inert = value;
}

function maybeStartMusic() {
  if (document.visibilityState === "visible" && isMainExperienceVisible() && backgroundMusic.paused && musicRestartTimer === null) {
    startMusic();
  }
}

function retryMusicAfterGesture() {
  if (document.visibilityState !== "visible") return;
  if (!isMainExperienceVisible()) {
    void startLoadingMusic();
    return;
  }
  if (unlocked && lockScreen.hidden && backgroundMusic.paused && musicRestartTimer === null) {
    startMusic();
  }
}

function pauseMusicWhenAway() {
  if (musicPausedForVisibility) return;
  musicPausedForVisibility = true;

  const loadingIsActive = !isMainExperienceVisible() || !loadingMusic.paused || Boolean(loadingMusicStartPromise);
  const activeMusic = loadingIsActive ? loadingMusic : backgroundMusic;
  musicWasPlayingWhenHidden ||= !activeMusic.paused || Boolean(loadingIsActive ? loadingMusicStartPromise : musicStartPromise);

  if (musicRestartTimer !== null) {
    hiddenRestartRemaining = Math.max(0, musicRestartDeadline - Date.now());
    musicWasPlayingWhenHidden = true;
    window.clearTimeout(musicRestartTimer);
    musicRestartTimer = null;
    musicRestartDeadline = 0;
  }
  if (loadingMusicStartPromise) {
    loadingMusicRequestId += 1;
    loadingMusicStartPromise = null;
  }
  if (musicStartPromise) {
    musicRequestId += 1;
    musicStartPromise = null;
  }
  loadingMusic.pause();
  backgroundMusic.pause();
}

function resumeMusicWhenBack() {
  if (document.visibilityState !== "visible" || !musicPausedForVisibility) return;
  musicPausedForVisibility = false;
  if (!musicWasPlayingWhenHidden) {
    hiddenRestartRemaining = null;
    return;
  }
  musicWasPlayingWhenHidden = false;

  if (isMainExperienceVisible()) {
    if (hiddenRestartRemaining !== null) {
      const delay = hiddenRestartRemaining;
      hiddenRestartRemaining = null;
      scheduleMusicRestart(delay);
    } else {
      void startMusic();
    }
  } else {
    hiddenRestartRemaining = null;
    void startLoadingMusic();
  }
}

function startMusicForVisiblePage() {
  if (document.visibilityState !== "visible") return;
  resumeMusicWhenBack();
  if (isMainExperienceVisible()) maybeStartMusic();
  else void startLoadingMusic();
}

document.addEventListener("pointerdown", retryMusicAfterGesture, { passive: true });
document.addEventListener("keydown", retryMusicAfterGesture);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") startMusicForVisiblePage();
  else pauseMusicWhenAway();
});
window.addEventListener("pagehide", pauseMusicWhenAway);
window.addEventListener("pageshow", startMusicForVisiblePage);

function playBloomTransition() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();

  bloomTransition.hidden = false;
  bloomTransition.classList.remove("is-active", "is-leaving");
  void bloomTransition.offsetWidth;
  const artwork = window.AsciiArt.createAsciiArt(bloomCanvas, {
    kind: "daisies",
    seed: `${GIFT.recipient}-bloom-transition`,
    density: 1,
    palette: {
      stem: "#668260",
      leaf: "#8ca778",
      petal: "#d45691",
      petalLight: "#f2a9c8",
      berry: "#9b3970",
      purplePetal: "#8760b3",
      purplePetalLight: "#c5a5e8",
      purpleBerry: "#5e4285",
      sparkle: "#e5bd69"
    }
  });
  artwork.render(0);
  bloomTransition.classList.add("is-active");

  return new Promise((resolve) => {
    const finish = () => {
      bloomTransition.classList.add("is-leaving");
      window.setTimeout(() => {
        artwork.destroy();
        bloomTransition.hidden = true;
        bloomTransition.classList.remove("is-active", "is-leaving");
        resolve();
      }, 600);
    };

    if (window.gsap) {
      const state = { progress: 0 };
      gsap.to(state, {
        progress: 1,
        duration: 2.6,
        ease: "sine.inOut",
        onUpdate: () => artwork.render(state.progress),
        onComplete: finish
      });
      return;
    }

    const startedAt = performance.now();
    const tick = (now) => {
      const linear = Math.min(1, (now - startedAt) / 2600);
      artwork.render(linear * linear * (3 - 2 * linear));
      if (linear < 1) window.requestAnimationFrame(tick);
      else finish();
    };
    window.requestAnimationFrame(tick);
  });
}

function unlockGift() {
  if (unlocked) return;
  unlocked = true;
  window.sessionStorage.setItem(UNLOCK_STORAGE_KEY, "true");
  const bloomFinished = playBloomTransition();
  lockScreen.classList.add("is-leaving");
  const finish = () => {
    lockScreen.hidden = true;
    lockScreen.setAttribute("aria-hidden", "true");
    startExperience();
    bloomFinished.then(() => {
      setPageInert(false);
      document.body.classList.remove("is-locked");
      if (window.ScrollTrigger) ScrollTrigger.refresh();
      stopLoadingMusic();
      maybeStartMusic();
      updateMusicVolumeControl();
    });
  };
  if (window.gsap && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    gsap.to(lockInner, { opacity: 0, y: -10, duration: .45, ease: "expo.out" });
    window.setTimeout(finish, 620);
  } else {
    window.setTimeout(finish, 560);
  }
}

function returnToLoadingScreen() {
  if (!unlocked) return;

  unlocked = false;
  window.clearTimeout(musicRestartTimer);
  musicRestartTimer = null;
  musicRestartDeadline = 0;
  hiddenRestartRemaining = null;
  musicRequestId += 1;
  musicStartPromise = null;
  backgroundMusic.pause();
  backgroundMusic.currentTime = 0;
  window.sessionStorage.removeItem(UNLOCK_STORAGE_KEY);
  if (window.gsap) window.gsap.killTweensOf(lockInner);

  if (window.lenis) window.lenis.scrollTo(0, { immediate: true });
  else window.scrollTo(0, 0);

  setPageInert(true);
  document.body.classList.add("is-locked");
  lockScreen.hidden = false;
  lockScreen.setAttribute("aria-hidden", "false");
  lockScreen.classList.remove("is-leaving");
  updateMusicVolumeControl();
  if (document.visibilityState === "visible") void startLoadingMusic();
  lockInner.classList.remove("is-shaking");
  lockInner.style.removeProperty("opacity");
  lockInner.style.removeProperty("transform");
  lockInput.value = "";
  lockError.textContent = "";
  lockInput.focus();
}

document.querySelector("#lock-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (ACCESS_CODES.has(lockInput.value.trim())) {
    lockError.textContent = "";
    unlockGift();
    return;
  }
  lockError.textContent = "Der Code stimmt noch nicht.";
  lockInner.classList.remove("is-shaking");
  void lockInner.offsetWidth;
  lockInner.classList.add("is-shaking");
  lockInput.select();
});

countdownOpen.addEventListener("click", unlockGift);
footerGreeting.addEventListener("click", () => {
  footerGreetingClicks += 1;
  if (footerGreetingClicks === 3) {
    footerGreetingClicks = 0;
    returnToLoadingScreen();
  }
});

countdownTimer = window.setInterval(updateCountdown, 1000);
updateCountdown();

const savedUnlock = window.sessionStorage.getItem(UNLOCK_STORAGE_KEY) === "true";
if (savedUnlock) {
  unlocked = true;
  lockScreen.hidden = true;
  lockScreen.setAttribute("aria-hidden", "true");
  maybeStartMusic();
  updateMusicVolumeControl();
} else {
  document.body.classList.add("is-locked");
  setPageInert(true);
  lockInput.focus();
  void startLoadingMusic();
}

const memorySlides = document.querySelector("#memory-slides");
MEMORIES.forEach((memory, index) => {
  const slide = document.createElement("article");
  slide.className = `memory-slide${index === 0 ? " is-active" : ""}`;
  slide.setAttribute("aria-roledescription", "Folie");
  slide.setAttribute("aria-label", `Bild ${index + 1} von ${MEMORIES.length}`);

  const imageFrame = document.createElement("div");
  imageFrame.className = "memory-image";
  const placeholder = document.createElement("div");
  placeholder.className = "photo-placeholder";
  const placeholderTitle = document.createElement("strong");
  placeholderTitle.textContent = memory.title;
  placeholder.append(placeholderTitle, document.createTextNode(memory.image));
  const photo = document.createElement("img");
  photo.alt = `Erinnerungsfoto ${index + 1}: ${memory.title}, ${memory.date}`;
  photo.loading = index === 0 ? "eager" : "lazy";
  photo.decoding = "async";
  photo.hidden = true;
  imageFrame.append(placeholder, photo);
  const copy = document.createElement("div");
  copy.className = "memory-copy";
  const date = document.createElement("span");
  date.className = "micro";
  date.textContent = `ERINNERUNG ${String(index + 1).padStart(2, "0")} · ${memory.date}`;
  const title = document.createElement("h3");
  title.textContent = memory.title;
  const text = document.createElement("p");
  text.textContent = memory.text;
  copy.append(date, title, text);
  slide.append(imageFrame, copy);
  memorySlides.append(slide);

  photo.addEventListener("load", () => {
    photo.hidden = false;
    placeholder.hidden = true;
  });
  photo.addEventListener("error", () => {
    photo.hidden = true;
  });
  photo.src = memory.image;
});

const slides = [...document.querySelectorAll(".memory-slide")];
const dots = document.querySelector(".slider-dots");
const slideCount = document.querySelector(".slide-count");
let activeSlide = 0;

function showSlide(index) {
  activeSlide = (index + slides.length) % slides.length;
  slides[activeSlide].querySelector("img").loading = "eager";
  slides.forEach((slide, slideIndex) => {
    slide.classList.toggle("is-active", slideIndex === activeSlide);
    slide.setAttribute("aria-hidden", String(slideIndex !== activeSlide));
  });
  [...dots.children].forEach((dot, dotIndex) => {
    dot.setAttribute("aria-current", String(dotIndex === activeSlide));
  });
  slideCount.textContent = `${String(activeSlide + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
}

slides.forEach((slide, index) => {
  const dot = document.createElement("button");
  dot.className = "slider-dot";
  dot.type = "button";
  dot.setAttribute("aria-label", `Bild ${index + 1}: ${MEMORIES[index].title}`);
  dot.addEventListener("click", () => showSlide(index));
  dots.append(dot);
});
document.querySelectorAll(".slider-arrow").forEach((button) => {
  button.addEventListener("click", () => showSlide(activeSlide + Number(button.dataset.direction)));
});
showSlide(0);

const slider = document.querySelector(".memory-slider");
let pointerStart = null;
slider.addEventListener("pointerdown", (event) => {
  if (event.target.closest("button")) return;
  pointerStart = event.clientX;
  slider.setPointerCapture(event.pointerId);
});
slider.addEventListener("pointerup", (event) => {
  if (pointerStart === null) return;
  const distance = event.clientX - pointerStart;
  if (Math.abs(distance) > 45) showSlide(activeSlide + (distance < 0 ? 1 : -1));
  pointerStart = null;
});
slider.addEventListener("pointercancel", () => { pointerStart = null; });

function animateArtwork(artworks, reduceMotion) {
  artworkAnimations.forEach((animation) => animation.kill());
  artworkAnimations = [];
  if (artworkFrame) window.cancelAnimationFrame(artworkFrame);
  artworkFrame = 0;

  if (reduceMotion) {
    artworks.forEach((artwork) => artwork.render(1));
    return;
  }

  const ambientArtworks = artworks.filter((artwork) => artwork !== flowerArtwork);
  flowerArtwork?.render(0);
  ambientArtworks.forEach((artwork) => artwork.render(0));

  if (window.gsap) {
    ambientArtworks.forEach((artwork, index) => {
      const state = { progress: 0 };
      const animation = gsap.to(state, {
        progress: 1,
        duration: 4.8,
        delay: index * .65,
        ease: "sine.inOut",
        onUpdate: () => artwork.render(state.progress)
      });
      artworkAnimations.push(animation);
    });
    return;
  }

  const startedAt = performance.now();
  const duration = 4800;
  const tick = (now) => {
    let active = false;
    ambientArtworks.forEach((artwork, index) => {
      const elapsed = now - startedAt - index * 650;
      const linear = Math.max(0, Math.min(1, elapsed / duration));
      const eased = linear * linear * (3 - 2 * linear);
      artwork.render(eased);
      if (linear < 1) active = true;
    });
    if (active) artworkFrame = window.requestAnimationFrame(tick);
    else artworkFrame = 0;
  };
  artworkFrame = window.requestAnimationFrame(tick);
}

function startExperience() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (experienceStarted) {
    animateArtwork(activeArtworks, reduceMotion);
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    return;
  }
  experienceStarted = true;

  const canvases = [...document.querySelectorAll("[data-ascii-kind]")];
  activeArtworks = canvases.map((canvas) => window.AsciiArt.createAsciiArt(canvas, {
    kind: canvas.dataset.asciiKind,
    seed: `${GIFT.recipient}-${canvas.id}`,
    featuredPhrase: canvas.id === "story-art" ? ROMANIAN_FEATURED_PHRASE : "",
    featuredSubphrase: canvas.id === "story-art" ? ROMANIAN_FEATURED_SUBPHRASE : "",
    palette: {
      stem: "#668260",
      leaf: "#8ca778",
      petal: "#d45691",
      petalLight: "#f2a9c8",
      berry: "#9b3970",
      purplePetal: "#8760b3",
      purplePetalLight: "#c5a5e8",
      purpleBerry: "#5e4285",
      heart: "#97384f",
      heartFill: "#c46b7d",
      heartSide: "#762c40",
      sparkle: "#c5a15e",
      quiet: "#76676b"
    }
  }));
  flowerArtwork = activeArtworks[canvases.findIndex((canvas) => canvas.id === "flowers-art")] ?? null;
  animateArtwork(activeArtworks, reduceMotion);

  if (window.Lenis && !reduceMotion) {
    window.lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: .9 });
    if (window.gsap) {
      gsap.ticker.add((time) => window.lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        window.lenis.raf(time);
        window.requestAnimationFrame(raf);
      };
      window.requestAnimationFrame(raf);
    }
  }

  if (!window.gsap || !window.ScrollTrigger || reduceMotion) {
    if (!reduceMotion) flowerArtwork?.render(1);
    document.querySelectorAll(".reveal").forEach((element) => { element.style.opacity = "1"; });
    document.querySelector("[data-call-counter]").textContent = `${CALL_HOURS}+`;
    document.querySelectorAll("[data-infinity-counter]").forEach((counter) => {
      counter.textContent = "∞";
    });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (window.lenis) window.lenis.on("scroll", ScrollTrigger.update);
  if (flowerArtwork) {
    const flowerSection = document.querySelector("#blumen");
    const flowerStage = document.querySelector("#flowers-stage");
    const bloomDistance = () => Math.round(Math.min(window.innerHeight * 1.2, 1000));
    ScrollTrigger.create({
      trigger: flowerSection,
      pin: flowerStage,
      start: "top top",
      end: () => `+=${bloomDistance()}`,
      scrub: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => flowerArtwork.render(self.progress)
    });
  }
  gsap.utils.toArray(".reveal").forEach((element) => {
    gsap.fromTo(element, { opacity: 0, y: 18, clipPath: "inset(0 0 100% 0)" }, {
      opacity: 1,
      y: 0,
      clipPath: "inset(0 0 0% 0)",
      duration: 1,
      ease: "expo.out",
      scrollTrigger: { trigger: element, start: "top 88%", once: true }
    });
  });

  const counter = document.querySelector("[data-call-counter]");
  const count = { value: 0 };
  gsap.to(count, {
    value: CALL_HOURS,
    duration: 2.4,
    ease: "power4.in",
    scrollTrigger: { trigger: counter, start: "top 88%", once: true },
    onUpdate: () => { counter.textContent = `${Math.floor(count.value)}+`; },
    onComplete: () => { counter.textContent = `${CALL_HOURS}+`; }
  });
  document.querySelectorAll("[data-infinity-counter]").forEach((infinityCounter) => {
    const infinity = { value: 0 };
    gsap.to(infinity, {
      value: 200,
      duration: 1.35,
      ease: "power4.in",
      scrollTrigger: { trigger: infinityCounter, start: "top 88%", once: true },
      onUpdate: () => { infinityCounter.textContent = String(Math.floor(infinity.value)); },
      onComplete: () => {
        infinityCounter.textContent = "200";
        gsap.delayedCall(.35, () => { infinityCounter.textContent = "∞"; });
      }
    });
  });
  ScrollTrigger.refresh();
}

if (lockScreen.hidden) {
  window.addEventListener("load", startExperience, { once: true });
} else {
  document.body.classList.add("is-locked");
}
