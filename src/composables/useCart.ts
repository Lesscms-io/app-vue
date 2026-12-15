/**
 * Cart composable — manages a server-side shopping cart for ecommerce widgets.
 *
 * The cart UUID is stored in a cookie (lcms_cart_uuid) so it persists across
 * page reloads and stays attached to the visitor session. All cart operations
 * are performed against the LessCommerce Storefront API.
 *
 * A logged-in customer's cart lives on the account instead: on init and on
 * login the browser cart is merged into it (POST /cart/merge), so the same
 * cart shows up on every device and never expires. Logout drops the local copy.
 *
 * Singleton: a single cart store instance is shared across all widgets in
 * the page (created once on first useCart() call).
 */

import { ref, computed, watch, type Ref, type ComputedRef } from 'vue'
import { selectedOrderCurrency, shopBaseCurrency } from './useShopCurrency'
import { analyticsItem, trackCommerce } from '../utils/analytics'
import { useStorefront } from './useStorefront'
import { useCustomer } from './useCustomer'
import type { StorefrontCart } from '../api/storefront'

const COOKIE_NAME = 'lcms_cart_uuid'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 days

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp(`(^|;\\s*)${name}=([^;]+)`))
  return match ? decodeURIComponent(match[2]) : null
}

function setCookie(name: string, value: string, maxAge: number): void {
  if (typeof document === 'undefined') return
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`
}

function deleteCookie(name: string): void {
  if (typeof document === 'undefined') return
  document.cookie = `${name}=; path=/; max-age=0`
}

export interface CartStore {
  cart: Ref<StorefrontCart | null>
  cartUuid: Ref<string | null>
  isLoading: Ref<boolean>
  hasInitialized: Ref<boolean>
  error: Ref<string | null>
  itemsCount: ComputedRef<number>
  total: ComputedRef<number>
  isEmpty: ComputedRef<boolean>
  init(): Promise<void>
  loadCart(): Promise<void>
  ensureCart(): Promise<string>
  addItem(productUuid: string, quantity?: number, metadata?: Record<string, unknown>): Promise<void>
  updateItem(itemUuid: string, quantity: number): Promise<void>
  updateItemConfiguration(
    itemUuid: string,
    metadata: Record<string, unknown>,
    quantity?: number
  ): Promise<void>
  removeItem(itemUuid: string): Promise<void>
  clearCart(): Promise<void>
  checkout(data: any): Promise<any>
  reset(): void
}

let cartStoreSingleton: CartStore | null = null

function createCartStore(): CartStore {
  const cart = ref<StorefrontCart | null>(null)
  const cartUuid = ref<string | null>(null)
  const isLoading = ref(false)
  const hasInitialized = ref(false)
  const error = ref<string | null>(null)

  const { client, isAvailable } = useStorefront()
  const customer = useCustomer()

  const itemsCount = computed(() => cart.value?.totals.items_count || 0)
  const total = computed(() => cart.value?.totals.total || 0)
  const isEmpty = computed(() => itemsCount.value === 0)

  // Shared by every caller: the auto-init in useCart() starts first, and a
  // widget awaiting init() right after (configurator editing a cart line) must
  // wait for the same load, not return early with an empty cart.
  let initPromise: Promise<void> | null = null

  function init() {
    if (!initPromise) initPromise = doInit()
    return initPromise
  }

  async function doInit() {
    if (!isAvailable.value) {
      hasInitialized.value = true
      return
    }

    // Check cookie for existing cart UUID. Flip isLoading synchronously so
    // widgets render their spinner on the first frame — otherwise the empty
    // state flashes before loadCart() starts.
    const existingUuid = getCookie(COOKIE_NAME)
    if (existingUuid) {
      cartUuid.value = existingUuid
      isLoading.value = true
    }

    await customer.init().catch(() => { /* treated as guest */ })
    if (customer.isAuthenticated.value) {
      await syncCustomerCart()
    } else if (existingUuid) {
      await loadCart()
    }
    hasInitialized.value = true

    // Login / register picks up the account cart; logout forgets it locally.
    watch(customer.token, (now, before) => {
      if (now && !before) void syncCustomerCart()
      else if (!now && before) reset()
    })
  }

  async function syncCustomerCart() {
    if (!client.value) return

    isLoading.value = true
    try {
      const response = await client.value.mergeCart({ cart_uuid: cartUuid.value })
      if (response.data) {
        cart.value = response.data
        cartUuid.value = response.data.uuid
        setCookie(COOKIE_NAME, response.data.uuid, COOKIE_MAX_AGE)
      }
    } catch {
      // Fall back to whatever the cookie points at.
      if (cartUuid.value) await loadCart()
    } finally {
      isLoading.value = false
    }
  }

  async function loadCart() {
    if (!client.value || !cartUuid.value) return

    isLoading.value = true
    error.value = null
    try {
      const response = await client.value.getCart(cartUuid.value)
      cart.value = response.data
    } catch (err: any) {
      // Cart not found (expired/cleared) — reset state
      if (err.status === 404) {
        cart.value = null
        cartUuid.value = null
        deleteCookie(COOKIE_NAME)
      } else {
        error.value = err.message || 'Failed to load cart'
      }
    } finally {
      isLoading.value = false
    }
  }

  async function ensureCart(): Promise<string> {
    if (cartUuid.value) return cartUuid.value
    if (!client.value) throw new Error('Storefront not available')

    isLoading.value = true
    try {
      const response = await client.value.createCart()
      cart.value = response.data
      cartUuid.value = response.data.uuid
      setCookie(COOKIE_NAME, response.data.uuid, COOKIE_MAX_AGE)
      return response.data.uuid
    } finally {
      isLoading.value = false
    }
  }

  async function addItem(productUuid: string, quantity: number = 1, metadata?: Record<string, unknown>) {
    if (!client.value) throw new Error('Storefront not available')

    isLoading.value = true
    error.value = null
    try {
      const uuid = await ensureCart()
      const response = await client.value.addToCart(uuid, productUuid, quantity, metadata)
      cart.value = response.data
      // Ostatnia pasująca pozycja: ten sam produkt może być w koszyku w kilku konfiguracjach.
      const line = [...(response.data?.items || [])].reverse().find((i) => i.product_uuid === productUuid)
      if (line) {
        trackCommerce('add_to_cart', {
          currency: shopBaseCurrency(),
          value: Number(line.unit_price) * quantity,
          items: [analyticsItem(line.product?.sku, line.product?.name, line.unit_price, quantity)],
        })
      }
    } catch (err: any) {
      error.value = err.message || 'Failed to add item'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function updateItem(itemUuid: string, quantity: number) {
    if (!client.value || !cartUuid.value) return

    if (quantity < 1) {
      return removeItem(itemUuid)
    }

    isLoading.value = true
    error.value = null
    try {
      const response = await client.value.updateCartItem(cartUuid.value, itemUuid, quantity)
      cart.value = response.data
    } catch (err: any) {
      error.value = err.message || 'Failed to update item'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Replace a line's configuration in place — the customer re-opened the
   * configurator from the cart and saved different options. In place rather
   * than remove-and-add so the line keeps its uuid: plugin records point at
   * `cart_item_id`, and option uploads are bound to it.
   */
  async function updateItemConfiguration(
    itemUuid: string,
    metadata: Record<string, unknown>,
    quantity?: number,
  ) {
    if (!client.value || !cartUuid.value) return

    const item = cart.value?.items.find((i) => i.uuid === itemUuid)
    const nextQuantity = quantity ?? item?.quantity ?? 1

    isLoading.value = true
    error.value = null
    try {
      const response = await client.value.updateCartItem(
        cartUuid.value,
        itemUuid,
        nextQuantity,
        metadata,
      )
      cart.value = response.data
    } catch (err: any) {
      error.value = err.message || 'Failed to update item configuration'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function removeItem(itemUuid: string) {
    if (!client.value || !cartUuid.value) return

    isLoading.value = true
    error.value = null
    try {
      const response = await client.value.removeFromCart(cartUuid.value, itemUuid)
      cart.value = response.data
    } catch (err: any) {
      error.value = err.message || 'Failed to remove item'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function clearCart() {
    if (!client.value || !cartUuid.value) return

    isLoading.value = true
    error.value = null
    try {
      await client.value.clearCart(cartUuid.value)
      cart.value = null
      cartUuid.value = null
      deleteCookie(COOKIE_NAME)
    } catch (err: any) {
      error.value = err.message || 'Failed to clear cart'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function checkout(data: any) {
    if (!client.value || !cartUuid.value) {
      throw new Error('No cart to checkout')
    }

    isLoading.value = true
    error.value = null
    try {
      // Zamówienie w walucie wybranej na stronie (np. EUR) — kwoty przelicza sklep.
      const response = await client.value.checkout(cartUuid.value, data, selectedOrderCurrency())
      // Cart is consumed by checkout — clear local state
      cart.value = null
      cartUuid.value = null
      deleteCookie(COOKIE_NAME)
      return response.data
    } catch (err: any) {
      error.value = err.message || 'Checkout failed'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  function reset() {
    cart.value = null
    cartUuid.value = null
    error.value = null
    deleteCookie(COOKIE_NAME)
  }

  return {
    cart,
    cartUuid,
    isLoading,
    hasInitialized,
    error,
    itemsCount,
    total,
    isEmpty,
    init,
    loadCart,
    ensureCart,
    addItem,
    updateItem,
    updateItemConfiguration,
    removeItem,
    clearCart,
    checkout,
    reset,
  }
}

/**
 * Get the cart store singleton.
 * Auto-initializes on first call (loads cart from cookie if present).
 */
/**
 * Bridge for custom HTML (embed widgets): they can't import the store, so they
 * dispatch `lcms:add-to-cart` with { product_uuid, quantity } and get
 * `lcms:add-to-cart:done` back with { product_uuid, ok, error? }.
 */
function listenForEmbedAddToCart(store: CartStore): void {
  window.addEventListener('lcms:add-to-cart', (e: Event) => {
    const detail = (e as CustomEvent).detail || {}
    const productUuid = typeof detail.product_uuid === 'string' ? detail.product_uuid : ''
    const quantity = Math.max(1, Math.floor(Number(detail.quantity) || 1))
    const done = (ok: boolean, error?: string) =>
      window.dispatchEvent(new CustomEvent('lcms:add-to-cart:done', { detail: { product_uuid: productUuid, ok, error } }))
    if (!productUuid) return done(false, 'Missing product_uuid')
    store.addItem(productUuid, quantity).then(
      () => done(true),
      (err: any) => done(false, err?.message || 'Failed to add item')
    )
  })
}

export function useCart(): CartStore {
  if (!cartStoreSingleton) {
    cartStoreSingleton = createCartStore()
    // Auto-init on client side
    if (typeof window !== 'undefined') {
      cartStoreSingleton.init().catch(() => { /* swallow */ })
      listenForEmbedAddToCart(cartStoreSingleton)
    }
  }
  return cartStoreSingleton
}
