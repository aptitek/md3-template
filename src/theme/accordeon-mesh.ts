import {
  DEFAULT_MESH_PALETTE,
  isMeshWebGLSupported,
  type MeshCanvasHost,
  type MeshThemePalette,
  resolveMeshThemePalette,
} from './accordeon-shaders';
import {
  createAccordeonMeshRenderer,
  type MeshRendererInstance,
} from './accordeon-webgl';

export type AccordeonMode = 'css' | 'mesh';
const MESH_FOLD_DURATION_MS = 500;

export type MeshAnimationSnapshot = {
  readonly current: number;
  readonly start: number;
  readonly target: number;
  readonly startTime: number;
  readonly duration: number;
};

export type MeshHostController = {
  readonly animateTo: (target: number) => void;
  readonly getProgress: () => number;
  readonly setTextureSource: (source: TexImageSource) => void;
  readonly destroy: () => void;
};

const CONTROLLERS = new WeakMap<object, MeshHostController>();
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
const nowTime = (): number => performance.now();

export function stepMeshProgress(
  anim: MeshAnimationSnapshot,
  now: number
): { readonly next: MeshAnimationSnapshot; readonly done: boolean } {
  const elapsed = Math.min(
    1,
    Math.max(0, (now - anim.startTime) / Math.max(1, anim.duration))
  );
  const current =
    anim.start + (anim.target - anim.start) * easeOutCubic(elapsed);
  return { next: { ...anim, current }, done: elapsed >= 1 };
}

function scheduleMeshFrame(cb: (now: number) => void): number {
  const raf = globalThis.requestAnimationFrame;
  return typeof raf === 'function'
    ? raf(cb)
    : Number(setTimeout(() => cb(nowTime()), 16));
}

function cancelMeshFrame(id: number): void {
  const caf = globalThis.cancelAnimationFrame;
  if (typeof caf === 'function') return caf(id);
  clearTimeout(id);
}

const canRenderMesh = (forceFallback?: boolean): boolean =>
  !forceFallback && isMeshWebGLSupported();

export const resolveEffectiveAccordeonMode = (opts: {
  readonly mode?: AccordeonMode;
  readonly forceFallback?: boolean;
}): AccordeonMode =>
  opts.mode === 'mesh' && canRenderMesh(opts.forceFallback) ? 'mesh' : 'css';

const asDomElement = (t: unknown): Element | null =>
  typeof globalThis.Element !== 'undefined' && t instanceof globalThis.Element
    ? t
    : null;

const getDocElement = (): Element | null =>
  typeof globalThis.document !== 'undefined'
    ? globalThis.document.documentElement
    : null;

const resolveStyleTarget = (canvas: MeshCanvasHost): Element | null =>
  asDomElement(canvas) ?? getDocElement();

function readCanvasThemePalette(canvas: MeshCanvasHost): MeshThemePalette {
  const el = resolveStyleTarget(canvas);
  if (!el || typeof globalThis.getComputedStyle !== 'function') {
    return DEFAULT_MESH_PALETTE;
  }
  const style = globalThis.getComputedStyle(el);
  return resolveMeshThemePalette((name) => style.getPropertyValue(name));
}

const readAttr = (c: MeshCanvasHost, a: string): string | null =>
  c.getAttribute ? c.getAttribute(a) : null;

function parseAttrNumber(c: MeshCanvasHost, attr: string, fb: number): number {
  const parsed = Number(readAttr(c, attr) ?? Number.NaN);
  return Number.isFinite(parsed) ? parsed : fb;
}

const resolveResizeEl = (c: MeshCanvasHost): Element | null =>
  c.parentElement ?? asDomElement(c);

function observeMeshResize(
  canvas: MeshCanvasHost,
  renderer: MeshRendererInstance
): () => void {
  const target = resolveResizeEl(canvas);
  const Obs = globalThis.ResizeObserver;
  if (!target || typeof Obs !== 'function') return () => undefined;
  const ro = new Obs((entries) =>
    entries.forEach(
      (e) => (
        renderer.resize(e.contentRect.width, e.contentRect.height),
        renderer.render()
      )
    )
  );
  ro.observe(target);
  return () => ro.disconnect();
}

function observeThemeChanges(
  canvas: MeshCanvasHost,
  renderer: MeshRendererInstance
): () => void {
  const docEl = getDocElement();
  const Obs = globalThis.MutationObserver;
  if (!docEl || typeof Obs !== 'function') return () => undefined;
  const mo = new Obs(
    () => (
      renderer.setPalette(readCanvasThemePalette(canvas)),
      renderer.render()
    )
  );
  mo.observe(docEl, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-color-mode', 'style'],
  });
  return () => mo.disconnect();
}

type AnimCtx = {
  readonly renderer: MeshRendererInstance;
  readonly canvas: MeshCanvasHost;
  readonly setSnap: (next: MeshAnimationSnapshot) => void;
  readonly rafMap: Map<'id', number>;
  readonly getSnap: () => MeshAnimationSnapshot;
  readonly stop: () => void;
};

function startDriverAnimation(ctx: AnimCtx, rawTarget: number): void {
  const target = Math.max(0, Math.min(1, rawTarget));
  const cur = ctx.getSnap();
  if (cur.target === target) return;
  ctx.stop();
  ctx.renderer.setPalette(readCanvasThemePalette(ctx.canvas));
  ctx.setSnap({
    current: cur.current,
    start: cur.current,
    target,
    startTime: nowTime(),
    duration: MESH_FOLD_DURATION_MS,
  });
  const tick = (now: number): void => {
    const { next, done } = stepMeshProgress(ctx.getSnap(), now);
    ctx.setSnap(next);
    ctx.renderer.setFoldProgress(next.current);
    ctx.renderer.render();
    if (!done) ctx.rafMap.set('id', scheduleMeshFrame(tick));
  };
  ctx.rafMap.set('id', scheduleMeshFrame(tick));
}

const makeSnap = (v: number): MeshAnimationSnapshot => ({
  current: v,
  start: v,
  target: v,
  startTime: 0,
  duration: MESH_FOLD_DURATION_MS,
});

function createAnimationDriver(
  renderer: MeshRendererInstance,
  canvas: MeshCanvasHost,
  initial: number
) {
  const snaps = new Set<MeshAnimationSnapshot>([makeSnap(initial)]);
  const getSnap = (): MeshAnimationSnapshot => [...snaps][0];
  const setSnap = (next: MeshAnimationSnapshot): void =>
    void (snaps.clear(), snaps.add(next));
  const rafMap = new Map<'id', number>();
  const stop = (): void => {
    const id = rafMap.get('id');
    if (id !== undefined) cancelMeshFrame(id);
    rafMap.delete('id');
  };
  const ctx: AnimCtx = { renderer, canvas, setSnap, rafMap, getSnap, stop };
  return {
    animateTo: (t: number) => startDriverAnimation(ctx, t),
    getProgress: () => getSnap().current,
    stop,
  };
}

const findRoot = (c: MeshCanvasHost): Element | null =>
  c.closest ? c.closest('.accordeon_root') : (c.parentElement ?? null);

function registerController(
  canvas: MeshCanvasHost,
  root: Element | null,
  ctrl: MeshHostController
): () => void {
  CONTROLLERS.set(canvas, ctrl);
  if (root) CONTROLLERS.set(root, ctrl);
  return () => {
    CONTROLLERS.delete(canvas);
    if (root) CONTROLLERS.delete(root);
    ctrl.destroy();
  };
}

function createMountedController(
  canvas: MeshCanvasHost,
  renderer: MeshRendererInstance,
  initial: number
): MeshHostController {
  renderer.render();
  const stopResize = observeMeshResize(canvas, renderer);
  const stopTheme = observeThemeChanges(canvas, renderer);
  const drv = createAnimationDriver(renderer, canvas, initial);
  return {
    animateTo: drv.animateTo,
    getProgress: drv.getProgress,
    setTextureSource: (s) => (renderer.setTextureSource(s), renderer.render()),
    destroy: () => (drv.stop(), stopResize(), stopTheme(), renderer.destroy()),
  };
}

const initialProgressOf = (c: MeshCanvasHost): number =>
  readAttr(c, 'data-folded') === 'true' ? 1 : 0;

const fallbackToCss = (root: Element | null): undefined => (
  root?.setAttribute('data-mode', 'css'),
  undefined
);

function buildCanvasRenderer(
  canvas: MeshCanvasHost,
  init: number
): MeshRendererInstance | null {
  return createAccordeonMeshRenderer({
    canvas,
    folds: parseAttrNumber(canvas, 'data-folds', 2),
    depth: parseAttrNumber(canvas, 'data-depth', 0.42),
    radius: parseAttrNumber(canvas, 'data-radius', 0.05),
    segments: parseAttrNumber(canvas, 'data-segments', 64),
    initialProgress: init,
    palette: readCanvasThemePalette(canvas),
  });
}

export function mountAccordeonMeshCanvas(
  canvas: MeshCanvasHost | null
): (() => void) | undefined {
  if (!canvas) return undefined;
  const root = findRoot(canvas);
  const init = initialProgressOf(canvas);
  const renderer = buildCanvasRenderer(canvas, init);
  if (!renderer) return fallbackToCss(root);
  const ctrl = createMountedController(canvas, renderer, init);
  return registerController(canvas, root, ctrl);
}

export const getAccordeonMeshController = (
  host: object | null | undefined
): MeshHostController | undefined => (host ? CONTROLLERS.get(host) : undefined);

export function syncAccordeonMeshHost(
  host: object | null | undefined,
  folded: boolean
): void {
  const ctrl = getAccordeonMeshController(host);
  if (ctrl) ctrl.animateTo(folded ? 1 : 0);
}
