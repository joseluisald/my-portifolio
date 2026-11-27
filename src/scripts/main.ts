import { initHeroMesh } from "./hero-mesh";
import { initMotion } from "./motion";

export default () => {
  document.addEventListener("alpine:initialized", () => {
    initHeroMesh();
    initMotion();
  }, { once: true });
};
