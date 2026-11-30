import { M3eIcon } from '@m3e/react/icon';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  HoldButton,
  type HoldButtonBorderWidth,
  type HoldButtonHost,
} from '../../src/components/atoms/hold-button.tsx';

function createMockHoldHost(): {
  readonly host: HoldButtonHost;
  readonly getVars: () => Readonly<Record<string, string>>;
  readonly getAttr: (name: string) => string | null;
} {
  const vars: Record<string, string> = {};
  const attrs = new Map<string, string>([
    ['data-shape', 'rounded'],
    ['data-holding', 'false'],
  ]);
  return {
    host: {
      shadowRoot: null,
      updateComplete: Promise.resolve(true),
      style: {
        setProperty: (k: string, v: string) => {
          vars[k] = v;
        },
      },
      getAttribute: (name: string) => attrs.get(name) ?? null,
      setAttribute: (name: string, value: string) => {
        attrs.set(name, value);
      },
    },
    getVars: () => vars,
    getAttr: (name: string) => attrs.get(name) ?? null,
  };
}

function readBorderWidthVar(borderWidth?: HoldButtonBorderWidth): string {
  const el = HoldButton({ borderWidth });
  const mock = createMockHoldHost();
  el.props.ref?.(mock.host);
  return mock.getVars()['--hold-border-width'];
}

describe('HoldButton Atom (Radial Cone Border & Expressive M3 Shapes)', () => {
  it('resolves borderWidth presets and clamps numeric border widths to >= 0', () => {
    expect(readBorderWidthVar()).toBe('3px');
    expect(readBorderWidthVar('none')).toBe('0px');
    expect(readBorderWidthVar('thin')).toBe('1px');
    expect(readBorderWidthVar('medium')).toBe('2px');
    expect(readBorderWidthVar('thick')).toBe('3px');
    expect(readBorderWidthVar('heavy')).toBe('4px');
    expect(readBorderWidthVar(6)).toBe('6px');
    expect(readBorderWidthVar(0)).toBe('0px');
    expect(readBorderWidthVar(-4)).toBe('0px');
  });

  it('renders M3eButton directly with resolved M3 shape aliases and morphs targetShape on hold', () => {
    const defaultHtml = renderToStaticMarkup(<HoldButton />);
    expect(defaultHtml).toContain('m3e-button');
    expect(defaultHtml).toContain('class="hold_button"');
    expect(defaultHtml).toContain('data-shape="rounded"');
    expect(defaultHtml).toContain('data-holding="false"');
    expect(defaultHtml).toContain('data-disabled="false"');
    expect(defaultHtml).toContain('data-testid="me3-hold-button"');
    expect(defaultHtml).toContain('aria-label="Hold to confirm action"');
    expect(defaultHtml).toContain('>Hold to confirm action<');
    expect(defaultHtml).not.toContain('hold-button-icon');
    expect(defaultHtml).not.toContain('hold-button-trailing-icon');
    expect(defaultHtml).not.toContain('<svg');

    expect(
      renderToStaticMarkup(<HoldButton shape="4-leaf-clover" />)
    ).toContain('data-shape="4-leaf-clover"');
    expect(renderToStaticMarkup(<HoldButton shape="sunny" />)).toContain(
      'data-shape="sunny"'
    );

    const morphEl = HoldButton({
      shape: '4-sided-cookie',
      targetShape: '4-leaf-clover',
    });
    const morphMock = createMockHoldHost();
    morphEl.props.onPointerDown?.({ button: 0, currentTarget: morphMock.host });
    expect(morphMock.getAttr('data-shape')).toBe('4-leaf-clover');
    morphEl.props.onPointerUp?.({ currentTarget: morphMock.host });
    expect(morphMock.getAttr('data-shape')).toBe('4-sided-cookie');

    const customFrHtml = renderToStaticMarkup(
      <HoldButton
        id="confirm-delete"
        variant="outlined"
        size="large"
        shape="square"
        disabled={true}
        locale="fr"
        icon="touch_app"
        trailingIcon="check"
        dataTestId="fr-hold-btn"
      />
    );
    expect(customFrHtml).toContain('id="confirm-delete"');
    expect(customFrHtml).toContain('data-shape="square"');
    expect(customFrHtml).toContain('data-disabled="true"');
    expect(customFrHtml).toContain('data-testid="fr-hold-btn"');
    expect(customFrHtml).toContain(
      'aria-label="Maintenir pour valider cette opération"'
    );
    expect(customFrHtml).toContain('>Maintenir pour valider cette opération<');
    expect(customFrHtml).toContain('slot="icon"');
    expect(customFrHtml).toContain('data-testid="hold-button-icon"');
    expect(customFrHtml).toContain('<m3e-icon');
    expect(customFrHtml).toContain('slot="trailing-icon"');
    expect(customFrHtml).toContain('data-testid="hold-button-trailing-icon"');
    expect(customFrHtml.match(/<m3e-icon/g)).toHaveLength(2);

    const customNodeHtml = renderToStaticMarkup(
      <HoldButton
        ariaLabel="Custom Hold"
        icon={<M3eIcon name="lock" data-custom="start-lock" />}
        trailingIcon={<M3eIcon name="done" data-custom="end-done" />}
      >
        <span>Custom Child Text</span>
      </HoldButton>
    );
    expect(customNodeHtml).toContain('aria-label="Custom Hold"');
    expect(customNodeHtml).toContain('<span>Custom Child Text</span>');
    expect(customNodeHtml).toContain('data-custom="start-lock"');
    expect(customNodeHtml).toContain('data-custom="end-done"');
  });
});
