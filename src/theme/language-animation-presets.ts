export type LanguageAnimationPresetName =
  'channel-map' | 'channel-flags' | 'channel-plane' | 'locale-flag-orb';

const UK_MAP_PATH =
  'M16.2 2.6L14.9 4.1L16.9 4.8L16.5 6.7L15.5 7.6L14.4 8.4L16.9 11.2L18.2 14.1L17.4 14.5L18.6 16.8L20.4 17.7L19.6 19.2L18.3 20L19.5 20.9L16.6 21.4L14.3 21.3L12.8 21L10.7 21.5L8.6 21.8L10.6 20.3L13.3 19.4L12.3 19.2L11.1 18.2L11.2 17.2L12.2 15.7L11.9 15.1L13.9 14.6L14.2 13.9L13.9 12.6L13.6 11L12.4 11L12.5 9.6L12.8 8L12.2 8.2L12 8.3L11.7 8.5L12.5 6.6L11.5 6.1L12.3 4.6L12.9 3.5L13.5 2.7L14.2 2.1L16.4 2.4L16.3 2.5Z';

const FRANCE_MAP_PATH =
  'M16.1 2.8L17.2 3.6L18 4.4L18.8 4.6L19.6 5.6L20.6 6.2L21.7 6.9L22.7 7L23.2 8.7L22.4 10.9L21.8 11.2L20.4 13L20.5 13.4L21.5 14L21.9 15.5L21.2 16.5L21.4 17.7L22.5 18.9L21.3 20.1L18.5 20.1L17.5 19.9L14.8 20.8L14 22L12.5 21.3L10.9 20.5L9.3 20.4L7.6 19.5L7.5 19L8.5 15.9L9.5 15.3L8.9 13.1L7.8 10.1L7.2 9.4L6.4 8.5L4.2 7.3L4.9 6.7L6.2 6L9.3 6.8L9.9 4.5L12.1 5.3L14.4 2.7L16 2.7Z';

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
