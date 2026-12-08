import { initMotion } from "./motion";

export default () => {
  document.addEventListener("alpine:initialized", () => {
    initMotion();
  }, { once: true });
};
