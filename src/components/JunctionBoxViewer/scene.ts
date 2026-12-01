// Browser only: three.js and its addons load with dynamic import inside
// createViewerScene, so nothing here runs during the server render.
import type {BufferGeometry, MeshStandardMaterial, Object3D} from 'three';

import {FITS, LABELLED_VIEWS, LABELS, PRINT_PARTS} from './parts';
import type {PartId, ViewId} from './parts';
import {fitDistance, ndcToPixels} from './view';

const FOV = 35;
/** ¾ view from above, from the XIAO side and behind the charger wall, so the strip and both fitted parts show */
const VIEW_DIRECTION = [-1, 0.9, -1.2] as const;
/** Starting distance as a share of the bounding-sphere fit; at the ¾ view the parts fill the 4:3 box unclipped. */
const FRAMING = 0.75;

export interface ViewerScene {
  canvas: HTMLCanvasElement;
  /** Resolves true once the view is on screen, false if a later call or dispose superseded it. */
  showView(id: ViewId): Promise<boolean>;
  setColors(colors: Readonly<Record<PartId, string>>): void;
  dispose(): void;
}

export async function createViewerScene({
  host,
  pins,
  stlBase,
  colors,
}: {
  /** Element the canvas fills; its size drives the renderer. */
  host: HTMLElement;
  /** Numbered label elements, in LABELS order. */
  pins: () => readonly (HTMLElement | null)[];
  /** Base URL the part files sit under. */
  stlBase: string;
  colors: Readonly<Record<PartId, string>>;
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
    PRINT_PARTS.map((p) => [
      p.id,
      new THREE.MeshStandardMaterial({
        color: colors[p.id],
        roughness: 0.85,
        metalness: 0,
      }),
    ]),
  ) as Record<PartId, MeshStandardMaterial>;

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
  const geometries = new Map<PartId, Promise<BufferGeometry>>();
  const views = new Map<ViewId, Promise<Object3D>>();
  const point = new THREE.Vector3();
  let shown: {id: ViewId; object: Object3D} | null = null;
  let requested: ViewId | null = null;
  let disposed = false;
  let width = 0;
  let height = 0;

  function placePins() {
    const elements = pins();
    const labelled = shown !== null && LABELLED_VIEWS.includes(shown.id);
    LABELS.forEach((label, i) => {
      const el = elements[i];
      if (!el) return;
      let visible = false;
      if (labelled && shown) {
        point.set(...label.anchor);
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

  function loadGeometry(id: PartId): Promise<BufferGeometry> {
    let geometry = geometries.get(id);
    if (!geometry) {
      const part = PRINT_PARTS.find((p) => p.id === id);
      if (!part) throw new Error(`Unknown part ${id}`);
      geometry = loader.loadAsync(stlBase + part.file);
      geometry.catch(() => geometries.delete(id)); // let a later request retry the load
      geometries.set(id, geometry);
    }
    return geometry;
  }

  /** One part on its own, or every part with the cap and bar fitted on the base plate. */
  function loadView(id: ViewId): Promise<Object3D> {
    let view = views.get(id);
    if (!view) {
      const ids: PartId[] = id === 'all' ? ['tray', 'cap', 'bar'] : [id];
      view = Promise.all(ids.map(loadGeometry)).then((loaded) => {
        const group = new THREE.Group();
        group.rotation.x = -Math.PI / 2; // STL is Z-up, three.js is Y-up
        loaded.forEach((geometry, i) => {
          const partId = ids[i];
          const mesh = new THREE.Mesh(geometry, materials[partId]);
          if (id === 'all' && partId !== 'tray') {
            mesh.position.set(...FITS[partId].position);
            mesh.rotation.set(...FITS[partId].rotation);
          }
          group.add(mesh);
        });
        return group;
      });
      view.catch(() => views.delete(id));
      views.set(id, view);
    }
    return view;
  }

  async function showView(id: ViewId): Promise<boolean> {
    requested = id;
    let object: Object3D;
    try {
      object = await loadView(id);
    } catch (error) {
      if (disposed || requested !== id) return false;
      throw error;
    }
    if (disposed || requested !== id) return false;

    if (shown) scene.remove(shown.object);
    scene.add(object);
    shown = {id, object};

    const sizeOf = id === 'all' ? 'tray' : id;
    const fit = fitDistance(
      PRINT_PARTS.find((p) => p.id === sizeOf)!.sizeMm,
      FOV,
    );
    camera.position
      .set(...VIEW_DIRECTION)
      .normalize()
      .multiplyScalar(fit * FRAMING);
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
      for (const p of PRINT_PARTS) materials[p.id].color.set(next[p.id]);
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
