export type TimeAnimationPresetName =
  'time-dial' | 'time-clock' | 'ampm-dial' | 'ampm-orb';

const TIME_DIAL_SVG = [
  '<svg class="anim_svg anim_time_dial" viewBox="0 0 120 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true">',
  '<g class="anim_dial_ticks">',
  '<line x1="20" y1="5" x2="20" y2="9" /><line x1="60" y1="4" x2="60" y2="10" />',
  '<line x1="100" y1="5" x2="100" y2="9" /><line x1="60" y1="46" x2="60" y2="52" />',
  '</g>',
  '<g class="anim_dial_ampm">',
  '<path d="M68 23 L72 13 L76 23 M69.4 20 L74.6 20" />',
  '<path d="M81 23 L81 13 L85.5 19 L90 13 L90 23" />',
  '<line class="anim_dial_rule" x1="67" y1="28" x2="93" y2="28" />',
  '<path d="M69 43 L69 33 L74 33 C76.5 33 76.5 38.2 74 38.2 L69 38.2" />',
  '<path d="M81 43 L81 33 L85.5 39 L90 33 L90 43" />',
  '</g>',
  '<g class="anim_dial_24h">',
  '<path d="M18 22 C18 18.8 21 17.8 23.6 18.2 C26.2 18.6 27.6 20.8 26.8 23.4 C26 26 21 30.2 18 35.8 L27.6 35.8" />',
  '<path d="M39 35.8 L39 18 L31.8 30 L42 30" />',
  '<path d="M47 18 L47 35.8 M56 18 L56 35.8 M47 26.8 L56 26.8" />',
  '</g>',
  '</svg>',
].join('');

const TIME_CLOCK_SVG = [
  '<svg class="anim_svg anim_time_clock" viewBox="0 0 32 32" aria-hidden="true">',
  '<circle class="anim_clock_puck" cx="16" cy="16" r="14.2" />',
  '<g class="anim_clock_marks">',
  '<line x1="16" y1="4" x2="16" y2="6" /><line x1="16" y1="26" x2="16" y2="28" />',
  '<line x1="4" y1="16" x2="6" y2="16" /><line x1="26" y1="16" x2="28" y2="16" />',
  '</g>',
  '<g class="anim_clock_12">',
  '<path d="M9.6 13.4 L11.8 11.2 L11.8 20.8 M9.4 20.8 L14 20.8" />',
  '<path d="M16.8 13.8 C16.8 11.6 18.8 11 20.6 11.2 C22.4 11.4 23.4 13 22.8 14.6 C22.2 16.4 18.6 18.4 16.8 20.8 L23.4 20.8" />',
  '</g>',
  '<g class="anim_clock_24">',
  '<path d="M8.4 13.8 C8.4 11.6 10.4 11 12.2 11.2 C14 11.4 15 13 14.4 14.6 C13.8 16.4 10.2 18.4 8.4 20.8 L15 20.8" />',
  '<path d="M22.2 20.8 L22.2 11.2 L17.4 17.8 L24 17.8" />',
  '</g>',
  '<g class="anim_clock_hands">',
  '<line class="anim_clock_hour" x1="16" y1="16" x2="16" y2="10.2" />',
  '<line class="anim_clock_minute" x1="16" y1="16" x2="22.4" y2="16" />',
  '<circle class="anim_clock_hub" cx="16" cy="16" r="1.8" />',
  '</g>',
  '</svg>',
].join('');

const AMPM_DIAL_SVG = [
  '<svg class="anim_svg anim_ampm_dial" viewBox="0 0 120 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true">',
  '<g class="anim_ampm_am">',
  '<path d="M68 35 L74 20 L80 35 M70.2 30.2 L77.8 30.2" />',
  '<path d="M87 35 L87 20 L93 29 L99 20 L99 35" />',
  '<path class="anim_ampm_horizon" d="M66 42 Q84 36 102 42" />',
  '</g>',
  '<g class="anim_ampm_pm">',
  '<path d="M22 35 L22 20 L29 20 C33 20 33 28 29 28 L22 28" />',
  '<path d="M39 35 L39 20 L45 29 L51 20 L51 35" />',
  '<circle class="anim_ampm_star" cx="24" cy="11" r="1.4" />',
  '<circle class="anim_ampm_star" cx="44" cy="10" r="1.1" />',
  '<circle class="anim_ampm_star" cx="56" cy="15" r="1.3" />',
  '</g>',
  '</svg>',
].join('');

const AMPM_ORB_SVG = [
  '<svg class="anim_svg anim_ampm_orb" viewBox="0 0 32 32" aria-hidden="true">',
  '<circle class="anim_ampm_puck" cx="16" cy="16" r="14.2" />',
  '<g class="anim_ampm_sun">',
  '<circle class="anim_ampm_sun_core" cx="16" cy="16" r="5.2" />',
  '<line x1="16" y1="6.4" x2="16" y2="8.8" /><line x1="16" y1="23.2" x2="16" y2="25.6" />',
  '<line x1="6.4" y1="16" x2="8.8" y2="16" /><line x1="23.2" y1="16" x2="25.6" y2="16" />',
  '<line x1="9.2" y1="9.2" x2="11" y2="11" /><line x1="21" y1="21" x2="22.8" y2="22.8" />',
  '<line x1="22.8" y1="9.2" x2="21" y2="11" /><line x1="11" y1="21" x2="9.2" y2="22.8" />',
  '</g>',
  '<g class="anim_ampm_moon">',
  '<path class="anim_ampm_crescent" d="M19.8 9.4 A7.4 7.4 0 1 0 22.6 21.2 A5.8 5.8 0 1 1 19.8 9.4 Z" />',
  '<circle class="anim_ampm_moon_star" cx="22.4" cy="12" r="1.2" />',
  '</g>',
  '</svg>',
].join('');

export const TIME_ANIMATION_PRESETS: Record<TimeAnimationPresetName, string> = {
  'time-dial': TIME_DIAL_SVG,
  'time-clock': TIME_CLOCK_SVG,
  'ampm-dial': AMPM_DIAL_SVG,
  'ampm-orb': AMPM_ORB_SVG,
} as const;
