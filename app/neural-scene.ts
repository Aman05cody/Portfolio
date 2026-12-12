import {
  ACESFilmicToneMapping, BufferGeometry, CanvasTexture, Color, DynamicDrawUsage,
  EquirectangularReflectionMapping, Float32BufferAttribute, Group, InstancedMesh,
  LineBasicMaterial, LineSegments, MathUtils, Matrix4, Mesh, MeshPhysicalMaterial,
  PerspectiveCamera, PMREMGenerator, Points, PointsMaterial, Scene, SphereGeometry,
  SRGBColorSpace, Vector3, WebGLRenderer,
} from "three";

function reflectionMap() {
  const panel = document.createElement("canvas");
  panel.width = 768;
  panel.height = 384;
  const ctx = panel.getContext("2d");
  if (!ctx) return null;
  const falloff = ctx.createLinearGradient(0, 0, 0, panel.height);
  falloff.addColorStop(0, "#c8bfad");
  falloff.addColorStop(.35, "#57514a");
  falloff.addColorStop(.67, "#131112");
  falloff.addColorStop(1, "#59483f");
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, panel.width, panel.height);
  const panels: [number, number, number, number, string][] = [
    [32, 56, 124, 120, "#fff6de"],
    [202, 78, 20, 179, "#e3a182"],
    [418, 38, 222, 90, "#fffaf0"],
    [496, 168, 94, 56, "#f47951"],
    [696, 148, 45, 192, "#bbb6b0"],
    [267, 262, 109, 35, "#fff0d4"],
  ];
  for (const [x, y, w, h, color] of panels) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  const texture = new CanvasTexture(panel);
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function fraction(index: number, salt: number) {
  const value = Math.sin(index * 17.31 + salt * 71.9) * 43758.5453;
  return value - Math.floor(value);
}

function buildData(compact: boolean) {
  const count = compact ? 92 : 178;
  const layers = [4, 6, 7, 5, 3];
  const nodes = layers.map((amount, layer) => Array.from({ length: amount }, (_, row) =>
    new Vector3((layer - 2) * .98, (row - (amount - 1) / 2) * .48, Math.sin(row * 2 + layer) * .24)));
  const edges = nodes.slice(0, -1).flatMap((layer, index) => layer.flatMap((start, row) =>
    nodes[index + 1].filter((_, next) => Math.abs(row - next) < 3).map(end => [start, end] as const)));
  const palette = ["#d5c6b3", "#a29483", "#ee7757", "#dbb9a0"];
  const colors: number[] = [];
  const positions = new Float32BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
  const points = Array.from({length: count}, (_, index) => {
    const i = index + 1;
    const x = fraction(i, 1) - .5;
    const y = fraction(i, 2) - .5;
    const z = fraction(i, 3) - .5;
    const edge = edges[index % edges.length];
    const cluster = i % 3;
    colors.push(...new Color(palette[cluster + Number(i % 7 === 0)]).toArray());
    return {
      raw: new Vector3(x * 5.2, y * 3.4, z * 1.8),
      clean: new Vector3((index % 19 - 9) * .25, (Math.floor(index / 19) - (count / 19 - 1) / 2) * (compact ? .42 : .28), z * .16),
      edge,
      insight: new Vector3((cluster - 1) * 1.62 + x * .94, (cluster === 1 ? .72 : -.45) + y * 1.1, z * .68),
      phase: fraction(i, 4),
    };
  });
  const group = new Group();
  const stars = new PointsMaterial({ vertexColors: true, size: compact ? .067 : .053, transparent: true, opacity: .81 });
  const starGeometry = new BufferGeometry().setAttribute("position", positions)
    .setAttribute("color", new Float32BufferAttribute(colors, 3));
  const particles = new Points(starGeometry, stars);
  particles.frustumCulled = false;
  const links = new LineBasicMaterial({ color: "#beab94", transparent: true, opacity: 0, depthWrite: false });
  group.add(particles, new LineSegments(new BufferGeometry().setAttribute("position",
    new Float32BufferAttribute(edges.flatMap(edge => edge.flatMap(point => point.toArray())), 3)), links));
  const metal = new MeshPhysicalMaterial({ color: "#ead7bf", metalness: 1, roughness: .25, envMapIntensity: 2, transparent: true });
  const beads = new InstancedMesh(new SphereGeometry(.073, 10, 8), metal, nodes.flat().length);
  const matrix = new Matrix4();
  nodes.flat().forEach((point, index) => beads.setMatrixAt(index, matrix.makeTranslation(point.x, point.y, point.z)));
  group.add(beads);
  const from = new Vector3(), to = new Vector3(), network = new Vector3();
  function update(phase: number, time: number) {
    const step = Math.floor(phase);
    const mix = MathUtils.smoothstep(phase - step, .40, .97);
    const networkWeight = step === 1 ? mix : step === 2 ? 1 - mix : 0;
    links.opacity = networkWeight * .42;
    beads.visible = networkWeight > .01;
    // Fade the metallic nodes without moving them away from the network junctions.
    metal.opacity = networkWeight;
    points.forEach((point, index) => {
      network.lerpVectors(...point.edge, (time * .46 + point.phase) % 1);
      const frames = [point.raw, point.clean, network, point.insight];
      from.copy(frames[step % 4]).lerp(to.copy(frames[(step + 1) % 4]), mix);
      const drift = step === 0 ? .13 * (1 - mix) : .015;
      positions.setXYZ(index, from.x, from.y + Math.sin(time * 1.5 + index) * drift, from.z);
    });
    positions.needsUpdate = true;
  }
  return { group, stars, links, metal, starGeometry, count, update };
}

export function mountNeuralScene(element: HTMLDivElement, canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, .1, 50);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = matchMedia("(hover: hover) and (pointer: fine)");
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  const compact = element.clientWidth < 540;
  const { group, metal, links, stars, starGeometry, count, update } = buildData(compact);
  const source = reflectionMap();
  const generator = new PMREMGenerator(renderer);
  const environment = source ? generator.fromEquirectangular(source) : null;
  scene.environment = environment?.texture ?? null;
  source?.dispose();
  generator.dispose();

  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setClearColor(0, 0);
  scene.add(group);
  element.appendChild(renderer.domElement);
  let visible = false;
  let contextAvailable = true;
  let spinning = false;
  let previous = 0;
  let time = 0;
  let targetX = 0;
  let targetY = 0;
  let scale = 1;
  let slowFrames = 0;
  let scroll = 0;
  const stage = element.closest<HTMLElement>(".hero-art") ?? element;
  let selectedStage = Number(stage.dataset.selectedStage ?? -1);
  let phase = Math.max(0, selectedStage);
  let announced = -1;

  function render() {
    if (!contextAvailable) return;
    update(phase, time);
    renderer.render(scene, camera);
    const active = Math.floor(phase);
    if (active !== announced) {
      announced = active;
      stage.dispatchEvent(new CustomEvent("hero-stage", { detail: active }));
    }
    if (!stage.classList.contains("has-webgl")) stage.classList.add("has-webgl");
  }

  function size() {
    const { clientWidth: width, clientHeight: height } = element;
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio, width < 540 ? 1.3 : 1.6);
    renderer.setDrawingBufferSize(width, height, dpr * scale);
    starGeometry.setDrawRange(0, Math.ceil(count * scale));
    camera.aspect = width / height;
    camera.position.z = Math.max(8.2, 8.4 / camera.aspect);
    camera.updateProjectionMatrix();
    render();
  }

  function recolor() {
    const light = (document.documentElement.dataset.theme ?? (systemTheme.matches ? "dark" : "light")) === "light";
    metal.color.set(light ? "#b0a496" : "#f5e4ce");
    stars.opacity = light ? .68 : .91;
    links.color.set(light ? "#806d5b" : "#beab94");
    renderer.toneMappingExposure = light ? 1.03 : 1.25;
    render();
  }

  function animate(now: number) {
    const interval = previous ? now - previous : 0;
    previous = now;
    time += Math.min(interval / 1000, .05);
    const easing = 1 - Math.exp(-Math.min(interval, 50) * .004);
    phase = selectedStage < 0 ? (time / 3.8 + scroll * 1.35) % 4 : selectedStage;
    group.rotation.x = MathUtils.lerp(group.rotation.x, .08 + targetY * .24, easing);
    group.rotation.y = MathUtils.lerp(group.rotation.y, -.14 + targetX * .4 + scroll * .24, easing);
    group.rotation.z = .08;
    if (time > 1 && interval > 24 && interval < 100) slowFrames++;
    else slowFrames = Math.max(0, slowFrames - 2);
    if (slowFrames > 25 && scale > .7) {
      scale = Math.max(.7, scale - .15);
      slowFrames = 0;
      size();
      return;
    }
    render();
  }

  function syncMotion() {
    const play = contextAvailable && visible && !document.hidden &&
      !reduced.matches && !document.documentElement.classList.contains("paused");
    if (play === spinning) return;
    spinning = play;
    previous = 0;
    renderer.setAnimationLoop(play ? animate : null);
    if (!play) render();
  }

  const orient = (event: PointerEvent) => {
    if (!pointer.matches || reduced.matches) return;
    const box = stage.getBoundingClientRect();
    targetX = 2*(event.clientX - box.left)/box.width - 1;
    targetY = 2*(event.clientY - box.top)/box.height - 1;
  };
  const reset = () => { targetX = 0; targetY = 0; };
  const updateScroll = () => {
    scroll = MathUtils.clamp(-stage.getBoundingClientRect().top / innerHeight, 0, 1);
  };
  const lost = (event: Event) => {
    event.preventDefault();
    contextAvailable = false;
    stage.classList.remove("has-webgl");
    syncMotion();
  };
  // Three restores its renderer state first. Recreate the generated reflection texture on restoration.
  let activeEnvironment = environment;
  const restored = () => {
    const map = reflectionMap();
    if (map) {
      const pmrem = new PMREMGenerator(renderer);
      activeEnvironment?.dispose();
      activeEnvironment = pmrem.fromEquirectangular(map);
      scene.environment = activeEnvironment.texture;
      map.dispose();
      pmrem.dispose();
    }
    contextAvailable = true;
    render();
    syncMotion();
  };
  const chooseStage = (event: Event) => {
    selectedStage = (event as CustomEvent<number>).detail;
    phase = selectedStage < 0 ? 0 : selectedStage;
    render();
  };
  stage.addEventListener("hero-select", chooseStage);
  group.rotation.set(.08, -.14, .08);
  const resize = new ResizeObserver(size);
  const viewport = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncMotion(); });
  const state = new MutationObserver((mutations) => {
    if (mutations.some(item => item.attributeName === "data-theme")) recolor();
    syncMotion();
  });
  resize.observe(element);
  viewport.observe(element);
  state.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
  document.addEventListener("visibilitychange", syncMotion);
  window.addEventListener("scroll", updateScroll, { passive: true });
  updateScroll();
  reduced.addEventListener("change", syncMotion);
  systemTheme.addEventListener("change", recolor);
  stage.addEventListener("pointermove", orient, { passive: true });
  stage.addEventListener("pointerleave", reset);
  renderer.domElement.addEventListener("webglcontextlost", lost);
  renderer.domElement.addEventListener("webglcontextrestored", restored);
  size();
  recolor();

  return () => {
    renderer.setAnimationLoop(null);
    resize.disconnect();
    viewport.disconnect();
    state.disconnect();
    document.removeEventListener("visibilitychange", syncMotion);
    window.removeEventListener("scroll", updateScroll);
    reduced.removeEventListener("change", syncMotion);
    systemTheme.removeEventListener("change", recolor);
    stage.removeEventListener("pointermove", orient);
    stage.removeEventListener("pointerleave", reset);
    stage.removeEventListener("hero-select", chooseStage);
    renderer.domElement.removeEventListener("webglcontextlost", lost);
    renderer.domElement.removeEventListener("webglcontextrestored", restored);
    const materials = new Set<import("three").Material>();
    scene.traverse(object => {
      if (object instanceof Mesh || object instanceof Points || object instanceof LineSegments) {
        object.geometry.dispose();
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          materials.add(material);
        }
      }
      if (object instanceof InstancedMesh) object.dispose();
    });
    materials.forEach(material => material.dispose());
    activeEnvironment?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
    stage.classList.remove("has-webgl");
  };
}
