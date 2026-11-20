/**
 * The product's name and tagline live here and nowhere else (UI components import them).
 * TODO(branding): per-partner name and logo would be read from the workspace's partner here.
 */
export const BRAND = {
  name: 'WhatsApp CRM',
  /** Short name for tight spaces (collapsed sidebar, tab titles). */
  shortName: 'WA CRM',
  /** Where "Help" points. Empty means the shortcuts dialog is all Help offers for now. */
  helpUrl: '',
} as const;
