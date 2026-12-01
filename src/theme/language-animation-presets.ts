export type LanguageAnimationPresetName =
  'channel-map' | 'channel-flags' | 'channel-plane' | 'locale-flag-orb';

const UK_MAP_PATH =
  'M 16.2 2.6 L 14.9 4.1 L 16.9 4.8 L 16.5 6.7 L 15.5 7.6 L 14.4 8.4 L 16.9 11.2 L 18.2 14.1 L 17.4 14.5 L 18.6 16.8 L 20.4 17.7 L 19.6 19.2 L 18.3 20.0 L 19.5 20.9 L 16.6 21.4 L 14.3 21.3 L 12.8 21.0 L 10.7 21.5 L 8.6 21.8 L 10.6 20.3 L 13.3 19.4 L 12.3 19.2 L 11.1 18.2 L 11.2 17.2 L 12.2 15.7 L 11.9 15.1 L 13.9 14.6 L 14.2 13.9 L 13.9 12.6 L 13.6 11.0 L 12.4 11.0 L 12.5 9.6 L 12.8 8.0 L 12.2 8.2 L 12.0 8.3 L 11.7 8.5 L 12.5 6.6 L 11.5 6.1 L 12.3 4.6 L 12.9 3.5 L 13.5 2.7 L 14.2 2.1 L 16.4 2.4 L 16.3 2.5 Z';

const FRANCE_MAP_PATH =
  'M 16.1 2.8 L 17.2 3.6 L 18.0 4.4 L 18.8 4.6 L 19.6 5.6 L 20.6 6.2 L 21.7 6.9 L 22.7 7.0 L 23.2 8.7 L 22.4 10.9 L 21.8 11.2 L 20.4 13.0 L 20.5 13.4 L 21.5 14.0 L 21.9 15.5 L 21.2 16.5 L 21.4 17.7 L 22.5 18.9 L 21.3 20.1 L 18.5 20.1 L 17.5 19.9 L 14.8 20.8 L 14.0 22.0 L 12.5 21.3 L 10.9 20.5 L 9.3 20.4 L 7.6 19.5 L 7.5 19.0 L 8.5 15.9 L 9.5 15.3 L 8.9 13.1 L 7.8 10.1 L 7.2 9.4 L 6.4 8.5 L 4.2 7.3 L 4.9 6.7 L 6.2 6.0 L 9.3 6.8 L 9.9 4.5 L 12.1 5.3 L 14.4 2.7 L 16.0 2.7 Z';

const CHANNEL_MAP_SVG = [
  '<svg class="anim_svg anim_channel_map" viewBox="0 0 120 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true">',
  '<g class="anim_sea_waves">',
  '<path d="M-4 14 Q20 10 44 14 T92 14 T126 14" />',
  '<path d="M-4 30 Q22 26 48 30 T96 30 T126 30" />',
  '<path d="M-4 46 Q24 42 50 46 T98 46 T126 46" />',
  '</g>',
  '<g class="anim_map_uk">',
  `<path class="anim_land_uk" transform="translate(-2 3) scale(2.15)" d="${UK_MAP_PATH}" />`,
  '<circle class="anim_beacon anim_beacon_uk" cx="35" cy="43" r="2.2" />',
  '</g>',
  '<g class="anim_map_fr">',
  `<path class="anim_land_fr" transform="translate(65 3) scale(2.15)" d="${FRANCE_MAP_PATH}" />`,
  '<circle class="anim_beacon anim_beacon_fr" cx="95" cy="21" r="2.2" />',
  '</g>',
  '<path class="anim_flight_arc" d="M35 43 Q65 11 95 21" />',
  '<path class="anim_flight_dash" d="M35 43 Q65 11 95 21" />',
  '<g class="anim_channel_clouds">',
  '<circle cx="56" cy="11" r="4.2" />',
  '<circle cx="61" cy="12" r="3.4" />',
  '<circle cx="52" cy="12.5" r="3.1" />',
  '</g>',
  '</svg>',
].join('');

const CHANNEL_FLAGS_SVG = [
  '<svg class="anim_svg anim_channel_flags" viewBox="0 0 120 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true">',
  '<g class="anim_flag_uk_side">',
  '<rect class="anim_flag_blue" x="0" y="0" width="60" height="56" />',
  '<path class="anim_flag_white_stroke" d="M0 0 L60 56 M60 0 L0 56" />',
  '<path class="anim_flag_red_diag" d="M0 0 L60 56 M60 0 L0 56" />',
  '<path class="anim_flag_white_cross" d="M30 0 L30 56 M0 28 L60 28" />',
  '<path class="anim_flag_red_cross" d="M30 0 L30 56 M0 28 L60 28" />',
  '</g>',
  '<g class="anim_flag_fr_side">',
  '<rect class="anim_flag_blue" x="60" y="0" width="20" height="56" />',
  '<rect class="anim_flag_white" x="80" y="0" width="20" height="56" />',
  '<rect class="anim_flag_red" x="100" y="0" width="20" height="56" />',
  '</g>',
  '<path class="anim_flag_divider" d="M60 0 L60 56" />',
  '<path class="anim_flight_dash" d="M24 28 Q60 14 96 28" />',
  '</svg>',
].join('');

const CHANNEL_PLANE_SVG = [
  '<svg class="anim_svg anim_channel_plane" viewBox="0 0 32 32" aria-hidden="true">',
  '<circle class="anim_plane_puck" cx="16" cy="16" r="14.2" />',
  '<g class="anim_plane_craft">',
  '<line class="anim_plane_trail" x1="12.5" y1="22.5" x2="12.5" y2="27.5" />',
  '<line class="anim_plane_trail" x1="19.5" y1="22.5" x2="19.5" y2="27.5" />',
  '<path class="anim_plane_shadow" d="M16 6.5 L17.9 12.6 L26 16.5 L26 18.6 L17.9 16.9 L17.9 22.3 L20.8 24.4 L20.8 26 L16 24.7 L11.2 26 L11.2 24.4 L14.1 22.3 L14.1 16.9 L6 18.6 L6 16.5 L14.1 12.6 Z" />',
  '<path class="anim_plane_body" d="M16 5.5 L17.9 11.6 L26 15.5 L26 17.6 L17.9 15.9 L17.9 21.3 L20.8 23.4 L20.8 25 L16 23.7 L11.2 25 L11.2 23.4 L14.1 21.3 L14.1 15.9 L6 17.6 L6 15.5 L14.1 11.6 Z" />',
  '</g>',
  '</svg>',
].join('');

const LOCALE_FLAG_ORB_SVG = [
  '<svg class="anim_svg anim_locale_flag_orb" viewBox="0 0 32 32" aria-hidden="true">',
  '<defs><clipPath id="anim-flag-orb-clip"><circle cx="16" cy="16" r="13.2" /></clipPath></defs>',
  '<g clip-path="url(#anim-flag-orb-clip)">',
  '<g class="anim_orb_uk">',
  '<rect class="anim_flag_blue" x="2" y="2" width="28" height="28" />',
  '<path class="anim_orb_white_diag" d="M2 2 L30 30 M30 2 L2 30" />',
  '<path class="anim_orb_red_diag" d="M2 2 L30 30 M30 2 L2 30" />',
  '<path class="anim_orb_white_cross" d="M16 2 L16 30 M2 16 L30 16" />',
  '<path class="anim_orb_red_cross" d="M16 2 L16 30 M2 16 L30 16" />',
  '</g>',
  '<g class="anim_orb_fr">',
  '<rect class="anim_flag_blue" x="2" y="2" width="9.4" height="28" />',
  '<rect class="anim_flag_white" x="11.4" y="2" width="9.2" height="28" />',
  '<rect class="anim_flag_red" x="20.6" y="2" width="9.4" height="28" />',
  '</g>',
  '<g class="anim_orb_plane">',
  '<path class="anim_orb_plane_body" d="M16 5.5 L17.9 11.6 L26 15.5 L26 17.6 L17.9 15.9 L17.9 21.3 L20.8 23.4 L20.8 25 L16 23.7 L11.2 25 L11.2 23.4 L14.1 21.3 L14.1 15.9 L6 17.6 L6 15.5 L14.1 11.6 Z" />',
  '</g>',
  '</g>',
  '<circle class="anim_orb_rim" cx="16" cy="16" r="13.4" />',
  '</svg>',
].join('');

export const LANGUAGE_ANIMATION_PRESETS: Record<
  LanguageAnimationPresetName,
  string
> = {
  'channel-map': CHANNEL_MAP_SVG,
  'channel-flags': CHANNEL_FLAGS_SVG,
  'channel-plane': CHANNEL_PLANE_SVG,
  'locale-flag-orb': LOCALE_FLAG_ORB_SVG,
} as const;
