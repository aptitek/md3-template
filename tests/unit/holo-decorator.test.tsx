import { renderToStaticMarkup } from 'react-dom/server';
import { Box } from 'styled-system/jsx';
import { describe, expect, it } from 'vitest';
import {
  HoloDecorator,
  type HoloCardHost,
  type HoloHost,
  type HoloRect,
} from '../../src/components/atoms/holo-decorator.tsx';

function createMockHoloHost(options?: {
  readonly elementRect?: HoloRect;
  readonly cardRect?: HoloRect | null;
}): {
  readonly host: HoloHost;
  readonly card: HoloCardHost | null;
  readonly getVars: () => Readonly<Record<string, string>>;
  readonly getSelectors: () => readonly string[];
  readonly setRects: (elementRect: HoloRect, cardRect: HoloRect) => void;
} {
  const vars: Record<string, string> = {};
  const selectors: string[] = [];
  let currentElRect: HoloRect = options?.elementRect ?? {
    left: 150,
    top: 80,
    width: 100,
    height: 40,
  };
  let currentCardRect: HoloRect | null =
    options?.cardRect === undefined
      ? { left: 50, top: 30, width: 300, height: 200 }
      : options.cardRect;

  const card: HoloCardHost | null = currentCardRect
    ? {
        getBoundingClientRect: () =>
          currentCardRect ?? { left: 0, top: 0, width: 0, height: 0 },
      }
    : null;

  const host: HoloHost = {
    style: {
      setProperty: (k: string, v: string) => {
        vars[k] = v;
      },
    },
    getBoundingClientRect: () => currentElRect,
    closest: (selector: string) => {
      selectors.push(selector);
      return card;
    },
  };

  return {
    host,
    card,
    getVars: () => vars,
    getSelectors: () => selectors,
    setRects: (nextEl: HoloRect, nextCard: HoloRect) => {
      currentElRect = nextEl;
      currentCardRect = nextCard;
    },
  };
}

describe('HoloDecorator Atom (Holographic Foil & Mask Decorator)', () => {
  it('renders child element unmodified when active is false', () => {
    const html = renderToStaticMarkup(
      <HoloDecorator active={false} type="text" className="custom-inactive">
        <Box data-testid="plain-child">Plain Content</Box>
      </HoloDecorator>
    );

    expect(html).toContain('data-testid="plain-child"');
    expect(html).toContain('Plain Content');
    expect(html).not.toContain('holo-decorator_text');
    expect(html).not.toContain('holo-decorator_image');
    expect(html).not.toContain('data-testid="holo-decorator"');
  });

  it('renders text mode wrapper by default and merges custom className, id, and dataTestId', () => {
    const defaultHtml = renderToStaticMarkup(
      <HoloDecorator>
        <Box>Shimmering Text</Box>
      </HoloDecorator>
    );

    expect(defaultHtml).toContain('holo-decorator_text');
    expect(defaultHtml).not.toContain('holo-decorator_image');
    expect(defaultHtml).toContain('data-testid="holo-decorator"');
    expect(defaultHtml).toContain('Shimmering Text');

    const customHtml = renderToStaticMarkup(
      <HoloDecorator
        id="holo-headline"
        dataTestId="custom-holo"
        active={true}
        type="text"
        className="custom-shine"
      >
        <Box>Custom Shine</Box>
      </HoloDecorator>
    );

    expect(customHtml).toContain('id="holo-headline"');
    expect(customHtml).toContain('data-testid="custom-holo"');
    expect(customHtml).toContain('holo-decorator_text custom-shine');
  });

  it('renders image mode wrapper when type is image', () => {
    const imageHtml = renderToStaticMarkup(
      <HoloDecorator active={true} type="image" maskUrl="logo.svg">
        <Box>Image Child</Box>
      </HoloDecorator>
    );

    expect(imageHtml).toContain('holo-decorator_image');
    expect(imageHtml).not.toContain('holo-decorator_text');
    expect(imageHtml).toContain('Image Child');
  });

  it('handles null ref, standalone elements without parent card, and maskUrl formatting variants', () => {
    const defaultEl = HoloDecorator({
      children: <Box />,
    });
    expect(defaultEl.props.ref?.(null)).toBeUndefined();

    const standaloneMock = createMockHoloHost({ cardRect: null });
    const standaloneCleanup = defaultEl.props.ref?.(standaloneMock.host);
    expect(standaloneCleanup).toBeUndefined();
    expect(standaloneMock.getSelectors()).toEqual([
      '.physics-card,.physic-card,.flip-card',
    ]);
    expect(standaloneMock.getVars()).toEqual({
      '--holo-mask-size': 'contain',
    });

    const plainUrlEl = HoloDecorator({
      children: <Box />,
      type: 'image',
      maskUrl: 'badge.svg',
      maskSize: 'cover',
    });
    const plainUrlMock = createMockHoloHost({ cardRect: null });
    plainUrlEl.props.ref?.(plainUrlMock.host);
    expect(plainUrlMock.getVars()).toEqual({
      '--holo-mask-size': 'cover',
      '--holo-mask-url': 'url("badge.svg")',
    });

    const wrappedUrlEl = HoloDecorator({
      children: <Box />,
      type: 'image',
      maskUrl: 'url("already-wrapped.png")',
    });
    const wrappedUrlMock = createMockHoloHost({ cardRect: null });
    wrappedUrlEl.props.ref?.(wrappedUrlMock.host);
    expect(wrappedUrlMock.getVars()['--holo-mask-url']).toBe(
      'url("already-wrapped.png")'
    );

    const gradientEl = HoloDecorator({
      children: <Box />,
      type: 'image',
      maskUrl: 'radial-gradient(circle, var(--theme-on-surface), transparent)',
    });
    const gradientMock = createMockHoloHost({ cardRect: null });
    gradientEl.props.ref?.(gradientMock.host);
    expect(gradientMock.getVars()['--holo-mask-url']).toBe(
      'radial-gradient(circle, var(--theme-on-surface), transparent)'
    );
  });

  it('synchronizes card geometry offsets and manages ResizeObserver lifecycle', () => {
    const observed: HoloCardHost[] = [];
    const callbacks: Array<() => void> = [];
    let disconnectCount = 0;
    const originalResizeObserver = globalThis.ResizeObserver;

    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
      class MockResizeObserver {
        constructor(cb: () => void) {
          callbacks.push(cb);
        }
        observe(target: HoloCardHost) {
          observed.push(target);
        }
        disconnect() {
          disconnectCount += 1;
        }
      };

    try {
      const el = HoloDecorator({
        children: <Box />,
        type: 'text',
      });
      const mock = createMockHoloHost({
        elementRect: { left: 150, top: 80, width: 100, height: 40 },
        cardRect: { left: 50, top: 30, width: 300, height: 200 },
      });

      const cleanup = el.props.ref?.(mock.host);
      expect(typeof cleanup).toBe('function');
      expect(observed).toEqual([mock.card, mock.host]);
      expect(mock.getVars()).toEqual({
        '--holo-mask-size': 'contain',
        '--holo-bg-size-x': '300px',
        '--holo-bg-size-y': '200px',
        '--holo-offset-x': '100px',
        '--holo-offset-y': '50px',
      });

      mock.setRects(
        { left: 210, top: 95, width: 120, height: 45 },
        { left: 10, top: 25, width: 450, height: 260 }
      );
      callbacks[0]?.();
      expect(mock.getVars()).toEqual({
        '--holo-mask-size': 'contain',
        '--holo-bg-size-x': '450px',
        '--holo-bg-size-y': '260px',
        '--holo-offset-x': '200px',
        '--holo-offset-y': '70px',
      });

      cleanup?.();
      expect(disconnectCount).toBe(1);
    } finally {
      globalThis.ResizeObserver = originalResizeObserver;
    }
  });

  it('synchronizes initial card offsets and returns undefined when ResizeObserver is unavailable', () => {
    const originalResizeObserver = globalThis.ResizeObserver;
    delete (globalThis as unknown as { ResizeObserver?: unknown })
      .ResizeObserver;

    try {
      const el = HoloDecorator({
        children: <Box />,
      });
      const mock = createMockHoloHost({
        elementRect: { left: 90, top: 45, width: 80, height: 20 },
        cardRect: { left: 15, top: 5, width: 240, height: 160 },
      });

      const cleanup = el.props.ref?.(mock.host);
      expect(cleanup).toBeUndefined();
      expect(mock.getVars()).toEqual({
        '--holo-mask-size': 'contain',
        '--holo-bg-size-x': '240px',
        '--holo-bg-size-y': '160px',
        '--holo-offset-x': '75px',
        '--holo-offset-y': '40px',
      });
    } finally {
      globalThis.ResizeObserver = originalResizeObserver;
    }
  });
});
