import { galaxyShaders, type GalaxyCanvasHost } from './galaxy-shaders';
import type { GalaxyConfig, GalaxyPalette } from './galaxy-shaders';
import { galaxyWebgl, type GalaxyPointerState } from './galaxy-webgl';
import type { GalaxyRenderer } from './galaxy-webgl';

export type GalaxyRect = Readonly<
  Record<'left' | 'top' | 'width' | 'height', number>
>;

export interface GalaxyPointerEvent {
  readonly clientX: number;
  readonly clientY: number;
  readonly currentTarget?: {
    readonly getBoundingClientRect?: () => GalaxyRect;
  } | null;
}

export interface GalaxyInstance {
  readonly updateConfig: (cfg: GalaxyConfig) => void;
  readonly setTargetPointer: (ptr: GalaxyPointerState) => void;
  readonly renderFrame: (nowMs: number) => void;
  readonly destroy: () => void;
}

interface RuntimeSlot {
  readonly cfg: GalaxyConfig;
  readonly target: GalaxyPointerState;
  readonly smooth: GalaxyPointerState;
  readonly startMs: number;
  readonly lastSec: number;
  readonly lastDrawMs: number;
}

interface DriverCtx {
  readonly renderer: GalaxyRenderer;
  readonly get: () => RuntimeSlot;
  readonly put: (s: RuntimeSlot) => void;
  readonly raf: Map<'id', number>;
}

const INSTANCES = new WeakMap<object, GalaxyInstance>();
const CENTER_PTR: GalaxyPointerState = { x: 0.5, y: 0.5, active: 0 };
const clampUnit = (v: number): number => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const readClockMs = (): number => performance.now();

const stepGalaxyPointer = (
  cur: GalaxyPointerState,
  target: GalaxyPointerState,
  alpha = 0.08
): GalaxyPointerState => ({
  x: lerp(cur.x, target.x, alpha),
  y: lerp(cur.y, target.y, alpha),
  active: lerp(cur.active, target.active, alpha),
});

const getDocRoot = (): Element | null =>
  typeof globalThis.document === 'undefined'
    ? null
    : globalThis.document.documentElement;

const asElement = (n: unknown): Element | null =>
  typeof globalThis.Element !== 'undefined' && n instanceof globalThis.Element
    ? n
    : null;

const styleTarget = (c: GalaxyCanvasHost): Element | null =>
  asElement(c) ?? getDocRoot();

function sampleThemePalette(canvas: GalaxyCanvasHost): GalaxyPalette {
  const el = styleTarget(canvas);
  if (!el || typeof globalThis.getComputedStyle !== 'function') {
    return galaxyShaders.DEFAULT_GALAXY_PALETTE;
  }
  const cs = globalThis.getComputedStyle(el);
  return galaxyShaders.resolveGalaxyPalette((k) => cs.getPropertyValue(k));
}

const requestTick = (cb: (ms: number) => void): number =>
  typeof globalThis.requestAnimationFrame === 'function'
    ? globalThis.requestAnimationFrame(cb)
    : Number(setTimeout(() => cb(readClockMs()), 16));

function cancelTick(id: number): void {
  if (typeof globalThis.cancelAnimationFrame === 'function') {
    return globalThis.cancelAnimationFrame(id);
  }
  clearTimeout(id);
}

const resolveResizeEl = (c: GalaxyCanvasHost): Element | null =>
  c.parentElement ?? asElement(c);

function watchResize(
  canvas: GalaxyCanvasHost,
  onResize: (w: number, h: number) => void
): () => void {
  const host = resolveResizeEl(canvas);
  const Ro = globalThis.ResizeObserver;
  if (!host || typeof Ro !== 'function') return () => undefined;
  const obs = new Ro((list) =>
    list.forEach((e) => onResize(e.contentRect.width, e.contentRect.height))
  );
  obs.observe(host);
  return () => obs.disconnect();
}

function watchTheme(onTheme: () => void): () => void {
  const docRoot = getDocRoot();
  const Mo = globalThis.MutationObserver;
  if (!docRoot || typeof Mo !== 'function') return () => undefined;
  const obs = new Mo(() => onTheme());
  obs.observe(docRoot, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-color-mode', 'style'],
  });
  return () => obs.disconnect();
}

function stopRaf(raf: Map<'id', number>): void {
  const curId = raf.get('id');
  if (curId !== undefined) cancelTick(curId);
  raf.delete('id');
}

const FRAME_BUDGET_MS = 33;
const isDocHidden = (): boolean => Boolean(globalThis.document?.hidden);

function drawDriverFrame(ctx: DriverCtx, nowMs: number): void {
  const cur = ctx.get();
  const frozen = cur.cfg.disableAnimation;
  const sec = frozen ? cur.lastSec : (nowMs - cur.startMs) * 0.001;
  const smooth = frozen
    ? cur.target
    : stepGalaxyPointer(cur.smooth, cur.target);
  ctx.put({ ...cur, smooth, lastSec: sec, lastDrawMs: nowMs });
  ctx.renderer.setPointer(smooth);
  ctx.renderer.render(sec);
}

const shouldDrawTick = (ctx: DriverCtx, ms: number): boolean =>
  !isDocHidden() && ms - ctx.get().lastDrawMs >= FRAME_BUDGET_MS;

function syncDriverLoop(ctx: DriverCtx): void {
  stopRaf(ctx.raf);
  const tick = (ms: number): void => {
    if (shouldDrawTick(ctx, ms)) drawDriverFrame(ctx, ms);
    ctx.raf.set('id', requestTick(tick));
  };
  if (!ctx.get().cfg.disableAnimation) ctx.raf.set('id', requestTick(tick));
}

function makeDriverCtx(renderer: GalaxyRenderer, cfg: GalaxyConfig): DriverCtx {
  const now = readClockMs();
  const slot: RuntimeSlot = {
    cfg,
    target: CENTER_PTR,
    smooth: CENTER_PTR,
    startMs: now,
    lastSec: 0,
    lastDrawMs: now,
  };
  const state = new Set<RuntimeSlot>([slot]);
  return {
    renderer,
    get: () => [...state][0],
    put: (s) => void (state.clear(), state.add(s)),
    raf: new Map<'id', number>(),
  };
}

function updateDriverCfg(ctx: DriverCtx, cfg: GalaxyConfig): void {
  ctx.put({ ...ctx.get(), cfg });
  ctx.renderer.setConfig(cfg);
  drawDriverFrame(ctx, readClockMs());
  syncDriverLoop(ctx);
}

function updateDriverPtr(ctx: DriverCtx, target: GalaxyPointerState): void {
  ctx.put({ ...ctx.get(), target });
  if (ctx.get().cfg.disableAnimation) drawDriverFrame(ctx, readClockMs());
}

function bindObservers(ctx: DriverCtx, canvas: GalaxyCanvasHost): () => void {
  const redraw = () => drawDriverFrame(ctx, readClockMs());
  const unResize = watchResize(
    canvas,
    (w, h) => (ctx.renderer.resize(w, h), redraw())
  );
  const unTheme = watchTheme(
    () => (ctx.renderer.setPalette(sampleThemePalette(canvas)), redraw())
  );
  return () => (unResize(), unTheme());
}

function createLoopDriver(
  renderer: GalaxyRenderer,
  canvas: GalaxyCanvasHost,
  initialCfg: GalaxyConfig
): GalaxyInstance {
  const ctx = makeDriverCtx(renderer, initialCfg);
  const stopObs = bindObservers(ctx, canvas);
  drawDriverFrame(ctx, ctx.get().startMs);
  syncDriverLoop(ctx);
  return {
    updateConfig: (cfg) => updateDriverCfg(ctx, cfg),
    setTargetPointer: (target) => updateDriverPtr(ctx, target),
    renderFrame: (ms) => drawDriverFrame(ctx, ms),
    destroy: () => (stopRaf(ctx.raf), stopObs(), renderer.destroy()),
  };
}

const findRoot = (c: GalaxyCanvasHost): Element | null =>
  c.closest ? c.closest('.galaxy_root') : (c.parentElement ?? null);

function bindRegistry(
  c: GalaxyCanvasHost,
  root: Element | null,
  inst: GalaxyInstance
): () => void {
  INSTANCES.set(c, inst);
  if (root) INSTANCES.set(root, inst);
  return () => (
    INSTANCES.delete(c),
    root ? INSTANCES.delete(root) : undefined,
    inst.destroy()
  );
}

const DEFAULT_CFG = galaxyShaders.resolveGalaxyConfig({});

function markFallback(root: Element | null): undefined {
  if (root) root.setAttribute('data-mode', 'fallback');
  return undefined;
}

function mount(
  canvas: GalaxyCanvasHost | null,
  cfg: GalaxyConfig
): (() => void) | undefined {
  if (!canvas) return undefined;
  const root = findRoot(canvas);
  const renderer = galaxyWebgl.createGalaxyRenderer({
    canvas,
    config: cfg,
    palette: sampleThemePalette(canvas),
  });
  return renderer
    ? bindRegistry(canvas, root, createLoopDriver(renderer, canvas, cfg))
    : markFallback(root);
}

const mountCanvas = (c: GalaxyCanvasHost | null): (() => void) | undefined =>
  mount(c, DEFAULT_CFG);

const getInstance = (h: object | null | undefined) =>
  h ? INSTANCES.get(h) : undefined;

const syncRoot = (h: object | null | undefined, cfg: GalaxyConfig): void =>
  getInstance(h)?.updateConfig(cfg);

const readRect = (ev: GalaxyPointerEvent): GalaxyRect | undefined =>
  ev.currentTarget?.getBoundingClientRect?.();

function applyPtr(
  inst: GalaxyInstance | undefined,
  ev: GalaxyPointerEvent,
  r: GalaxyRect | undefined
): void {
  if (!inst || !r) return;
  const x = clampUnit((ev.clientX - r.left) / Math.max(1, r.width));
  const y = clampUnit(1 - (ev.clientY - r.top) / Math.max(1, r.height));
  inst.setTargetPointer({ x, y, active: 1 });
}

function handlePointerMove(
  host: object | null | undefined,
  enabled: boolean,
  ev: GalaxyPointerEvent
): void {
  if (enabled) applyPtr(getInstance(host), ev, readRect(ev));
}

const handlePointerLeave = (host: object | null | undefined): void =>
  getInstance(host)?.setTargetPointer(CENTER_PTR);

export const galaxyRuntime = {
  stepGalaxyPointer,
  mount,
  mountCanvas,
  syncRoot,
  handlePointerMove,
  handlePointerLeave,
  getInstance,
} as const;
