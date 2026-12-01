document.documentElement.classList.add("js");

const header = document.querySelector(".site-header");
const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector("#primary-nav");

if (header && menuToggle && nav) {
  menuToggle.hidden = false;
  menuToggle.addEventListener("click", () => {
    const open = header.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  });
  nav.addEventListener("click", (event) => {
    if (!event.target.closest("a")) return;
    header.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !header.classList.contains("is-open")) return;
    header.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    menuToggle.focus();
  });
}

const progressBar = document.querySelector("#scroll-progress-bar");
let scrollPending = false;
function updateScrollProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
  progressBar?.style.setProperty("transform", `scaleX(${Math.min(1, Math.max(0, ratio))})`);
  scrollPending = false;
}
window.addEventListener("scroll", () => {
  if (scrollPending) return;
  scrollPending = true;
  window.requestAnimationFrame(updateScrollProgress);
}, { passive: true });
window.addEventListener("resize", updateScrollProgress, { passive: true });
updateScrollProgress();

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!reduceMotion && "IntersectionObserver" in window) {
  const revealTargets = [
    ...document.querySelectorAll(".hero-copy, .hero-art, .about-main, .about-card, .project-card, .project-note-card, .skill-card, .timeline-item, .certificate-card, .contact-panel")
  ];
  revealTargets.forEach((element, index) => {
    element.classList.add("scroll-reveal");
    element.style.transitionDelay = `${(index % 3) * 65}ms`;
  });
  const letterTargets = [...document.querySelectorAll(".hero h1, .section-heading h2, .timeline-top h3, .contact-copy h2")];
  const wordTargets = [...document.querySelectorAll(".hero-intro, .section-description, .section-aside")];
  const graphemeSegmenter = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;
  function prepareTextMotion(element, animateLetters) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    let wordIndex = 0;
    let letterIndex = 0;
    textNodes.forEach((textNode) => {
      const parts = textNode.nodeValue.match(/\s+|[^\s]+/gu) || [];
      const fragment = document.createDocumentFragment();
      parts.forEach((part) => {
        if (/^\s+$/u.test(part)) {
          fragment.append(document.createTextNode(part));
          return;
        }
        const word = document.createElement("span");
        word.className = "motion-word";
        word.style.setProperty("--word-index", String(Math.min(wordIndex++, 12)));
        if (animateLetters) {
          word.classList.add("motion-word--letters");
          const characters = graphemeSegmenter
            ? [...graphemeSegmenter.segment(part)].map(({ segment }) => segment)
            : Array.from(part);
          characters.forEach((character) => {
            const letter = document.createElement("span");
            letter.className = "motion-letter";
            letter.style.setProperty("--letter-index", String(Math.min(letterIndex++, 28)));
            letter.textContent = character;
            word.append(letter);
          });
        } else {
          word.textContent = part;
        }
        fragment.append(word);
      });
      textNode.replaceWith(fragment);
    });
    element.classList.add("text-reveal", animateLetters ? "text-reveal--letters" : "text-reveal--words");
  }
  letterTargets.forEach((element) => prepareTextMotion(element, true));
  wordTargets.forEach((element) => prepareTextMotion(element, false));
  document.documentElement.classList.add("motion-ready");
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in-view");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -45px 0px" });
  revealTargets.forEach((element) => revealObserver.observe(element));
  document.querySelectorAll(".text-reveal").forEach((element) => revealObserver.observe(element));
}

const sectionLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
const navSections = sectionLinks.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
if ("IntersectionObserver" in window && navSections.length) {
  const navObserver = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    sectionLinks.forEach((link) => {
      const active = link.hash === `#${visible.target.id}`;
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }, { rootMargin: "-18% 0px -68% 0px", threshold: [0, .15, .4] });
  navSections.forEach((section) => navObserver.observe(section));
}

const cards = [...document.querySelectorAll(".certificate-card")];
const filterButtons = [...document.querySelectorAll("[data-cert-filter]")];
const searchInput = document.querySelector("#certificate-search");
const resultMessage = document.querySelector("#certificate-results");
const emptyMessage = document.querySelector("#certificate-empty");
const countDisplay = document.querySelector("#certificate-count");
const track = document.querySelector("#certificate-grid");
const viewport = document.querySelector("#certificate-viewport");
const carousel = document.querySelector("#certificate-carousel");
const previousButton = document.querySelector("#certificate-prev");
const nextButton = document.querySelector("#certificate-next");
const playButton = document.querySelector("#certificate-play");
const playLabel = document.querySelector("#certificate-play-label");
const rangeLabel = document.querySelector("#certificate-slide-range");
const progressFill = document.querySelector("#certificate-progress");
const dotsContainer = document.querySelector("#certificate-dots");
if (reduceMotion && playButton) {
  playButton.hidden = true;
  carousel?.classList.add("reduced-motion");
}
let activeCategory = "all";
let currentPage = 0;
let isPlaying = false;
let slideshowTimer = 0;
let resumeAfterHover = false;

function certificatesPerPage() {
  if (window.matchMedia("(max-width: 760px)").matches) return 1;
  if (window.matchMedia("(max-width: 980px)").matches) return 2;
  return 3;
}
function activeCertificates() { return cards.filter((card) => !card.hidden); }
function pageCount() { return Math.ceil(activeCertificates().length / certificatesPerPage()); }
function stopSlideshow() {
  window.clearInterval(slideshowTimer);
  slideshowTimer = 0;
  isPlaying = false;
  if (playButton) playButton.setAttribute("aria-pressed", "false");
  if (playLabel) playLabel.textContent = "Start slideshow";
  const icon = playButton?.querySelector(".play-icon");
  if (icon) icon.textContent = "▶";
}
function startSlideshow() {
  if (reduceMotion || pageCount() < 2) return;
  window.clearInterval(slideshowTimer);
  isPlaying = true;
  if (playButton) playButton.setAttribute("aria-pressed", "true");
  if (playLabel) playLabel.textContent = "Pause slideshow";
  const icon = playButton?.querySelector(".play-icon");
  if (icon) icon.textContent = "Ⅱ";
  slideshowTimer = window.setInterval(() => moveCarousel(1, false), 5200);
}
function moveCarousel(direction, userAction = true) {
  const pages = pageCount();
  if (pages < 2) return;
  if (userAction) {
    resumeAfterHover = false;
    stopSlideshow();
  }
  currentPage = (currentPage + direction + pages) % pages;
  updateCarousel();
}
function updateCarousel() {
  if (!track || !viewport) return;
  const visible = activeCertificates();
  const perPage = certificatesPerPage();
  const pages = Math.ceil(visible.length / perPage);
  currentPage = pages ? Math.min(currentPage, pages - 1) : 0;
  const start = currentPage * perPage;
  const end = Math.min(start + perPage, visible.length);
  const first = visible[0];
  const cardWidth = first?.getBoundingClientRect().width || 0;
  const gap = Number.parseFloat(window.getComputedStyle(track).gap) || 12;
  track.style.transform = `translate3d(-${start * (cardWidth + gap)}px, 0, 0)`;

  cards.forEach((card) => {
    const index = visible.indexOf(card);
    const isOnPage = index >= start && index < end;
    card.setAttribute("role", "group");
    card.setAttribute("aria-roledescription", "slide");
    card.setAttribute("aria-label", index >= 0 ? `Certificate ${index + 1} of ${visible.length}` : "Filtered certificate");
    card.setAttribute("aria-hidden", String(!isOnPage));
    card.inert = !isOnPage;
  });

  const hasPages = pages > 1;
  if (previousButton) previousButton.disabled = !hasPages;
  if (nextButton) nextButton.disabled = !hasPages;
  if (playButton) playButton.disabled = !hasPages;
  if (dotsContainer) dotsContainer.hidden = !hasPages;
  document.querySelector(".certificate-controls")?.toggleAttribute("hidden", !visible.length);
  if (rangeLabel) rangeLabel.textContent = visible.length ? `${String(start + 1).padStart(2, "0")}–${String(end).padStart(2, "0")} / ${String(visible.length).padStart(2, "0")}` : "00 / 00";
  if (progressFill) progressFill.style.width = pages ? `${((currentPage + 1) / pages) * 100}%` : "0%";

  if (dotsContainer) {
    dotsContainer.replaceChildren();
    for (let page = 0; page < pages; page += 1) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "certificate-dot";
      dot.setAttribute("aria-label", `Show certificate group ${page + 1}`);
      dot.setAttribute("aria-current", String(page === currentPage));
      dot.addEventListener("click", () => {
        resumeAfterHover = false;
        stopSlideshow();
        currentPage = page;
        updateCarousel();
      });
      dotsContainer.append(dot);
    }
  }
}
function filterCertificates() {
  const query = (searchInput?.value || "").trim().toLocaleLowerCase();
  let visibleCount = 0;
  for (const card of cards) {
    const categoryMatches = activeCategory === "all" || card.dataset.category === activeCategory;
    const textMatches = !query || card.textContent.toLocaleLowerCase().includes(query);
    card.hidden = !(categoryMatches && textMatches);
    if (!card.hidden) visibleCount += 1;
  }
  currentPage = 0;
  resumeAfterHover = false;
  stopSlideshow();
  if (countDisplay) countDisplay.textContent = String(visibleCount);
  if (resultMessage) resultMessage.textContent = visibleCount === cards.length && activeCategory === "all" && !query
    ? `Showing all ${visibleCount} certificates.`
    : `Showing ${visibleCount} of ${cards.length} certificates.`;
  if (emptyMessage) emptyMessage.hidden = visibleCount !== 0;
  updateCarousel();
}
filterButtons.forEach((button) => button.addEventListener("click", () => {
  activeCategory = button.dataset.certFilter || "all";
  filterButtons.forEach((candidate) => {
    const selected = candidate === button;
    candidate.classList.toggle("is-active", selected);
    candidate.setAttribute("aria-pressed", String(selected));
  });
  filterCertificates();
}));
searchInput?.addEventListener("input", filterCertificates);
previousButton?.addEventListener("click", () => moveCarousel(-1));
nextButton?.addEventListener("click", () => moveCarousel(1));
playButton?.addEventListener("click", () => {
  resumeAfterHover = false;
  if (isPlaying) stopSlideshow();
  else startSlideshow();
});
viewport?.addEventListener("pointerenter", () => {
  if (!isPlaying) return;
  resumeAfterHover = true;
  stopSlideshow();
});
viewport?.addEventListener("pointerleave", () => {
  if (!resumeAfterHover) return;
  resumeAfterHover = false;
  startSlideshow();
});
viewport?.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") { event.preventDefault(); moveCarousel(-1); }
  if (event.key === "ArrowRight") { event.preventDefault(); moveCarousel(1); }
});
let touchStartX = 0;
viewport?.addEventListener("touchstart", (event) => { touchStartX = event.changedTouches[0].screenX; }, { passive: true });
viewport?.addEventListener("touchend", (event) => {
  const delta = event.changedTouches[0].screenX - touchStartX;
  if (Math.abs(delta) < 45) return;
  moveCarousel(delta < 0 ? 1 : -1);
}, { passive: true });
window.addEventListener("resize", () => {
  currentPage = 0;
  updateCarousel();
}, { passive: true });
window.addEventListener("keydown", (event) => {
  if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
  const active = document.activeElement;
  const typing = active && (active.matches("input, textarea, select") || active.isContentEditable);
  if (!typing && searchInput) { event.preventDefault(); searchInput.focus(); }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { resumeAfterHover = false; stopSlideshow(); }
});
updateCarousel();

const certificateDialog = document.querySelector("#certificate-dialog");
const certificateFrame = document.querySelector("#certificate-frame");
const certificateTitle = document.querySelector("#certificate-dialog-title");
const openPdfLink = document.querySelector("#certificate-new-tab");
document.querySelectorAll("[data-certificate-view]").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (!certificateDialog || typeof certificateDialog.showModal !== "function") return;
    event.preventDefault();
    const url = link.getAttribute("href");
    if (!url || !certificateFrame || !certificateTitle || !openPdfLink) return;
    certificateTitle.textContent = link.dataset.certificateTitle || "Certificate";
    certificateFrame.src = url;
    openPdfLink.href = url;
    certificateDialog.showModal();
  });
});
document.querySelectorAll("[data-dialog-close]").forEach((button) => button.addEventListener("click", () => certificateDialog?.close()));
certificateDialog?.addEventListener("click", (event) => { if (event.target === certificateDialog) certificateDialog.close(); });
certificateDialog?.addEventListener("close", () => { if (certificateFrame) certificateFrame.src = "about:blank"; });

const currentYear = document.querySelector("#current-year");
if (currentYear) currentYear.textContent = String(new Date().getFullYear());
