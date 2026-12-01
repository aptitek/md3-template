import type { StyleSpecification } from 'maplibre-gl';
import {
  DEFAULT_THEME,
  DEFAULT_THEME_MODE,
  type ThemeMode,
  type ThemeName,
} from '../tokens/md3';
import { mapStyle } from './map-style';

export type MapProps = {
  readonly id?: string;
  readonly coordinates?: { readonly lat: number; readonly lon: number };
  readonly latitude?: number;
  readonly longitude?: number;
  readonly zoom?: number;
  readonly pitch?: number;
  readonly bearing?: number;
  readonly maxPitch?: number;
  readonly theme?: ThemeName;
  readonly mode?: ThemeMode;
  readonly mapStyle?: string | StyleSpecification;
  readonly providerUrl?: string;
  readonly enable3dBuildings?: boolean;
  readonly showPin?: boolean;
  readonly pinLabel?: string;
  readonly pinColor?: string;
  readonly interactive?: boolean;
  readonly foldable?: boolean;
  readonly initialFolded?: boolean;
  readonly unfoldOnLoad?: boolean;
  readonly showControls?: boolean;
  readonly disableWebGL?: boolean;
  readonly width?: string | number;
  readonly height?: string | number;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly className?: string;
  readonly dataTestId?: string;
  readonly onFoldChange?: (isFolded: boolean) => void;
};

type MapResolved = Record<
  'lat' | 'lon' | 'zoom' | 'pitch' | 'bearing' | 'maxPitch',
  number
> &
  Record<
    | 'showPin'
    | 'interactive'
    | 'foldable'
    | 'initialFolded'
    | 'unfoldOnLoad'
    | 'showControls'
    | 'enable3dBuildings'
    | 'disableWebGL'
    | 'startsFolded',
    boolean
  > & {
    readonly theme?: ThemeName;
    readonly mode?: ThemeMode;
    readonly mapStyle?: string | StyleSpecification;
    readonly providerUrl?: string;
  };

const DEFAULT_COORDS = { lat: 48.7118, lon: 2.1698 } as const;

const readDocAttr = (attr: string): string | null =>
  typeof document === 'undefined'
    ? null
    : document.documentElement.getAttribute(attr);
const resolveTheme = (t?: ThemeName): ThemeName =>
  t ?? (readDocAttr('data-theme') === 'debug' ? 'debug' : DEFAULT_THEME);
const resolveMode = (m?: ThemeMode): ThemeMode =>
  m ??
  (readDocAttr('data-color-mode') === 'dark' ? 'dark' : DEFAULT_THEME_MODE);

function resolveStyleSpec(state: MapResolved): string | StyleSpecification {
  if (state.mapStyle) return state.mapStyle;
  return mapStyle.buildMapStyle({
    theme: resolveTheme(state.theme),
    mode: resolveMode(state.mode),
    providerUrl: state.providerUrl,
    enable3dBuildings: state.enable3dBuildings,
  });
}

const resolveLat = (p: MapProps): number =>
  p.coordinates ? p.coordinates.lat : (p.latitude ?? DEFAULT_COORDS.lat);
const resolveLon = (p: MapProps): number =>
  p.coordinates ? p.coordinates.lon : (p.longitude ?? DEFAULT_COORDS.lon);
const resolveZoomPitch = (p: MapProps) => ({
  zoom: p.zoom ?? 15.2,
  pitch: p.pitch ?? 55,
});
const resolveBearMax = (p: MapProps) => ({
  bearing: p.bearing ?? -25,
  maxPitch: p.maxPitch ?? 85,
});
const startsFoldedOf = (f: boolean, init: boolean, auto: boolean): boolean =>
  f && (init || auto);

function resolveFold(p: MapProps) {
  const foldable = p.foldable ?? true;
  const initialFolded = Boolean(p.initialFolded);
  const unfoldOnLoad = p.unfoldOnLoad ?? true;
  return {
    foldable,
    initialFolded,
    unfoldOnLoad,
    startsFolded: startsFoldedOf(foldable, initialFolded, unfoldOnLoad),
  };
}

const resolvePinInter = (p: MapProps) => ({
  showPin: p.showPin ?? true,
  interactive: p.interactive ?? true,
});
const hasWebGl2 = (): boolean => {
  if (typeof globalThis.document === 'undefined') return true;
  const cvs = globalThis.document.createElement('canvas');
  return Boolean(cvs.getContext('webgl2'));
};

const resolveVisualFlags = (p: MapProps) => ({
  showControls: Boolean(p.showControls),
  enable3dBuildings: p.enable3dBuildings ?? true,
  disableWebGL: Boolean(p.disableWebGL) || !hasWebGl2(),
});

const resolveState = (p: MapProps): MapResolved => ({
  lat: resolveLat(p),
  lon: resolveLon(p),
  ...resolveZoomPitch(p),
  ...resolveBearMax(p),
  ...resolveFold(p),
  ...resolvePinInter(p),
  ...resolveVisualFlags(p),
  theme: p.theme,
  mode: p.mode,
  mapStyle: p.mapStyle,
  providerUrl: p.providerUrl,
});

const formatDim = (val?: string | number): string | undefined =>
  typeof val === 'number' ? `${val}px` : val;
const formatCoords = (lat: number, lon: number): string =>
  `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

const MAP_CONTROLS = [
  {
    action: 'toggle-fold' as const,
    icon: 'unfold_more',
    key: 'mapToggleFold' as const,
    cls: 'map_control_btn',
  },
  {
    action: 'zoom-in' as const,
    icon: 'add',
    key: 'mapZoomIn' as const,
    cls: 'map_control_btn map_control_nav',
  },
  {
    action: 'zoom-out' as const,
    icon: 'remove',
    key: 'mapZoomOut' as const,
    cls: 'map_control_btn map_control_nav',
  },
  {
    action: 'reset' as const,
    icon: 'restart_alt',
    key: 'mapReset' as const,
    cls: 'map_control_btn map_control_nav',
  },
] as const;

export const mapState = {
  DEFAULT_COORDS,
  MAP_CONTROLS,
  resolveState,
  resolveStyleSpec,
  formatDim,
  formatCoords,
};
