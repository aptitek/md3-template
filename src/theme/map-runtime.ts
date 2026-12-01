import * as maplibregl from 'maplibre-gl';
import type {
  MapOptions,
  MarkerOptions,
  StyleSpecification,
} from 'maplibre-gl';
import { mapState } from './map-state';
import { mapStyle } from './map-style';

export { mapState, mapStyle };

type MapResolved = ReturnType<typeof mapState.resolveState>;
type CameraOpts = {
  readonly center?: [number, number];
  readonly zoom?: number;
  readonly pitch?: number;
  readonly bearing?: number;
  readonly duration?: number;
};
type MapInstanceLike = {
  readonly easeTo: (o: CameraOpts) => void;
  readonly flyTo: (o: CameraOpts) => void;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
  readonly resize: () => void;
  readonly remove: () => void;
};
type MapDomNode = {
  readonly getAttribute: (name: string) => string | null;
  readonly setAttribute: (name: string, value: string) => void;
  readonly querySelector?: (sel: string) => MapDomNode | null;
  readonly closest?: (sel: string) => MapDomNode | null;
  readonly addEventListener?: (
    t: string,
    fn: (e: { readonly stopPropagation: () => void }) => void
  ) => void;
};
type MapMountSpec = {
  readonly container: HTMLElement;
  readonly state: MapResolved;
  readonly style: string | StyleSpecification;
  readonly pinEl: MapDomNode | null;
};
type MapFactory = { readonly mount: (spec: MapMountSpec) => MapInstanceLike };
type MapEntry = {
  readonly map: MapInstanceLike;
  readonly root: MapDomNode;
  readonly state: MapResolved;
  readonly onFoldChange?: (f: boolean) => void;
};
type MountOpts = {
  readonly factory?: MapFactory;
  readonly onFoldChange?: (f: boolean) => void;
};

const HOST_ENTRIES = new WeakMap<MapDomNode, MapEntry>();
const ROOT_ENTRIES = new WeakMap<MapDomNode, MapEntry>();

const initPitch = (s: MapResolved): number => (s.startsFolded ? 0 : s.pitch);
const initBearing = (s: MapResolved): number =>
  s.startsFolded ? 0 : s.bearing;

type MapLibLike<M extends MapInstanceLike = MapInstanceLike> = {
  readonly Map: new (opts: MapOptions) => M;
  readonly Marker: new (opts: MarkerOptions) => {
    readonly setLngLat: (ll: [number, number]) => {
      readonly addTo: (m: M) => unknown;
    };
  };
};

const asHtmlEl = (el: MapDomNode | null): HTMLElement | undefined =>
  typeof HTMLElement !== 'undefined' && el instanceof HTMLElement
    ? el
    : undefined;

const canAttachPin = <M extends MapInstanceLike>(
  lib: MapLibLike<M>,
  pinEl: MapDomNode | null,
  htmlPin: HTMLElement | undefined
): boolean => Boolean(pinEl && (htmlPin || !Object.is(lib, maplibregl)));

function addDomMarker<M extends MapInstanceLike>(
  lib: MapLibLike<M>,
  map: M,
  spec: { readonly state: MapResolved; readonly pinEl: MapDomNode | null }
): void {
  const htmlPin = asHtmlEl(spec.pinEl);
  if (!canAttachPin(lib, spec.pinEl, htmlPin)) return;
  new lib.Marker({ element: htmlPin, anchor: 'bottom' })
    .setLngLat([spec.state.lon, spec.state.lat])
    .addTo(map);
}

function createDefaultFactory<M extends MapInstanceLike>(
  lib: MapLibLike<M>
): MapFactory {
  return {
    mount: ({ container, state, style, pinEl }) => {
      const map = new lib.Map({
        container,
        style,
        center: [state.lon, state.lat],
        zoom: state.zoom,
        pitch: initPitch(state),
        bearing: initBearing(state),
        maxPitch: state.maxPitch,
        interactive: state.interactive,
        attributionControl: false,
        canvasContextAttributes: {
          preserveDrawingBuffer: true,
          antialias: true,
        },
      });
      addDomMarker(lib, map, { state, pinEl });
      return map;
    },
  };
}

const defaultFactory: MapFactory = createDefaultFactory(maplibregl);

function setFoldedAttrs(root: MapDomNode, folded: boolean): void {
  root.setAttribute('data-folded', String(folded));
  const acc = root.querySelector ? root.querySelector('.accordeon_root') : null;
  if (!acc) return;
  acc.setAttribute('data-folded', String(folded));
  acc.setAttribute('aria-expanded', String(!folded));
}

function applyTilt(entry: MapEntry, folded: boolean): void {
  if (folded) {
    entry.map.easeTo({ pitch: 0, bearing: 0, duration: 280 });
    return;
  }
  setTimeout(() => {
    entry.map.resize();
    entry.map.easeTo({
      pitch: entry.state.pitch,
      bearing: entry.state.bearing,
      duration: 1350,
    });
  }, 620);
}

function setFoldState(entry: MapEntry, folded: boolean): void {
  setFoldedAttrs(entry.root, folded);
  applyTilt(entry, folded);
  entry.onFoldChange?.(folded);
}

const findPin = (root: MapDomNode, showPin: boolean): MapDomNode | null =>
  showPin && root.querySelector ? root.querySelector('.map_pin_anchor') : null;
const pickFactory = (opts?: MountOpts): MapFactory =>
  opts?.factory ?? defaultFactory;

function bindClickStop(host: MapDomNode, root: MapDomNode): void {
  host.addEventListener?.('click', (e) => {
    if (root.getAttribute('data-folded') !== 'true') e.stopPropagation();
  });
}

function createEntry(
  host: HTMLElement,
  state: MapResolved,
  opts?: MountOpts
): MapEntry | null {
  const root = closestRoot(host);
  if (!root) return null;
  const map = pickFactory(opts).mount({
    container: host,
    state,
    style: mapState.resolveStyleSpec(state),
    pinEl: findPin(root, state.showPin),
  });
  bindClickStop(host, root);
  return { map, root, state, onFoldChange: opts?.onFoldChange };
}

function scheduleAutoUnfold(entry: MapEntry): void {
  if (!entry.state.startsFolded || entry.state.initialFolded) return;
  setTimeout(() => setFoldState(entry, false), 260);
}

const isSkipped = (host: HTMLElement, st: MapResolved): boolean =>
  st.disableWebGL || HOST_ENTRIES.has(host);

function registerEntry(host: HTMLElement, entry: MapEntry | null): void {
  if (!entry) return;
  HOST_ENTRIES.set(host, entry);
  ROOT_ENTRIES.set(entry.root, entry);
  scheduleAutoUnfold(entry);
}

function mountHost(
  host: HTMLElement | null,
  state: MapResolved,
  opts?: MountOpts
): void {
  if (!host || isSkipped(host, state)) return;
  registerEntry(host, createEntry(host, state, opts));
}

const isObj = (v: unknown): boolean => Boolean(v && typeof v === 'object');
function closestRoot(
  target: EventTarget | null | undefined
): MapDomNode | null {
  if (!isObj(target)) return null;
  const fn = Reflect.get(Object(target), 'closest');
  return typeof fn === 'function' ? fn.call(target, '.map_root') : null;
}

const findEntry = (target: EventTarget | null | undefined): MapEntry | null => {
  const root = closestRoot(target);
  return root ? (ROOT_ENTRIES.get(root) ?? null) : null;
};

const ACTION_MAP: Readonly<
  Record<
    'zoom-in' | 'zoom-out' | 'reset' | 'toggle-fold',
    (e: MapEntry) => void
  >
> = {
  'zoom-in': (e) => e.map.zoomIn(),
  'zoom-out': (e) => e.map.zoomOut(),
  reset: (e) => {
    setFoldedAttrs(e.root, false);
    e.map.flyTo({
      center: [e.state.lon, e.state.lat],
      zoom: e.state.zoom,
      pitch: e.state.pitch,
      bearing: e.state.bearing,
    });
  },
  'toggle-fold': (e) =>
    setFoldState(e, e.root.getAttribute('data-folded') !== 'true'),
};

function runAction(
  target: EventTarget | null | undefined,
  action: 'zoom-in' | 'zoom-out' | 'reset' | 'toggle-fold'
): void {
  const entry = findEntry(target);
  if (entry) ACTION_MAP[action](entry);
}

export const mapRuntime = { mountHost, runAction, createDefaultFactory };
