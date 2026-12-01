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
import { domUtils } from './dom-utils';

export {
  createAccordeonMeshRenderer,
  isMeshWebGLSupported,
  resolveMeshThemePalette,
};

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

const scheduleMeshFrame = domUtils.requestTick;
const cancelMeshFrame = domUtils.cancelTick;

const canRenderMesh = (forceFallback?: boolean): boolean =>
  !forceFallback && isMeshWebGLSupported();

export const resolveEffectiveAccordeonMode = (opts: {
  readonly mode?: AccordeonMode;
  readonly forceFallback?: boolean;
}): AccordeonMode =>
  opts.mode === 'mesh' && canRenderMesh(opts.forceFallback) ? 'mesh' : 'css';

const readCanvasThemePalette = (canvas: MeshCanvasHost): MeshThemePalette => {
  const readVar = domUtils.readCssVars(canvas);
  return readVar ? resolveMeshThemePalette(readVar) : DEFAULT_MESH_PALETTE;
};

const readAttr = (c: MeshCanvasHost, a: string): string | null =>
  c.getAttribute ? c.getAttribute(a) : null;

function parseAttrNumber(c: MeshCanvasHost, attr: string, fb: number): number {
  const parsed = Number(readAttr(c, attr) ?? Number.NaN);
  return Number.isFinite(parsed) ? parsed : fb;
}

const observeMeshResize = (
  canvas: MeshCanvasHost,
  renderer: MeshRendererInstance
): (() => void) =>
  domUtils.watchResize(
    canvas.parentElement ?? domUtils.asElement(canvas),
    (w, h) => (renderer.resize(w, h), renderer.render())
  );

const observeThemeChanges = (
  canvas: MeshCanvasHost,
  renderer: MeshRendererInstance
): (() => void) =>
  domUtils.watchTheme(
    () => (
      renderer.setPalette(readCanvasThemePalette(canvas)),
      renderer.render()
    )
  );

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
  ctx.canvas.setAttribute?.('data-animating', 'true');
  const tick = (now: number): void => {
    const { next, done } = stepMeshProgress(ctx.getSnap(), now);
    ctx.setSnap(next);
    ctx.renderer.setFoldProgress(next.current);
    ctx.renderer.render();
    if (!done) {
      ctx.rafMap.set('id', scheduleMeshFrame(tick));
      return;
    }
    ctx.canvas.setAttribute?.('data-animating', 'false');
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
  const targets = root ? [canvas, root] : [canvas];
  targets.map((t) => CONTROLLERS.set(t, ctrl));
  return () => {
    targets.map((t) => CONTROLLERS.delete(t));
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
