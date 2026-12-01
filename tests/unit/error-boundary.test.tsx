import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  hasExportedFunction,
  validateStrategicErrorBoundaries,
} from '../../scripts/lint-error-boundaries.ts';
import {
  ErrorBoundaryView,
  resolveErrorInfo,
  StrategicSectionBoundary,
} from '../../src/components/organisms/error-boundary.tsx';

describe('Strategic Error Boundary Component & Validator Gate', () => {
  it('resolves Error instances and empty Error messages across locales and dev/prod modes', () => {
    const err = new Error('Component timeout');
    const defaultDevInfo = resolveErrorInfo(err);
    expect(defaultDevInfo.status).toBe(500);
    expect(defaultDevInfo.message).toBe('Error');
    expect(defaultDevInfo.details).toBe('Component timeout');
    expect(defaultDevInfo.stack).toContain('Component timeout');

    const devInfo = resolveErrorInfo(err, 'en', true);
    expect(devInfo.status).toBe(500);
    expect(devInfo.message).toBe('Error');
    expect(devInfo.details).toBe('Component timeout');
    expect(devInfo.stack).toContain('Component timeout');

    const prodInfo = resolveErrorInfo(err, 'en', false);
    expect(prodInfo.status).toBe(500);
    expect(prodInfo.message).toBe('Error');
    expect(prodInfo.details).toBe('Component timeout');
    expect(prodInfo.stack).toBeUndefined();

    const emptyMessageErr = new Error('');
    const emptyInfo = resolveErrorInfo(emptyMessageErr, 'en', false);
    expect(emptyInfo.status).toBe(500);
    expect(emptyInfo.message).toBe('Error');
    expect(emptyInfo.details).toBe('An unexpected error occurred.');
    expect(emptyInfo.stack).toBeUndefined();

    const unknownFr = resolveErrorInfo('raw failure', 'fr', false);
    expect(unknownFr.status).toBe(500);
    expect(unknownFr.message).toBe('Erreur');
    expect(unknownFr.details).toBe('Une erreur inattendue est survenue.');
    expect(unknownFr.stack).toBeUndefined();
  });

  it('renders ErrorBoundaryView and StrategicSectionBoundary with severity variants, diagnostic attributes, and redacts stack in prod', () => {
    const withStackHtml = renderToStaticMarkup(
      <ErrorBoundaryView
        error={new Error('Stack trace check')}
        boundary="component:card"
        isDev={true}
      />
    );
    expect(withStackHtml).toContain('role="alert"');
    expect(withStackHtml).toContain('aria-label="Diagnostic error boundary"');
    expect(withStackHtml).toContain('data-error-boundary="component:card"');
    expect(withStackHtml).toContain('data-error-status="500"');
    expect(withStackHtml).toContain('data-error-severity="error"');
    expect(withStackHtml).toContain('m3e-card');
    expect(withStackHtml).toContain('md3-surface-card--size_md');
    expect(withStackHtml).toContain('[component:card]');
    expect(withStackHtml).toContain('<h1 class="fs_xl fw_700">');
    expect(withStackHtml).toContain('<pre');

    const warningHtml = renderToStaticMarkup(
      <ErrorBoundaryView
        error={new Error('Degraded latency')}
        boundary="section:metrics"
        severity="warning"
        isDev={false}
        density="compact"
      />
    );
    expect(warningHtml).toContain('data-error-boundary="section:metrics"');
    expect(warningHtml).toContain('data-error-severity="warning"');
    expect(warningHtml).not.toContain('<pre');
    expect(warningHtml.match(/class="([^"]+)"/)?.[1]).not.toBe(
      withStackHtml.match(/class="([^"]+)"/)?.[1]
    );

    const infoHtml = renderToStaticMarkup(
      <ErrorBoundaryView
        error="String failure"
        boundary="section:widget"
        locale="fr"
        severity="info"
      />
    );
    expect(infoHtml).toContain('data-error-boundary="section:widget"');
    expect(infoHtml).toContain('data-error-severity="info"');
    expect(infoHtml).toContain('aria-label="Frontière d’erreur diagnostique"');
    expect(infoHtml).toContain('Erreur');
    expect(infoHtml).not.toContain('<pre');

    const healthySection = renderToStaticMarkup(
      <StrategicSectionBoundary boundary="section:cards">
        Healthy content
      </StrategicSectionBoundary>
    );
    expect(healthySection).toContain('data-boundary-scope="section:cards"');
    expect(healthySection).toContain('Healthy content');

    const failingSection = renderToStaticMarkup(
      <StrategicSectionBoundary
        boundary="section:cards"
        error={new Error('Section crashed')}
        locale="fr"
        severity="warning"
      >
        Healthy content
      </StrategicSectionBoundary>
    );
    expect(failingSection).toContain('data-error-boundary="section:cards"');
    expect(failingSection).toContain('data-error-severity="warning"');
    expect(failingSection).toContain('Section crashed');
    expect(failingSection).toContain('Erreur');
    expect(failingSection).toContain('<h1');
  });

  it('validates strategic error boundaries across the component library via lint-error-boundaries.ts', () => {
    const result = validateStrategicErrorBoundaries();
    expect(result.errors).toEqual([]);
    expect(result.exportedBoundaries).toEqual([
      'ErrorBoundaryView',
      'StrategicSectionBoundary',
      'resolveErrorInfo',
    ]);

    expect(
      hasExportedFunction(
        'export function ErrorBoundaryView() {}',
        'test.tsx',
        'ErrorBoundaryView'
      )
    ).toBe(true);
    expect(
      hasExportedFunction(
        'export const ErrorBoundaryView = () => null;',
        'test.tsx',
        'ErrorBoundaryView'
      )
    ).toBe(true);
    expect(
      hasExportedFunction(
        'function InternalOnly() {}',
        'test.tsx',
        'InternalOnly'
      )
    ).toBe(false);
  });
});
