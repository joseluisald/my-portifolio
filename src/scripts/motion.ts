import { animate } from "motion";

const easeOut = "cubic-bezier(0.23, 1, 0.32, 1)";

export function initMotion() {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches) return;

  const active = new Set<Animation>();

  function play(element: Element | null, frames: Keyframe[], duration: number, delay = 0) {
    if (!element) return;
    const animation = element.animate(frames, { duration, delay, easing: easeOut, fill: "backwards" });
    active.add(animation);
    animation.finished.then(() => active.delete(animation), () => active.delete(animation));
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

      if (target.matches("[data-motion-section], [data-motion-reveal]")) {
        const distance = target.hasAttribute("data-motion-section") ? 30 : 24;
        play(target, rise(distance, 0), 720);
      } else if (target.getAttribute("data-scroll-motion") === "contact") {
        play(target.querySelector("[data-motion-lead]"), rise(16, 0.68), 520);
        play(target.querySelector("[data-motion-support]"), rise(10, 0.78), 410, 75);
      } else if (target.getAttribute("data-scroll-motion") === "project-preview") {
        play(target, [
          { opacity: 0.6, transform: "translateY(18px) scale(0.98)" },
          { opacity: 1, transform: "translateY(0) scale(1)" },
        ], 580);
      } else {
        play(target, rise(12, 0.74), 450);
      }
    }
  }, { rootMargin: "0px 0px -9% 0px", threshold: revealThreshold });

  document.querySelectorAll("[data-motion-section], [data-motion-reveal], [data-scroll-motion]")
    .forEach((target) => observer.observe(target));

  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  document.querySelectorAll<HTMLElement>("[data-motion-magnetic]").forEach((element) => {
    element.addEventListener("pointermove", (event) => {
      if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
      const bounds = element.getBoundingClientRect();
      const x = event.clientX - bounds.left - bounds.width / 2;
      const y = event.clientY - bounds.top - bounds.height / 2;
      animate(element, { x: x * 0.14, y: y * 0.14 }, { type: "spring", stiffness: 280, damping: 18 });
    });

    element.addEventListener("pointerleave", () => {
      if (reducedMotion.matches || !finePointer.matches) return;
      animate(element, { x: 0, y: 0 }, { type: "spring", stiffness: 300, damping: 22 });
    });
  });

  reducedMotion.addEventListener("change", () => {
    if (!reducedMotion.matches) return;
    observer.disconnect();
    active.forEach((animation) => animation.cancel());
  });
}
