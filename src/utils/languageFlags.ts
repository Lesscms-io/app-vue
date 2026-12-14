/**
 * Flagi języków jako inline SVG (bez emoji — Windows ich nie pokazuje).
 * Klucz = kod języka; angielski = flaga UK. Brak flagi → przełącznik pokazuje kod.
 */
const H = (top: string, mid: string, bottom: string) =>
  `<rect width="30" height="20" fill="${mid}"/><rect width="30" height="6.67" fill="${top}"/><rect y="13.33" width="30" height="6.67" fill="${bottom}"/>`
const V = (left: string, mid: string, right: string) =>
  `<rect width="30" height="20" fill="${mid}"/><rect width="10" height="20" fill="${left}"/><rect x="20" width="10" height="20" fill="${right}"/>`

const SHAPES: Record<string, string> = {
  pl: '<rect width="30" height="20" fill="#fff"/><rect y="10" width="30" height="10" fill="#dc143c"/>',
  en: '<rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#c8102e" stroke-width="3.4"/>',
  de: H('#000', '#dd0000', '#ffce00'),
  fr: V('#002395', '#fff', '#ed2939'),
  it: V('#009246', '#fff', '#ce2b37'),
  nl: H('#ae1c28', '#fff', '#21468b'),
  es: '<rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/>',
  cs: '<rect width="30" height="20" fill="#fff"/><rect y="10" width="30" height="10" fill="#d7141a"/><path d="M0 0L15 10L0 20Z" fill="#11457e"/>',
  sk: H('#fff', '#0b4ea2', '#ee1c25'),
  uk: '<rect width="30" height="20" fill="#ffd500"/><rect width="30" height="10" fill="#005bbb"/>',
  ua: '<rect width="30" height="20" fill="#ffd500"/><rect width="30" height="10" fill="#005bbb"/>',
}

export function languageFlagSvg(code: string): string | null {
  const shape = SHAPES[(code || '').toLowerCase()]
  return shape
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" width="21" height="14" aria-hidden="true" style="display:block;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.08)">${shape}</svg>`
    : null
}
