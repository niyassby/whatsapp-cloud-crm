/**
 * The contrast contract for the design tokens (docs/ui/design-plan.md, section 2).
 * Used by design-tokens.test.ts (which reads globals.css) and by the dev gallery (which reads the
 * live CSS variables), so the numbers on screen and the numbers in CI come from one list.
 */

/** [foreground token, background token, minimum ratio, what it is]. WCAG: 4.5 text, 3 UI parts. */
export const CONTRAST_PAIRS: [string, string, number, string][] = [
  ['foreground', 'background', 4.5, 'Body text on the canvas'],
  ['foreground', 'surface', 4.5, 'Body text on panels'],
  ['muted-foreground', 'surface', 4.5, 'Secondary text on panels'],
  ['muted-foreground', 'background', 4.5, 'Secondary text on the canvas'],
  ['subtle-foreground', 'surface', 4.5, 'Timestamps and hints on panels'],
  ['on-primary', 'primary', 4.5, 'Text on primary buttons'],
  ['primary', 'surface', 4.5, 'Links and primary text on panels'],
  ['primary', 'accent-subtle', 4.5, 'Active nav item and selected text'],
  ['border-strong', 'surface', 3, 'Input and checkbox boundaries on panels'],
  ['border-strong', 'background', 3, 'Input boundaries on the canvas'],
  ['primary', 'surface', 3, 'Focus ring on panels'],
  ['primary', 'background', 3, 'Focus ring on the canvas'],
  ['success', 'success-subtle', 4.5, 'Success badge text'],
  ['warning', 'warning-subtle', 4.5, 'Warning badge text'],
  ['danger', 'danger-subtle', 4.5, 'Danger badge text'],
  ['info', 'info-subtle', 4.5, 'Info badge text'],
  ['on-danger', 'danger', 4.5, 'Text on destructive buttons'],
  ['foreground', 'bubble-in', 4.5, 'Customer message text'],
  ['foreground', 'bubble-out', 4.5, 'Our message text'],
  ['bubble-note-foreground', 'bubble-note', 4.5, 'Internal note text'],
  ['muted-foreground', 'bubble-out', 4.5, 'Timestamps inside our bubbles'],
];

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.trim().replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) throw new Error(`Not a hex color: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.x contrast ratio, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
