import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Map3D } from '../../src/components/molecules/map.tsx';
import { mapRuntime } from '../../src/theme/map-runtime.ts';

describe('Map3D Molecule', () => {
  it('renders foldable Accordeon 3D map with MapPin anchor and controls', () => {
    const html = renderToStaticMarkup(
      <Map3D
        id="campus-map"
        pinLabel="Campus Paris-Saclay"
        showControls={true}
        className="custom_map"
      />
    );
    expect(html).toContain('id="campus-map"');
    expect(html).toContain('class="map_root custom_map"');
    expect(html).toContain('data-testid="map-3d"');
    expect(html).toContain('data-testid="map-accordeon"');
    expect(html).toContain(
      'aria-label="Campus Paris-Saclay — Interactive 3D vector map"'
    );
    expect(html).toContain('data-testid="map-canvas-host"');
    expect(html).toContain('data-testid="map-pin-anchor"');
    expect(html).toContain('Campus Paris-Saclay');
    expect(html).toContain('data-testid="map-controls"');
    expect(html).toContain('data-testid="map-toggle-fold"');
    expect(html).toContain('data-testid="map-zoom-in"');
    expect(html).toContain('data-testid="map-zoom-out"');
    expect(html).toContain('data-testid="map-reset"');
  });

  it('renders non-foldable mode, French labels, and WebGL fallback cleanly', () => {
    const flatHtml = renderToStaticMarkup(
      <Map3D foldable={false} showPin={false} locale="fr" />
    );
    expect(flatHtml).toContain('class="map_root"');
    expect(flatHtml).not.toContain('data-testid="map-accordeon"');
    expect(flatHtml).not.toContain('data-testid="map-pin-anchor"');
    expect(flatHtml).not.toContain('data-testid="map-controls"');
    expect(flatHtml).toContain('Carte vectorielle 3D interactive');

    const fbHtml = renderToStaticMarkup(
      <Map3D
        disableWebGL={true}
        showControls={true}
        foldable={false}
        latitude={48.8584}
        longitude={2.2945}
        pinLabel="Tour Eiffel"
      />
    );
    expect(fbHtml).toContain('data-testid="map-fallback"');
    expect(fbHtml).not.toContain('data-testid="map-controls"');
    expect(fbHtml).toContain('48.8584, 2.2945');
    expect(fbHtml).toContain('Tour Eiffel');
  });

  it('wires root ref sizing, stage click handler, and Accordeon toggle', () => {
    const toggled: boolean[] = [];
    const el = Map3D({
      width: 480,
      height: 300,
      showControls: true,
      onFoldChange: (f) => toggled.push(f),
    });
    const setProps: Record<string, string> = {};
    (
      el.props as {
        readonly ref?: (
          n: {
            style: { setProperty: (k: string, v: string) => void };
          } | null
        ) => void;
      }
    ).ref?.({
      style: {
        setProperty: (k, v) => {
          setProps[k] = v;
        },
      },
    });
    (el.props as { readonly ref?: (n: null) => void }).ref?.(null);
    expect(setProps['--map-width']).toBe('480px');
    expect(setProps['--map-height']).toBe('300px');

    const [acc, , controls] = (
      el.props as {
        readonly children: [
          {
            props: {
              mode?: string;
              onToggle?: (f: boolean) => void;
              children: {
                props: {
                  children: [
                    unknown,
                    { props: { ref?: (n: null) => void } },
                    unknown,
                  ];
                };
              };
            };
          },
          unknown,
          {
            props: {
              children: {
                props: { onClick?: (e: { currentTarget: null }) => void };
              }[];
            };
          },
        ];
      }
    ).children;
    const mountSpy = vi.spyOn(mapRuntime, 'mountHost');
    const actionSpy = vi.spyOn(mapRuntime, 'runAction');
    acc.props.onToggle?.(false);
    acc.props.children.props.children[1].props.ref?.(null);
    controls.props.children[0]?.props.onClick?.({ currentTarget: null });
    expect(mountSpy).toHaveBeenCalledWith(null, expect.any(Object), {
      onFoldChange: expect.any(Function),
    });
    expect(actionSpy).toHaveBeenCalledWith(null, 'toggle-fold');
    mountSpy.mockRestore();
    actionSpy.mockRestore();
    expect(toggled).toEqual([false]);
    expect(acc.props.mode).toBe('mesh');
  });

  it('handles optional dimensions and omitted fold callback cleanly', () => {
    const noCbEl = Map3D({ showControls: true });
    const noDimProps: Record<string, string> = {};
    (
      noCbEl.props as {
        readonly ref?: (n: {
          style: { setProperty: (k: string, v: string) => void };
        }) => void;
      }
    ).ref?.({
      style: {
        setProperty: (k, v) => {
          noDimProps[k] = v;
        },
      },
    });
    expect(Object.keys(noDimProps)).toEqual([]);
    const [noCbAcc] = (
      noCbEl.props as {
        readonly children: [{ props: { onToggle?: (f: boolean) => void } }];
      }
    ).children;
    noCbAcc.props.onToggle?.(true);
  });
});
