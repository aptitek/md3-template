import { M3eCard } from '@m3e/react/card';
import type { ReactNode } from 'react';
import { cx, sva } from 'styled-system/css';
import { Box, panda } from 'styled-system/jsx';
import { surfaceCard } from 'styled-system/recipes';
import { DEFAULT_LOCALE } from '../../i18n/locales';
import { resolveA11yString } from '../../i18n/strings';

export type StrategicBoundaryId =
  'root' | `section:${string}` | `component:${string}`;
export type ErrorSeverity = 'error' | 'warning' | 'info';

const errorBoundaryRecipe = sva({
  slots: ['root', 'card', 'badge', 'stackTrace'],
  base: {
    root: { padding: '8' },
    card: {
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'error',
      bg: 'errorContainer',
      color: 'onErrorContainer',
    },
    badge: {
      paddingInline: '3',
      fontSize: 'lg',
      fontWeight: '700',
      bg: 'error',
      color: 'onError',
    },
    stackTrace: {
      padding: '4',
      bg: 'surfaceContainerLowest',
      color: 'onSurface',
    },
  },
  variants: {
    density: {
      comfortable: { root: {} },
      compact: { root: { padding: '4' } },
    },
    severity: {
      error: { card: {} },
      warning: {
        card: {
          borderColor: 'warning',
          bg: 'warningContainer',
          color: 'onWarningContainer',
        },
        badge: { bg: 'warning', color: 'onWarning' },
      },
      info: {
        card: {
          borderColor: 'info',
          bg: 'infoContainer',
          color: 'onInfoContainer',
        },
        badge: { bg: 'info', color: 'onInfo' },
      },
    },
  },
  defaultVariants: { density: 'comfortable', severity: 'error' },
});

export interface ErrorInfo {
  readonly status: number;
  readonly label: string;
  readonly message: string;
  readonly details: string;
  readonly stack?: string;
}

function resolveErrorDetails(error: unknown, locale: string): string {
  return error instanceof Error && error.message
    ? error.message
    : resolveA11yString(locale, 'unexpectedErrorDetails');
}

function resolveErrorStack(error: unknown, isDev: boolean): string | undefined {
  return error instanceof Error && isDev ? error.stack : undefined;
}

export function resolveErrorInfo(
  error: unknown,
  locale: string = DEFAULT_LOCALE,
  isDev?: boolean
): ErrorInfo {
  return {
    status: 500,
    label: resolveA11yString(locale, 'errorBoundaryLabel'),
    message: resolveA11yString(locale, 'errorTitle'),
    details: resolveErrorDetails(error, locale),
    stack: resolveErrorStack(error, isDev ?? import.meta.env.DEV),
  };
}

export interface ErrorBoundaryViewProps {
  readonly error: unknown;
  readonly boundary: StrategicBoundaryId;
  readonly severity?: ErrorSeverity;
  readonly locale?: string;
  readonly isDev?: boolean;
  readonly density?: 'comfortable' | 'compact';
}

export function ErrorBoundaryView(props: ErrorBoundaryViewProps): ReactNode {
  const info = resolveErrorInfo(props.error, props.locale, props.isDev);
  const severity = props.severity ?? 'error';
  const badgeText = `[${props.boundary}]`;
  const styles = errorBoundaryRecipe({ density: props.density, severity });
  return (
    <panda.section
      role="alert"
      aria-label={info.label}
      data-error-boundary={props.boundary}
      data-error-status={String(info.status)}
      data-error-severity={severity}
      className={styles.root}
    >
      <M3eCard className={cx(surfaceCard({ size: 'md' }), styles.card)}>
        <Box className={styles.badge}>{badgeText}</Box>
        <panda.h1 css={{ fontSize: 'xl', fontWeight: '700' }}>
          {info.message}
        </panda.h1>
        <Box>{info.details}</Box>
        {info.stack ? (
          <panda.pre className={styles.stackTrace}>{info.stack}</panda.pre>
        ) : null}
      </M3eCard>
    </panda.section>
  );
}

export interface StrategicSectionBoundaryProps {
  readonly boundary: `section:${string}` | `component:${string}`;
  readonly error?: unknown;
  readonly severity?: ErrorSeverity;
  readonly locale?: string;
  readonly children: ReactNode;
}

export function StrategicSectionBoundary(
  props: StrategicSectionBoundaryProps
): ReactNode {
  if (props.error != null) {
    return (
      <ErrorBoundaryView
        error={props.error}
        boundary={props.boundary}
        severity={props.severity}
        locale={props.locale}
      />
    );
  }
  return <Box data-boundary-scope={props.boundary}>{props.children}</Box>;
}
