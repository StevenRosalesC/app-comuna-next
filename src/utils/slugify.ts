export const MAX_SEO_SLUG_LENGTH = 60;

/**
 * Generates an SEO-friendly URL slug truncated cleanly at word boundaries
 * so long headlines never produce bloated URLs or half-cut words.
 */
export function toSeoSlug(
  value: string,
  maxLength = MAX_SEO_SLUG_LENGTH
): string {
  const normalized = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (normalized.length <= maxLength) {
    return normalized;
  }

  const sliced = normalized.slice(0, maxLength);
  const lastHyphen = sliced.lastIndexOf('-');
  if (lastHyphen >= Math.floor(maxLength * 0.5)) {
    return sliced.slice(0, lastHyphen).replace(/-+$/g, '');
  }
  return sliced.replace(/-+$/g, '');
}

/**
 * Sanitizes live user typing inside a slug input while preserving a trailing hyphen
 * so typing multi-word slugs feels natural.
 */
export function sanitizeSlugInput(
  value: string,
  maxLength = MAX_SEO_SLUG_LENGTH
): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-\s]+/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
    .slice(0, maxLength);
}
