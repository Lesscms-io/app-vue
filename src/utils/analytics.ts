/**
 * Zdarzenia e-commerce GA4: view_item, add_to_cart, begin_checkout, purchase.
 *
 * Wysyłamy je tylko, gdy strona ma wpięte Google Analytics albo GTM (oba
 * zakładają `window.dataLayer` w <head>, więc podgląd w panelu milczy).
 * gtag dostaje własne wywołanie, bo ignoruje obiekty GTM z dataLayer, a GTM
 * dostaje obiekt `{ event, ecommerce }` do własnych wyzwalaczy.
 *
 * Statystyki nigdy nie mogą wywrócić zakupu — stąd try/catch na całości.
 */
export interface AnalyticsItem {
  item_id: string
  item_name: string
  price: number
  quantity: number
}

type Amount = number | string | null | undefined

const num = (v: Amount) => Math.round((Number(v) || 0) * 100) / 100

export function analyticsItem(sku: string | null | undefined, name: string | null | undefined, price: Amount, quantity: Amount = 1): AnalyticsItem {
  return { item_id: String(sku || ''), item_name: String(name || ''), price: num(price), quantity: Number(quantity) || 1 }
}

export function trackCommerce(event: string, params: { currency: string; value: Amount; items: AnalyticsItem[]; transaction_id?: string; shipping?: Amount }): void {
  if (typeof window === 'undefined') return
  try {
    const w = window as any
    if (!Array.isArray(w.dataLayer)) return
    const payload: Record<string, unknown> = { ...params, currency: params.currency.toUpperCase(), value: num(params.value) }
    if (params.shipping !== undefined) payload.shipping = num(params.shipping)
    w.dataLayer.push({ ecommerce: null })
    w.dataLayer.push({ event, ecommerce: payload })
    if (typeof w.gtag === 'function') w.gtag('event', event, payload)
  } catch {
    // Bez statystyk, zakup idzie dalej.
  }
}

/** Zakup liczymy raz na zamówienie — odświeżenie strony podziękowania go nie powtarza. */
export function trackPurchaseOnce(orderNumber: string, params: Parameters<typeof trackCommerce>[1]): void {
  if (typeof window === 'undefined') return
  const key = `lcms_purchase_${orderNumber}`
  try {
    if (window.localStorage.getItem(key)) return
    window.localStorage.setItem(key, '1')
  } catch {
    // Zablokowany localStorage: GA4 i tak odsiewa powtórki po transaction_id.
  }
  trackCommerce('purchase', { ...params, transaction_id: orderNumber })
}

let lastView = { id: '', at: 0 }

/** Obejrzenie produktu; strona potrafi zamontować się dwa razy przy wejściu, liczymy raz. */
export function trackViewItem(id: string, params: Parameters<typeof trackCommerce>[1]): void {
  const now = Date.now()
  if (lastView.id === id && now - lastView.at < 3000) return
  lastView = { id, at: now }
  trackCommerce('view_item', params)
}
