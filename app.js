// Client-side gift lock only; this is not backend security.
// HIER ANPASSEN: Geschenk, Kennenlerndatum und eure Zahlen.
const GIFT = { recipient: "Sofia", sender: "dein Name" };
const ACCESS_CODE = "501380";
const CHRISTMAS_YEAR = 2026;
const CHRISTMAS_AT = new Date(CHRISTMAS_YEAR, 11, 24, 0, 0, 0);
const KNOWN_SINCE = new Date("2026-11-04T00:00:00");
const CALL_HOURS = 120;
const UNLOCK_STORAGE_KEY = "sofia-ascii-gift-unlocked";
const ROMANIAN_FEATURED_PHRASE = "Te iubesc";
const ROMANIAN_FEATURED_SUBPHRASE = "Mulțumesc că exiști";

// HIER ANPASSEN: Bildpfade, Datum und Bildunterschrift.
const MEMORIES = [
  { date: "DEIN DATUM", title: "Ein Tag zum Festhalten", text: "Weißt du noch? Einer dieser Momente, die einfach bleiben.", image: "bilder/bild1.jpg" },
  { date: "DEIN DATUM", title: "Unser kleines Abenteuer", text: "Ein bisschen spontan, ganz viel wir – und genau deshalb so schön.", image: "bilder/bild2.jpg" },
  { date: "DEIN DATUM", title: "Einfach wir", text: "Kein großer Anlass nötig. Mit dir sind es oft die kleinen Dinge.", image: "bilder/bild3.jpg" }
];

const page = document.querySelector(".page");
const lockScreen = document.querySelector("#gift-lock");
const lockInner = document.querySelector("#lock-inner");
const lockInput = document.querySelector("#access-code");
const lockError = document.querySelector("#lock-error");
const countdownOpen = document.querySelector("#countdown-open");
const backgroundMusic = document.querySelector("#background-music");
const bloomTransition = document.querySelector("#bloom-transition");
const bloomCanvas = document.querySelector("#bloom-canvas");
let countdownTimer;
let experienceStarted = false;
let unlocked = false;
let activeArtworks = [];
let heroArtwork = null;
let artworkAnimations = [];
let artworkFrame = 0;

document.title = `Für ${GIFT.recipient} — ein Weihnachtsbrief`;
document.querySelector(".lock-index").textContent = `Ein Weihnachtsbrief für ${GIFT.recipient}`;
document.querySelector("#closing-title").setAttribute("aria-label", `Auf viele weitere Stunden, Gespräche und Erinnerungen, ${GIFT.recipient}.`);
document.querySelector("[data-sender]").textContent = GIFT.sender;
document.querySelector("[data-recipient-name]").textContent = GIFT.recipient;
document.querySelector("[data-recipient]").textContent = `liebe ${GIFT.recipient}.`;
document.querySelector("[data-christmas-year]").textContent = String(CHRISTMAS_YEAR);
document.querySelector(".profile-caption").textContent = "Frohe Weihnachten";

async function startMusic() {
  try {
    await backgroundMusic.play();
  } catch (error) {
    console.error("Die Hintergrundmusik konnte nicht gestartet werden.", error);
  }
}

function stopMusic() {
  backgroundMusic.pause();
}

const statDefinitions = [
  { label: "Stunden gecallt", value: `${CALL_HOURS}+`, note: "und keine davon verschwendet" },
  { label: "Seit wir uns kennen", elapsed: true, note: "und jeder Tag ist ein Geschenk" },
  { label: "Gemeinsame Lacher", value: "∞", note: "unmöglich zu zählen" },
  { label: "Lieblingsmomente", value: "∞", note: "und es kommen noch mehr" }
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
  } else {
    value.textContent = stat.value;
    if (stat.label === "Stunden gecallt") value.dataset.callCounter = "";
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
    else stopMusic();
  } else stopMusic();
}

function setPageInert(value) {
  page.inert = value;
}

function maybeStartMusic() {
  if (unlocked && lockScreen.hidden && Date.now() >= CHRISTMAS_AT.getTime() && backgroundMusic.paused) {
    startMusic();
  }
}

function playBloomTransition() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();

  bloomTransition.hidden = false;
  bloomTransition.classList.remove("is-active", "is-leaving");
  void bloomTransition.offsetWidth;
  const artwork = window.AsciiArt.createAsciiArt(bloomCanvas, {
    kind: "lilies",
    seed: `${GIFT.recipient}-bloom-transition`,
    density: 1,
    palette: {
      stem: "#71806d",
      leaf: "#839077",
      petal: "#bd6579",
      petalLight: "#d18b98",
      berry: "#8f3d53"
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
      maybeStartMusic();
    });
  };
  if (window.gsap && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    gsap.to(lockInner, { opacity: 0, y: -10, duration: .45, ease: "expo.out" });
    window.setTimeout(finish, 620);
  } else {
    window.setTimeout(finish, 560);
  }
}

document.querySelector("#lock-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (lockInput.value.trim() === ACCESS_CODE) {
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

document.querySelector("#relock-button").addEventListener("click", () => {
  unlocked = false;
  stopMusic();
  window.sessionStorage.removeItem(UNLOCK_STORAGE_KEY);
  lockScreen.hidden = false;
  lockScreen.classList.remove("is-leaving");
  lockScreen.setAttribute("aria-hidden", "false");
  lockInner.style.removeProperty("opacity");
  lockInner.style.removeProperty("transform");
  lockInput.value = "";
  lockError.textContent = "";
  window.clearInterval(countdownTimer);
  setPageInert(true);
  document.body.classList.add("is-locked");
  if (window.lenis) window.lenis.scrollTo(0, { immediate: true });
  else window.scrollTo(0, 0);
  lockInput.focus();
  countdownTimer = window.setInterval(updateCountdown, 1000);
  updateCountdown();
});

countdownTimer = window.setInterval(updateCountdown, 1000);
updateCountdown();

const savedUnlock = window.sessionStorage.getItem(UNLOCK_STORAGE_KEY) === "true";
if (savedUnlock) {
  unlocked = true;
  lockScreen.hidden = true;
  lockScreen.setAttribute("aria-hidden", "true");
  maybeStartMusic();
} else {
  document.body.classList.add("is-locked");
  setPageInert(true);
  lockInput.focus();
}

MEMORIES.forEach((memory, index) => {
  const slide = document.querySelectorAll(".memory-slide")[index];
  slide.querySelector(".memory-copy .micro").textContent = `ERINNERUNG ${String(index + 1).padStart(2, "0")} · ${memory.date}`;
  slide.querySelector(".memory-copy h3").textContent = memory.title;
  slide.querySelector(".memory-copy p").textContent = memory.text;
  slide.querySelector(".photo-placeholder strong").textContent = memory.title;
  slide.querySelector(".photo-placeholder").lastChild.textContent = memory.image;
  const image = slide.querySelector("img");
  image.alt = `Erinnerungsfoto: ${memory.title}`;
  image.src = memory.image;
  image.addEventListener("load", () => {
    image.hidden = false;
    slide.querySelector(".photo-placeholder").hidden = true;
  });
  image.addEventListener("error", () => {
    image.hidden = true;
  });
});

const slides = [...document.querySelectorAll(".memory-slide")];
const dots = document.querySelector(".slider-dots");
const slideCount = document.querySelector(".slide-count");
let activeSlide = 0;

function showSlide(index) {
  activeSlide = (index + slides.length) % slides.length;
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

  const ambientArtworks = artworks.filter((artwork) => artwork !== heroArtwork);
  heroArtwork?.render(0);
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
    density: canvas.id === "hero-art" ? .92 : .96,
    featuredPhrase: canvas.id === "story-art" ? ROMANIAN_FEATURED_PHRASE : "",
    featuredSubphrase: canvas.id === "story-art" ? ROMANIAN_FEATURED_SUBPHRASE : "",
    palette: {
      stem: "#71806d",
      leaf: "#839077",
      petal: "#bd6579",
      petalLight: "#d18b98",
      berry: "#8f3d53",
      heart: "#97384f",
      heartFill: "#c46b7d",
      heartSide: "#762c40",
      sparkle: "#c5a15e",
      quiet: "#76676b"
    }
  }));
  heroArtwork = activeArtworks[canvases.findIndex((canvas) => canvas.id === "hero-art")] ?? null;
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
    document.querySelectorAll(".reveal").forEach((element) => { element.style.opacity = "1"; });
    const counter = document.querySelector("[data-call-counter]");
    counter.textContent = `${CALL_HOURS}+`;
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (window.lenis) window.lenis.on("scroll", ScrollTrigger.update);
  if (heroArtwork) {
    const heroCanvas = document.querySelector("#hero-art");
    ScrollTrigger.create({
      trigger: heroCanvas,
      pin: heroCanvas,
      start: "top top",
      end: () => `+=${Math.round(window.innerHeight * 3)}`,
      scrub: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => heroArtwork.render(self.progress)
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
    duration: 1.8,
    ease: "power3.out",
    scrollTrigger: { trigger: counter, start: "top 88%", once: true },
    onUpdate: () => { counter.textContent = `${Math.round(count.value)}+`; }
  });
  ScrollTrigger.refresh();
}

if (lockScreen.hidden) {
  window.addEventListener("load", startExperience, { once: true });
} else {
  document.body.classList.add("is-locked");
}
