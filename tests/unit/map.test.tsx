import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Map3D } from '../../src/components/molecules/map.tsx';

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
    expect(flatHtml).not.toContain('data-testid="map-accordeon"');
    expect(flatHtml).not.toContain('data-testid="map-pin-anchor"');
    expect(flatHtml).toContain('Carte vectorielle 3D interactive');

    const fbHtml = renderToStaticMarkup(
      <Map3D
        disableWebGL={true}
        foldable={false}
        latitude={48.8584}
        longitude={2.2945}
        pinLabel="Tour Eiffel"
      />
    );
    expect(fbHtml).toContain('data-testid="map-fallback"');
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

    const [acc, controls] = (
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
    acc.props.onToggle?.(false);
    acc.props.children.props.children[1].props.ref?.(null);
    controls.props.children[0]?.props.onClick?.({ currentTarget: null });
    expect(toggled).toEqual([false]);
    expect(acc.props.mode).toBe('mesh');
  });
});
