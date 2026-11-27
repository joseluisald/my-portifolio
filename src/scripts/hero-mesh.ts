const turns = 144;
const sides = 18;
const tau = Math.PI * 2;

function buildMesh() {
  const vertices: [number, number, number][] = [];

  // Sweep a tube around a torus knot using the tangent and radial normal.
  const knot = (t: number) => {
    const radius = 0.99 + 0.37 * Math.cos(3 * t);
    return [radius * Math.cos(2 * t), radius * Math.sin(2 * t), 0.45 * Math.sin(3 * t)];
  };

  for (let row = 0; row < turns; row++) {
    const t = row / turns * tau;
    const [x, y, z] = knot(t);
    const [nextX, nextY, nextZ] = knot(t + 0.001);
    const [radialX, radialY] = [Math.cos(2 * t), Math.sin(2 * t)];
    const [dx, dy, dz] = [nextX - x, nextY - y, nextZ - z];
    const [bx, by, bz] = [-dz * radialY, dz * radialX, dx * radialY - dy * radialX];
    const tangentLength = Math.hypot(dx, dy, dz);
    const binormalLength = Math.hypot(bx, by, bz);
    const normalX = (by * dz - bz * dy) / (binormalLength * tangentLength);
    const normalY = (bz * dx - bx * dz) / (binormalLength * tangentLength);
    const normalZ = (bx * dy - by * dx) / (binormalLength * tangentLength);
    const thickness = 0.24 + Math.sin(t * 3 + 0.8) * 0.05;

    for (let side = 0; side < sides; side++) {
      const angle = side / sides * tau + t * 2;
      const u = Math.cos(angle) * thickness;
      const v = Math.sin(angle) * thickness / binormalLength;
      vertices.push([x + normalX * u + bx * v, y + normalY * u + by * v, z + normalZ * u + bz * v]);
    }
  }

  return vertices;
}

export function initHeroMesh() {
  const frame = document.querySelector<HTMLElement>("[data-hero-art]");
  const canvas = frame?.querySelector("canvas");
  const context = canvas?.getContext("2d");
  if (!frame || !canvas || !context) return;

  const vertices = buildMesh();
  const projected = vertices.map(() => ({ x: 0, y: 0, depth: 0 }));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const strokes = ["#89ac4740", "#adce6a80", "#c8ef78bd", "#e6ffaaee"];
  const introDuration = 2.2;
  let width = 0;
  let height = 0;
  let pointerX = 0;
  let pointerY = 0;
  let tiltX = 0;
  let tiltY = 0;
  let visible = false;
  let animationFrame = 0;
  let lastFrame = 0;
  let elapsed = 0;

  function draw() {
    const scale = Math.min(width * 0.26, height * 0.275);
    const introOffset = Math.pow(1 - elapsed / introDuration, 3);
    const angleX = 0.52 + tiltY - introOffset * 0.2;
    const angleY = -0.18 + tiltX - introOffset * 0.46;
    const angleZ = -0.29 - introOffset * 0.33;
    const cosX = Math.cos(angleX);
    const sinX = Math.sin(angleX);
    const cosY = Math.cos(angleY);
    const sinY = Math.sin(angleY);
    const cosZ = Math.cos(angleZ);
    const sinZ = Math.sin(angleZ);

    vertices.forEach(([x, y, z], index) => {
      const horizontal = x * cosZ - y * sinZ;
      const vertical = x * sinZ + y * cosZ;
      const rotatedX = horizontal * cosY + z * sinY;
      const rotatedZ = z * cosY - horizontal * sinY;
      const depth = vertical * sinX + rotatedZ * cosX;
      const perspective = 4.8 / (4.8 - depth);
      const point = projected[index];
      point.x = width / 2 + rotatedX * perspective * scale;
      point.y = height / 2 + (vertical * cosX - rotatedZ * sinX) * perspective * scale;
      point.depth = depth;
    });

    context.clearRect(0, 0, width, height);
    const paths = strokes.map(() => new Path2D());
    for (let row = 0; row < turns; row++) {
      for (let side = 0; side < sides; side++) {
        const point = projected[row * sides + side];
        const depth = Math.min(3, Math.max(0, Math.floor((point.depth + 1.15) / 0.56)));
        const path = paths[depth];
        const next = projected[((row + 1) % turns) * sides + side];
        path.moveTo(point.x, point.y);
        path.lineTo(next.x, next.y);

        if (row % 3 === 0) {
          const across = projected[row * sides + (side + 1) % sides];
          path.moveTo(point.x, point.y);
          path.lineTo(across.x, across.y);
        }
      }
    }

    context.lineWidth = width < 400 ? 0.55 : 0.7;
    paths.forEach((path, index) => {
      context.strokeStyle = strokes[index];
      context.stroke(path);
    });

    // A single signal travels along the existing connections.
    for (let point = 0; point < 14; point++) {
      const row = (Math.floor(elapsed * 16) + point) % turns;
      const node = projected[row * sides + 4];
      context.fillStyle = `rgba(226, 255, 157, ${(point + 1) / 16})`;
      context.beginPath();
      context.arc(node.x, node.y, point === 13 ? 2 : 1.05, 0, tau);
      context.fill();
    }
  }

  function tick(time: number) {
    const delta = lastFrame ? time - lastFrame : 16;

    lastFrame = time;
    elapsed = Math.min(introDuration, elapsed + Math.min(delta, 65) / 1000);
    const smoothing = 1 - Math.exp(-delta / 95);
    tiltX += (pointerX - tiltX) * smoothing;
    tiltY += (pointerY - tiltY) * smoothing;
    const settling = Math.abs(pointerX - tiltX) + Math.abs(pointerY - tiltY) > 0.001;
    if (!settling) {
      tiltX = pointerX;
      tiltY = pointerY;
    }
    draw();
    animationFrame = 0;
    syncAnimation();
  }

  function syncAnimation() {
    const moving = elapsed < introDuration || pointerX !== tiltX || pointerY !== tiltY;
    const shouldAnimate = moving && visible && !document.hidden && !reducedMotion.matches;
    if (shouldAnimate && !animationFrame) animationFrame = requestAnimationFrame(tick);
    if (!shouldAnimate) {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      lastFrame = 0;
    }
  }

  function resetPointer() {
    pointerX = 0;
    pointerY = 0;
    syncAnimation();
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const density = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    draw();
  }

  canvas.addEventListener("pointermove", (event) => {
    if (!width || !height || !finePointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
    pointerX = (event.offsetX / width - 0.5) * 0.52;
    pointerY = (event.offsetY / height - 0.5) * -0.42;
    syncAnimation();
  }, { passive: true });
  canvas.addEventListener("pointerleave", resetPointer);
  finePointer.addEventListener("change", resetPointer);
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      elapsed = introDuration;
      tiltX = tiltY = 0;
      resetPointer();
      draw();
    }
    syncAnimation();
  });
  document.addEventListener("visibilitychange", syncAnimation);

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncAnimation();
  }).observe(canvas);
  if (reducedMotion.matches) elapsed = introDuration;
  resize();
}
