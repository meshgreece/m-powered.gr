// Browser only: three.js and its addons load with dynamic import inside
// createViewerScene, so nothing here runs during the server render.
import type {BufferGeometry, MeshStandardMaterial, Object3D} from 'three';

import {allLabels, labelsFor} from './model';
import type {PrintModel, Vec3} from './model';
import {fitDistance, ndcToPixels} from './view';

const FOV = 35;

export interface ViewerScene {
  canvas: HTMLCanvasElement;
  /** Resolves true once the view is on screen, false if a later call or dispose superseded it. */
  showView(id: string): Promise<boolean>;
  /** Colours by part id. */
  setColors(colors: Readonly<Record<string, string>>): void;
  dispose(): void;
}

export async function createViewerScene({
  model,
  host,
  pins,
  stlBase,
  colors,
}: {
  model: PrintModel;
  /** Element the canvas fills; its size drives the renderer. */
  host: HTMLElement;
  /** Numbered label elements, in allLabels(model) order. */
  pins: () => readonly (HTMLElement | null)[];
  /** Base URL the part files sit under. */
  stlBase: string;
  /** Colours by part id. */
  colors: Readonly<Record<string, string>>;
}): Promise<ViewerScene> {
  const [THREE, {STLLoader}, {OrbitControls}] = await Promise.all([
    import('three'),
    import('three/examples/jsm/loaders/STLLoader.js'),
    import('three/examples/jsm/controls/OrbitControls.js'),
  ]);

  // Throws when WebGL is unavailable; the caller keeps the still image then.
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 4 / 3, 1, 1000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x80786c, 1.6));
  // Riding on the camera keeps the lit side towards the reader at any angle.
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(0.4, 1, 0.6);
  camera.add(sun);
  scene.add(camera);

  const materials = Object.fromEntries(
    model.parts.map((p) => [
      p.id,
      new THREE.MeshStandardMaterial({
        color: colors[p.id],
        roughness: 0.85,
        metalness: 0,
      }),
    ]),
  ) as Record<string, MeshStandardMaterial>;

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.touches = {ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE};
  // OrbitControls listens for 'wheel' on the canvas itself (target phase) and always preventDefaults,
  // which traps page scroll. This capture listener on the host (an ancestor) runs earlier in the
  // dispatch, before the event reaches the canvas, and stops it there unless Ctrl/Cmd is held
  // (a trackpad pinch arrives as ctrl+wheel), so plain scrolling reaches the page.
  const onWheelCapture = (event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey) event.stopImmediatePropagation();
  };
  host.addEventListener('wheel', onWheelCapture, {capture: true});
  // One finger scrolls the page; OrbitControls sets 'none' when it connects.
  canvas.style.touchAction = 'pan-y';
  // pan-y would also let a vertical two-finger drag scroll the page and cancel the orbit; keep those gestures here.
  const onMultiTouch = (event: TouchEvent) => {
    if (event.touches.length > 1) event.preventDefault();
  };
  canvas.addEventListener('touchstart', onMultiTouch, {passive: false});
  canvas.addEventListener('touchmove', onMultiTouch, {passive: false});

  const loader = new STLLoader();
  const geometries = new Map<string, Promise<BufferGeometry>>();
  const views = new Map<string, Promise<{object: Object3D; offset: Vec3}>>();
  const labels = allLabels(model);
  const point = new THREE.Vector3();
  let shown: {id: string; object: Object3D; offset: Vec3} | null = null;
  let requested: string | null = null;
  let disposed = false;
  let width = 0;
  let height = 0;

  function placePins() {
    const elements = pins();
    const onView = shown ? labelsFor(model, shown.id) : [];
    labels.forEach((label, i) => {
      const el = elements[i];
      if (!el) return;
      let visible = false;
      if (shown && onView.includes(i)) {
        const [x, y, z] = label.anchor;
        const [ox, oy, oz] = shown.offset;
        point.set(x + ox, y + oy, z + oz);
        shown.object.localToWorld(point).project(camera);
        const pos = ndcToPixels(point, width, height);
        visible = pos.visible;
        el.style.left = `${pos.left}px`;
        el.style.top = `${pos.top}px`;
      }
      el.style.display = visible ? 'flex' : 'none';
    });
  }

  function render() {
    if (disposed || width === 0 || height === 0) return;
    renderer.render(scene, camera);
    placePins();
  }

  function resize(w: number, h: number) {
    width = w;
    height = h;
    if (w === 0 || h === 0) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render();
  }

  resize(host.clientWidth, host.clientHeight);
  const observer = new ResizeObserver(([entry]) =>
    resize(entry.contentRect.width, entry.contentRect.height),
  );
  observer.observe(host);
  controls.addEventListener('change', render);

  function loadGeometry(id: string): Promise<BufferGeometry> {
    let geometry = geometries.get(id);
    if (!geometry) {
      const part = model.parts.find((p) => p.id === id);
      if (!part) throw new Error(`Unknown part ${id}`);
      geometry = loader.loadAsync(stlBase + part.file);
      geometry.catch(() => geometries.delete(id)); // let a later request retry the load
      geometries.set(id, geometry);
    }
    return geometry;
  }

  /**
   * The view's parts, placed in the frame part's STL frame and shifted so the frame part's
   * bounding box is centred on the origin, where the camera looks.
   */
  function loadView(id: string): Promise<{object: Object3D; offset: Vec3}> {
    let view = views.get(id);
    if (!view) {
      const spec = model.views.find((v) => v.id === id);
      if (!spec) throw new Error(`Unknown view ${id}`);
      view = Promise.all(spec.parts.map((p) => loadGeometry(p.id))).then(
        (loaded) => {
          const frame =
            loaded[spec.parts.findIndex((p) => p.id === spec.frame)];
          frame.computeBoundingBox();
          const centre = frame.boundingBox!.getCenter(new THREE.Vector3());
          const offset: Vec3 = [-centre.x, -centre.y, -centre.z];
          const group = new THREE.Group();
          group.rotation.x = -Math.PI / 2; // STL is Z-up, three.js is Y-up
          loaded.forEach((geometry, i) => {
            const part = spec.parts[i];
            const mesh = new THREE.Mesh(geometry, materials[part.id]);
            const [x, y, z] = part.position ?? [0, 0, 0];
            mesh.position.set(x + offset[0], y + offset[1], z + offset[2]);
            if (part.rotation) mesh.rotation.set(...part.rotation);
            group.add(mesh);
          });
          return {object: group, offset};
        },
      );
      view.catch(() => views.delete(id));
      views.set(id, view);
    }
    return view;
  }

  async function showView(id: string): Promise<boolean> {
    requested = id;
    let loaded: {object: Object3D; offset: Vec3};
    try {
      loaded = await loadView(id);
    } catch (error) {
      if (disposed || requested !== id) return false;
      throw error;
    }
    if (disposed || requested !== id) return false;

    if (shown) scene.remove(shown.object);
    scene.add(loaded.object);
    shown = {id, ...loaded};

    const view = model.views.find((v) => v.id === id)!;
    const fit = fitDistance(
      model.parts.find((p) => p.id === view.frame)!.sizeMm,
      FOV,
    );
    camera.position
      .set(...view.direction)
      .normalize()
      .multiplyScalar(fit * view.framing);
    camera.near = fit / 100;
    camera.far = fit * 10;
    camera.updateProjectionMatrix();
    controls.target.set(0, 0, 0);
    controls.minDistance = fit * 0.5;
    controls.maxDistance = fit * 2;
    controls.update();
    render();
    return true;
  }

  return {
    canvas,
    showView,
    setColors(next) {
      for (const p of model.parts) materials[p.id].color.set(next[p.id]);
      render();
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      controls.removeEventListener('change', render);
      host.removeEventListener('wheel', onWheelCapture, {capture: true});
      canvas.removeEventListener('touchstart', onMultiTouch);
      canvas.removeEventListener('touchmove', onMultiTouch);
      controls.dispose();
      for (const geometry of geometries.values()) {
        geometry.then(
          (g) => g.dispose(),
          () => undefined,
        );
      }
      for (const material of Object.values(materials)) material.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // free the WebGL context now, not at GC; browsers cap live contexts
      canvas.remove();
    },
  };
}
