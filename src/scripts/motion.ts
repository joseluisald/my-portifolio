const easeOut = "cubic-bezier(0.23, 1, 0.32, 1)";

export function initMotion() {
  const artwork = document.querySelector("[data-hero-artwork]");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!artwork || reducedMotion.matches) return;

  const active = new Set<Animation>();

  function play(element: Element | null, frames: Keyframe[], duration: number, delay = 0) {
    if (!element) return;
    const animation = element.animate(frames, { duration, delay, easing: easeOut, fill: "backwards" });
    active.add(animation);
    animation.finished.then(() => active.delete(animation), () => active.delete(animation));
  }

  if (window.scrollY <= 40 && !location.hash) {
    document.querySelectorAll("[data-hero-line]").forEach((line, index) => {
      play(line, [
        { opacity: 0.7, transform: "translateY(0.14em)" },
        { opacity: 1, transform: "translateY(0)" },
      ], index === 0 ? 540 : 440, index === 0 ? 0 : 95);
    });
    play(artwork, [
      { opacity: 0.55, transform: "scale(0.98)" },
      { opacity: 1, transform: "scale(1)" },
    ], 650);
  }

  const rise = (distance: number, opacity: number): Keyframe[] => [
    { opacity, transform: `translateY(${distance}px)` },
    { opacity: 1, transform: "translateY(0)" },
  ];

  const revealThreshold = 0.12;
  const observer = new IntersectionObserver((entries) => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio < revealThreshold) continue;
      observer.unobserve(target);
      if (reducedMotion.matches || target.matches(":focus-within")) continue;

      if (target.getAttribute("data-scroll-motion") === "contact") {
        play(target.querySelector("[data-motion-lead]"), rise(16, 0.68), 520);
        play(target.querySelector("[data-motion-support]"), rise(10, 0.78), 410, 75);
      } else {
        play(target, rise(12, 0.74), 450);
      }
    }
  }, { rootMargin: "0px 0px -9% 0px", threshold: revealThreshold });

  document.querySelectorAll("[data-scroll-motion]").forEach((target) => observer.observe(target));

  reducedMotion.addEventListener("change", () => {
    if (!reducedMotion.matches) return;
    observer.disconnect();
    active.forEach((animation) => animation.cancel());
  });
}
