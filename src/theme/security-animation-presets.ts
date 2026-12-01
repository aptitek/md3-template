export type SecurityAnimationPresetName = 'security-vault' | 'security-padlock';

const SECURITY_VAULT_SVG = [
  '<svg class="anim_svg anim_security_vault" viewBox="0 0 120 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true">',
  '<g class="anim_vault_grid">',
  '<path d="M-8 56 L22 0 M14 56 L44 0 M36 56 L66 0 M58 56 L88 0 M80 56 L110 0 M102 56 L132 0" />',
  '</g>',
  '<rect class="anim_vault_scan" x="0" y="0" width="18" height="56" />',
  '<g class="anim_vault_open_badge">',
  '<circle class="anim_vault_ring" cx="92" cy="28" r="10.5" />',
  '<path class="anim_vault_check" d="M87.5 28.2 L90.8 31.4 L96.8 24.8" />',
  '</g>',
  '<g class="anim_vault_locked_badge">',
  '<path class="anim_vault_shield" d="M28 16 L37 19.5 L37 28.5 C37 34.2 33 38.2 28 40 C23 38.2 19 34.2 19 28.5 L19 19.5 Z" />',
  '<line class="anim_vault_bar" x1="24.5" y1="28" x2="31.5" y2="28" />',
  '</g>',
  '</svg>',
].join('');

const SECURITY_PADLOCK_SVG = [
  '<svg class="anim_svg anim_security_padlock" viewBox="0 0 32 32" aria-hidden="true">',
  '<circle class="anim_padlock_puck" cx="16" cy="16" r="14.2" />',
  '<g class="anim_padlock_assembly">',
  '<path class="anim_padlock_shackle" d="M11.6 15.2 L11.6 11.4 C11.6 8.9 13.6 7 16 7 C18.4 7 20.4 8.9 20.4 11.4 L20.4 15.2" />',
  '<rect class="anim_padlock_body" x="9.6" y="14.6" width="12.8" height="10.4" rx="2.4" />',
  '<g class="anim_padlock_key">',
  '<circle class="anim_padlock_keyhole" cx="16" cy="18.8" r="1.4" />',
  '<line class="anim_padlock_keyslot" x1="16" y1="19.6" x2="16" y2="22.4" />',
  '</g>',
  '</g>',
  '</svg>',
].join('');

export const SECURITY_ANIMATION_PRESETS: Record<
  SecurityAnimationPresetName,
  string
> = {
  'security-vault': SECURITY_VAULT_SVG,
  'security-padlock': SECURITY_PADLOCK_SVG,
} as const;
