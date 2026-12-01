export type CommuteAnimationPresetName = 'commute-path' | 'commute-walker';

const COMMUTE_PATH_SVG = [
  '<svg class="anim_svg anim_commute_path" viewBox="0 0 120 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true">',
  '<rect class="anim_commute_lawn" x="0" y="38" width="120" height="18" />',
  '<path class="anim_commute_road" d="M8 42 Q60 36 112 42" />',
  '<g class="anim_footprints">',
  '<ellipse class="anim_step anim_step_1" cx="34" cy="40" rx="2.8" ry="1.4" />',
  '<ellipse class="anim_step anim_step_2" cx="47" cy="43" rx="2.8" ry="1.4" />',
  '<ellipse class="anim_step anim_step_3" cx="61" cy="39" rx="2.8" ry="1.4" />',
  '<ellipse class="anim_step anim_step_4" cx="75" cy="42" rx="2.8" ry="1.4" />',
  '<ellipse class="anim_step anim_step_5" cx="88" cy="40" rx="2.8" ry="1.4" />',
  '</g>',
  '</svg>',
].join('');

const COMMUTE_WALKER_SVG = [
  '<svg class="anim_svg anim_commute_walker" viewBox="0 0 32 32" aria-hidden="true">',
  '<circle class="anim_walker_puck" cx="16" cy="16" r="14.2" />',
  '<g class="anim_walker_dust">',
  '<circle class="anim_dust_a" cx="6.2" cy="23.5" r="2.2" />',
  '<circle class="anim_dust_b" cx="9.6" cy="25.4" r="1.6" />',
  '</g>',
  '</svg>',
].join('');

export const COMMUTE_ANIMATION_PRESETS: Record<
  CommuteAnimationPresetName,
  string
> = {
  'commute-path': COMMUTE_PATH_SVG,
  'commute-walker': COMMUTE_WALKER_SVG,
} as const;
