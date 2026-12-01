import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { DEFAULT_LOCALE } from '../../i18n/locales';
import { resolveA11yString } from '../../i18n/strings';
import {
  animationDecorator,
  type AnimationDecoratorProps,
  type AnimationStageHost,
} from '../../theme/animation-presets';

type AnimationDecoratorElement = ReactElement<{
  readonly className?: string;
  readonly children?: ReactNode;
}>;

type AriaMeta = {
  readonly role: 'img' | undefined;
  readonly ariaHidden: 'true' | undefined;
  readonly ariaLabel: string | undefined;
};

type DecoratorAttrs = {
  readonly preset: string;
  readonly active: string;
  readonly trigger: string;
  readonly speed: string;
  readonly testId: string;
};

function resolveLocalizedLabel(props: AnimationDecoratorProps): string {
  return (
    props.ariaLabel ??
    resolveA11yString(props.locale ?? DEFAULT_LOCALE, 'animationDecoratorLabel')
  );
}

function resolveAriaMeta(props: AnimationDecoratorProps): AriaMeta {
  if (props.decorative !== false) {
    return { role: undefined, ariaHidden: 'true', ariaLabel: undefined };
  }
  return {
    role: 'img',
    ariaHidden: undefined,
    ariaLabel: resolveLocalizedLabel(props),
  };
}

function resolveClassName(className: string | undefined): string {
  return className ? `anim_decorator ${className}` : 'anim_decorator';
}

function resolveTriggerSpeed(props: AnimationDecoratorProps): {
  readonly trigger: string;
  readonly speed: string;
} {
  return {
    trigger: props.trigger ?? 'state',
    speed: props.speed ?? 'normal',
  };
}

function resolveDecoratorAttrs(props: AnimationDecoratorProps): DecoratorAttrs {
  const { trigger, speed } = resolveTriggerSpeed(props);
  return {
    preset: props.preset ?? 'custom',
    active: String(Boolean(props.active)),
    trigger,
    speed,
    testId: props.dataTestId ?? 'animation-decorator',
  };
}

function renderStage(props: AnimationDecoratorProps): ReactElement | null {
  const markup = animationDecorator.resolveMarkup(
    props.preset,
    props.svgMarkup
  );
  if (!markup) return null;
  const stageKey = animationDecorator.resolveStageKey(
    props.preset,
    props.svgMarkup
  );
  return (
    <Box
      ref={(el: AnimationStageHost | null) =>
        animationDecorator.syncStage(el, markup, stageKey)
      }
      className="anim_decorator_stage"
      aria-hidden="true"
      data-testid="animation-decorator-stage"
    />
  );
}

function renderContent(props: AnimationDecoratorProps): ReactElement | null {
  if (!props.children) return null;
  return <Box className="anim_decorator_content">{props.children}</Box>;
}

function renderDecoratorBody(props: AnimationDecoratorProps): ReactNode {
  return (
    <>
      {renderStage(props)}
      {renderContent(props)}
    </>
  );
}

function resolveView(props: AnimationDecoratorProps) {
  return {
    aria: resolveAriaMeta(props),
    attrs: resolveDecoratorAttrs(props),
    h: animationDecorator.createHandlers(props),
  };
}

export function AnimationDecorator(
  props: AnimationDecoratorProps
): AnimationDecoratorElement {
  const { aria, attrs, h } = resolveView(props);
  return (
    <Box
      id={props.id}
      className={resolveClassName(props.className)}
      role={aria.role}
      aria-hidden={aria.ariaHidden}
      aria-label={aria.ariaLabel}
      data-preset={attrs.preset}
      data-active={attrs.active}
      data-trigger={attrs.trigger}
      data-speed={attrs.speed}
      data-testid={attrs.testId}
      onPointerEnter={h.onPointerEnter}
      onPointerLeave={h.onPointerLeave}
      onPointerDown={h.onPointerDown}
      onPointerUp={h.onPointerUp}
      onAnimationStart={h.onAnimationStart}
      onAnimationEnd={h.onAnimationEnd}
      onTransitionEnd={h.onTransitionEnd}
    >
      {renderDecoratorBody(props)}
    </Box>
  );
}
