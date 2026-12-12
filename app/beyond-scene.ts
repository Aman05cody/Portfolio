import {
  ACESFilmicToneMapping, AmbientLight, BufferGeometry, Color, DataTexture,
  DirectionalLight, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedMesh, LinearFilter, LineBasicMaterial, LineSegments, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry, RGBAFormat,
  Scene, Vector3, WebGLRenderer,
} from "three";
import { beyondDimensionsData } from "./beyond-data";

const desktopCount = 384;
const mobileCount = 180;
const planesZ = [-.88, 0, .88];
const width = 5.85;
const height = 3.25;
const tilt = { x: -.22, y: -.38, z: -.075 };
const lightPalette = {
  particles: ["#352f2b", "#b74933", "#655950"], base: "#49413a", coral: "#b23c26",
  geometry: "#4f4641", glass: "#aa9c86", shadow: "#39261b", key: "#fff6e9", fill: "#dbd9e2",
};
const darkPalette = {
  particles: ["#d9d6d2", "#eb5939", "#bbab91"], base: "#c4bbb0", coral: "#eb5939",
  geometry: "#c6b7a1", glass: "#8b7f72", shadow: "#000000", key: "#fff2d9", fill: "#b5c7e1",
};

function lineSegments(vertices: number[], opacity: number, dynamic = false) {
  const positions = new Float32BufferAttribute(vertices, 3);
  if (dynamic) positions.setUsage(DynamicDrawUsage);
  const geometry = new BufferGeometry().setAttribute("position", positions);
  const material = new LineBasicMaterial({ transparent: true, opacity, depthWrite: false });
  const lines = new LineSegments(geometry, material);
  lines.frustumCulled = !dynamic;
  return { lines, positions, material };
}

function frameSegments(w: number, h: number, z: number) {
  const x = w / 2, y = h / 2;
  return [-x,-y,z, x,-y,z, x,-y,z, x,y,z, x,y,z, -x,y,z, -x,y,z, -x,-y,z];
}

function contour(points: Vector3[]) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const halfHull = (side: Vector3[]) => {
    const path: Vector3[] = [];
    for (const p of side) {
      while (path.length >= 2) {
        const [a, b] = path.slice(-2);
        if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0) break;
        path.pop();
      }
      path.push(p);
    }
    return path.slice(0, -1);
  };
  return [...halfHull(sorted), ...halfHull(sorted.reverse())];
}

function shadowTexture() {
  const size = 32;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const offset = (y * size + x) * 4;
      const radius = Math.hypot((2 * x + 1) / size - 1, (2 * y + 1) / size - 1);
      data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - radius) ** 2)], offset);
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createBeyondSculpture(compact: boolean) {
  const sculpture = new Group();
  const samples = beyondDimensionsData(desktopCount).map(({ x, y, z, group }) => ({
    score: new Vector3(x * .74, y * 1.09, z * 1.31),
    // A different linear view of the same scores makes depth and overlap visible before alignment.
    raw: new Vector3(.61*x + .87*z, .55*y - .62*z, .18*x + .59*y + .85*z),
    group,
  }));
  const count = compact ? mobileCount : desktopCount;
  const beads = new InstancedMesh(new IcosahedronGeometry(1, compact ? 0 : 1),
    new MeshPhysicalMaterial({ metalness: .42, roughness: .29, clearcoat: .38, clearcoatRoughness: .32 }), count);
  beads.name = "Data points";
  beads.instanceMatrix.setUsage(DynamicDrawUsage);
  beads.frustumCulled = false;
  sculpture.add(beads);

  const axes = lineSegments([
    -3.25,-1.77,0, 3.18,-1.77,0, -3.0,-1.98,0, -3.0,1.87,0,
    -3.0,-1.77,-1.25, -3.0,-1.77,1.25,
    ...Array.from({length: 9}, (_, i) => [-2.7+i*.65,-1.82,0, -2.7+i*.65,-1.72,0]).flat(),
    ...Array.from({length: 6}, (_, i) => [-3.05,-1.38+i*.55,0, -2.95,-1.38+i*.55,0]).flat(),
  ], .38);
  axes.lines.name = "Principal component axes";
  sculpture.add(axes.lines);

  const geometry = new PlaneGeometry(width, height);
  const sheets = planesZ.map((z, index) => {
    const face = new Mesh(geometry, new MeshBasicMaterial({
      transparent: true, depthWrite: false, opacity: 0, side: DoubleSide, forceSinglePass: true,
    }));
    face.position.z = z;
    face.renderOrder = 1;
    face.name = "Projection plane";
    const rim = lineSegments(frameSegments(width, height, z), 0);
    rim.lines.renderOrder = 2;
    const grid = index === 1 ? lineSegments([
      ...Array.from({length: 7}, (_, i) => {
        const x = (i - 3) * width / 8;
        return [x, -height/2, z, x, height/2, z];
      }).flat(),
      ...Array.from({length: 5}, (_, i) => {
        const y = (i - 2) * height / 6;
        return [-width/2, y, z, width/2, y, z];
      }).flat(),
    ], 0) : null;
    sculpture.add(face, rim.lines);
    if (grid) sculpture.add(grid.lines);
    return { face, rim, grid };
  });

  const localPairs: [number, number][] = [];
  for (let i = 0; i < count; i += compact ? 5 : 4) {
    let nearest = -1;
    let distance = .64;
    for (let j = i + 3; j < count; j += 3) {
      const candidate = samples[i].raw.distanceToSquared(samples[j].raw);
      if (candidate < distance) {
        nearest = j;
        distance = candidate;
      }
    }
    if (nearest >= 0) localPairs.push([i, nearest]);
  }
  const cloudLinks = lineSegments(new Array<number>(localPairs.length * 6).fill(0), 0, true);
  cloudLinks.lines.name = "Local point connections";
  const startIndices = Array.from({length: Math.floor(count / (compact ? 5 : 6))}, (_, index) =>
    index * (compact ? 5 : 6) + index % 5);
  const rays = lineSegments(new Array<number>(startIndices.length * 6).fill(0), 0, true);
  rays.lines.name = "Paths to projection plane";
  sculpture.add(cloudLinks.lines, rays.lines);

  const hulls = lightPalette.particles.map((_, group) => {
    const points = samples.filter(point => point.group === group).map(({score}) => score);
    const hull = contour(points);
    const center = hull.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(hull.length);
    const corners = hull.map(point => point.clone().sub(center).multiplyScalar(1.08).add(center));
    const edges = corners.flatMap((point, index) => {
      const next = corners[(index + 1) % corners.length];
      return [point.x, point.y, .014, next.x, next.y, .014];
    });
    const boundary = lineSegments(edges, 0);
    boundary.lines.name = "Projected cluster boundary";
    sculpture.add(boundary.lines);
    return boundary;
  });

  const shadow = new Mesh(new PlaneGeometry(6.65, 4.5), new MeshBasicMaterial({
    map: shadowTexture(), transparent: true, depthWrite: false,
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.91;
  shadow.name = "Soft floor shadow";
  sculpture.add(shadow);

  const matrix = new Matrix4();
  const current = Array.from({length: count}, () => new Vector3());
  const clusterColors = lightPalette.particles.map(() => new Color());
  const neutral = new Color(), color = new Color();
  let countInUse = count;
  function setDensity(density: number) {
    countInUse = Math.ceil(count * density);
    beads.count = countInUse;
  }

  function setPalette(light: boolean) {
    const palette = light ? lightPalette : darkPalette;
    palette.particles.forEach((value, i) => clusterColors[i].set(value));
    neutral.set(palette.base);
    axes.material.color.set(palette.geometry);
    cloudLinks.material.color.set(palette.geometry);
    rays.material.color.set(palette.coral);
    sheets.forEach(({ face, rim, grid }) => {
      face.material.color.set(palette.glass);
      rim.material.color.set(palette.geometry);
      grid?.material.color.set(palette.geometry);
    });
    hulls.forEach(({ material }, index) => material.color.copy(clusterColors[index]));
    shadow.material.color.set(palette.shadow);
    shadow.material.opacity = light ? .25 : .65;
    beads.material.metalness = light ? .34 : .48;
  }

  function update(pose: number, time: number) {
    const aligned = MathUtils.smoothstep(pose, 0, .94);
    const projected = MathUtils.smoothstep(pose, .16, 1.88);
    const showPlanes = MathUtils.smoothstep(pose, .06, .89);
    const clarity = MathUtils.smoothstep(pose, 1.24, 2);
    const cloud = 1 - MathUtils.smoothstep(pose, .36, 1.52);
    for (let i = 0; i < count; i++) {
      const { score, raw, group } = samples[i];
      const point = current[i].copy(raw).lerp(score, aligned);
      point.z *= 1 - projected;
      point.y += Math.sin(time * 1.1 + i * .92) * .049 * cloud;
      if (i >= countInUse) continue;
      const radius = (.023 + (i % 17) * .00131) * (compact ? 1.22 : 1);
      matrix.makeScale(radius, radius, radius).setPosition(point);
      beads.setMatrixAt(i, matrix);
      color.copy(neutral).lerp(clusterColors[group], group === 1 ? .19 + clarity * .81 : clarity);
      beads.setColorAt(i, color);
    }
    beads.instanceMatrix.needsUpdate = true;
    if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
    localPairs.forEach(([a, b], i) => {
      cloudLinks.positions.setXYZ(i * 2, current[a].x, current[a].y, current[a].z);
      cloudLinks.positions.setXYZ(i * 2 + 1, current[b].x, current[b].y, current[b].z);
    });
    cloudLinks.positions.needsUpdate = true;
    startIndices.forEach((index, i) => {
      const { x, y, z } = current[index];
      rays.positions.setXYZ(i * 2, x, y, z);
      rays.positions.setXYZ(i * 2 + 1, x, y, 0);
    });
    rays.positions.needsUpdate = true;
    cloudLinks.material.opacity = .27 * cloud;
    rays.material.opacity = .38 * showPlanes * (1 - clarity);
    sheets.forEach(({face, rim, grid}, index) => {
      const middle = index === 1;
      const strength = showPlanes * (1 - clarity * (middle ? .20 : .84));
      face.material.opacity = strength * (middle ? .082 : .057);
      rim.material.opacity = .12 + strength * (middle ? .54 : .40);
      if (grid) grid.material.opacity = strength * .19;
    });
    for (const { material } of hulls) material.opacity = .70 * clarity;
  }

  sculpture.rotation.set(tilt.x, tilt.y, tilt.z);
  return { sculpture, setPalette, setDensity, update };
}

const cycle = [
  { time: 0, pose: 0 }, { time: 1.9, pose: 0 }, { time: 5.2, pose: 1 },
  { time: 6.7, pose: 1 }, { time: 10, pose: 2 }, { time: 12.1, pose: 2 },
  { time: 16.2, pose: 0 },
];
const duration = cycle[cycle.length - 1].time;
const starts = [0, 5.2, 10];

function cyclePose(time: number) {
  const at = time % duration;
  const index = cycle.findIndex(frame => frame.time > at);
  const from = cycle[index - 1], to = cycle[index];
  return MathUtils.lerp(from.pose, to.pose, MathUtils.smootherstep(at, from.time, to.time));
}

export function beyondCamera(width: number, height: number) {
  const camera = new PerspectiveCamera(36, width / height, .1, 45);
  camera.position.z = Math.max(8.8, 15.5 / camera.aspect);
  camera.updateMatrixWorld();
  return camera;
}

export function mountBeyondScene(element: HTMLDivElement, canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setClearColor(0, 0);
  const scene = new Scene();
  const key = new DirectionalLight("#ffffff", 3.75);
  key.position.set(-3.5, 5, 6);
  const rim = new DirectionalLight("#ffffff", 2.35);
  rim.position.set(5, 1, -3);
  const ambient = new AmbientLight("#ffffff", 1.8);
  const { sculpture, setPalette, setDensity, update } = createBeyondSculpture(element.clientWidth < 540);
  scene.add(key, rim, ambient, sculpture);
  const figure = element.closest<HTMLElement>(".data-art") ?? element;
  const frame = element.parentElement ?? element;
  const root = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  const precisePointer = matchMedia("(hover: hover) and (pointer: fine)");
  element.appendChild(canvas);

  let camera = beyondCamera(1, 1);
  let visible = false, contextReady = true, playing = false;
  let time = 0, travel = 0, pose = 0, previous = 0, stage = -1;
  let scale = 1, slowFrames = 0, scroll = 0;
  let targetX = 0, targetY = 0;
  let touchYaw = 0;
  let drag: { id: number; startX: number; yaw: number } | null = null;
  let selected = Number(figure.dataset.selectedStage ?? -1);
  let transition = { from: 0, start: 0, active: false };

  function paint() {
    if (!contextReady) return;
    update(pose, time);
    renderer.render(scene, camera);
    figure.classList.add("has-webgl");
    const next = Math.round(pose);
    if (stage !== next) {
      stage = next;
      figure.dispatchEvent(new CustomEvent("hero-stage", { detail: stage }));
    }
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = element;
    if (!w || !h || !contextReady) return;
    camera = beyondCamera(w, h);
    renderer.setDrawingBufferSize(w, h, Math.min(devicePixelRatio, w < 540 ? 1.2 : 1.5) * scale);
    paint();
  }

  function recolor() {
    const light = (root.dataset.theme ?? (systemTheme.matches ? "dark" : "light")) === "light";
    const palette = light ? lightPalette : darkPalette;
    setPalette(light);
    key.color.set(palette.key);
    rim.color.set(palette.fill);
    key.intensity = light ? 2.9 : 3.75;
    rim.intensity = light ? 1.4 : 2.35;
    ambient.intensity = light ? 1.25 : 2.05;
    renderer.toneMappingExposure = light ? .94 : 1.2;
    paint();
  }

  function animate(now: number) {
    const interval = previous ? now - previous : 0;
    const delta = Math.min(interval / 1000, .05);
    previous = now;
    time += delta;
    travel += delta * (1 + scroll * .30);
    const rotationLag = 1 - Math.exp(-delta * 4);
    sculpture.rotation.x = MathUtils.lerp(sculpture.rotation.x, tilt.x + targetY * .21 + scroll * .13, rotationLag);
    const yaw = tilt.y + touchYaw + Math.sin(time * .39) * .15 + targetX * .36;
    sculpture.rotation.y = MathUtils.lerp(sculpture.rotation.y, yaw, rotationLag);
    const rest = selected < 0 ? cyclePose(travel) : selected;
    const mix = transition.active ? MathUtils.smootherstep(time - transition.start, 0, 1.06) : 1;
    pose = MathUtils.lerp(transition.from, rest, mix);
    if (mix === 1) transition.active = false;
    slowFrames = time > 1 && interval > 24 && interval < 200 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
    if (slowFrames > 28 && scale > .69) {
      scale = Math.max(.69, scale - .16);
      setDensity(scale);
      slowFrames = 0;
      resize();
    } else {
      paint();
    }
  }

  function syncMotion() {
    const next = contextReady && visible && !document.hidden && !motion.matches && !root.classList.contains("paused");
    if (next === playing) return;
    playing = next;
    previous = 0;
    renderer.setAnimationLoop(playing ? animate : null);
    if (!playing) paint();
  }

  const viewport = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncMotion(); });
  const dimensions = new ResizeObserver(resize);
  const state = new MutationObserver(mutations => {
    if (mutations.some(item => item.attributeName === "data-theme")) recolor();
    syncMotion();
  });
  const point = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || !precisePointer.matches || !playing) return;
    const bounds = figure.getBoundingClientRect();
    targetX = 2 * (event.clientX - bounds.left) / bounds.width - 1;
    targetY = 2 * (event.clientY - bounds.top) / bounds.height - 1;
  };
  const reset = () => { targetX = 0; targetY = 0; };
  const startDrag = (event: PointerEvent) => {
    if (event.pointerType !== "touch" || !event.isPrimary || !contextReady) return;
    drag = { id: event.pointerId, startX: event.clientX, yaw: touchYaw };
  };
  const dragTo = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    const distance = (event.clientX - drag.startX) / Math.max(1, frame.clientWidth);
    touchYaw = MathUtils.clamp(drag.yaw + distance * 2.8, -1.15, 1.15);
    if (!playing) {
      sculpture.rotation.y = tilt.y + touchYaw;
      paint();
    }
  };
  const endDrag = (event: PointerEvent) => {
    if (drag?.id === event.pointerId) drag = null;
  };
  const updateScroll = () => {
    scroll = MathUtils.clamp((innerHeight * .28 - figure.getBoundingClientRect().top) / innerHeight, 0, 1);
  };
  const select = (event: Event) => {
    const value = (event as CustomEvent<number>).detail;
    transition = { from: pose, start: time, active: playing };
    if (value < 0) travel = starts[Math.max(0, selected)];
    selected = value;
    if (!playing) {
      pose = selected < 0 ? cyclePose(travel) : selected;
      paint();
    }
  };
  const lost = (event: Event) => {
    event.preventDefault();
    drag = null;
    contextReady = false;
    figure.classList.remove("has-webgl");
    syncMotion();
  };
  const restored = () => { contextReady = true; resize(); syncMotion(); };

  viewport.observe(element);
  dimensions.observe(element);
  state.observe(root, { attributes: true, attributeFilter: ["data-theme", "class"] });
  motion.addEventListener("change", syncMotion);
  systemTheme.addEventListener("change", recolor);
  document.addEventListener("visibilitychange", syncMotion);
  window.addEventListener("scroll", updateScroll, { passive: true });
  figure.addEventListener("hero-select", select);
  figure.addEventListener("pointermove", point, { passive: true });
  figure.addEventListener("pointerleave", reset);
  frame.addEventListener("pointerdown", startDrag, { passive: true });
  frame.addEventListener("pointermove", dragTo, { passive: true });
  frame.addEventListener("pointerup", endDrag);
  frame.addEventListener("pointercancel", endDrag);
  frame.addEventListener("lostpointercapture", endDrag);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  pose = selected < 0 ? Number(motion.matches) : selected;
  travel = starts[pose];
  updateScroll();
  recolor();
  resize();

  return () => {
    renderer.setAnimationLoop(null);
    viewport.disconnect();
    dimensions.disconnect();
    state.disconnect();
    motion.removeEventListener("change", syncMotion);
    systemTheme.removeEventListener("change", recolor);
    document.removeEventListener("visibilitychange", syncMotion);
    window.removeEventListener("scroll", updateScroll);
    figure.removeEventListener("hero-select", select);
    figure.removeEventListener("pointermove", point);
    figure.removeEventListener("pointerleave", reset);
    frame.removeEventListener("pointerdown", startDrag);
    frame.removeEventListener("pointermove", dragTo);
    frame.removeEventListener("pointerup", endDrag);
    frame.removeEventListener("pointercancel", endDrag);
    frame.removeEventListener("lostpointercapture", endDrag);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", restored);
    const geometries = new Set<BufferGeometry>();
    sculpture.traverse(object => {
      if (object instanceof Mesh || object instanceof LineSegments) {
        geometries.add(object.geometry);
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material instanceof MeshBasicMaterial) material.map?.dispose();
          material.dispose();
        }
      }
      if (object instanceof InstancedMesh) object.dispose();
    });
    geometries.forEach(geometry => geometry.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    figure.classList.remove("has-webgl");
  };
}
