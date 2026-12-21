<script setup lang="ts">
/**
 * Order Success Widget (E-commerce)
 *
 * Rendered on the post-payment success page. Reads ?order=<number> from the URL,
 * fetches the order via storefront API, and renders a confirmation. If the payment
 * status turns out to be failed/cancelled, redirects to the failure page. Polls
 * while the status is still pending (payment gateway hasn't called the webhook yet).
 */

import { computed, ref, onMounted, onBeforeUnmount, inject, type Ref } from 'vue'
import { useLanguage } from '../../../composables/useLanguage'
import { useStorefront } from '../../../composables/useStorefront'
import { formatPrice } from '../../../utils/currency'
import { analyticsItem, trackPurchaseOnce } from '../../../utils/analytics'
import type { StorefrontOrder } from '../../../api/storefront'

defineOptions({ inheritAttrs: false })

interface Props {
  data: Record<string, any>
  language?: string
  settings?: Record<string, any>
}

const props = defineProps<Props>()

const { extractValue } = useLanguage(props.language)
const { client, isAvailable } = useStorefront()
const projectConfig = inject<Ref<any> | null>('lesscms-project-config', null)

const config = computed(() => props.data?.config || {})
const showOrderNumber = computed(() => config.value.show_order_number !== false)
const showItems = computed(() => config.value.show_items !== false)
const showTotals = computed(() => config.value.show_totals !== false)
const showShippingAddress = computed(() => config.value.show_shipping_address !== false)
const showPaymentStatus = computed(() => config.value.show_payment_status !== false)
const pendingPollSeconds = computed(() => Number(config.value.pending_poll_seconds) || 30)
const failureRoute = computed(() => {
  return (
    config.value.failure_route ||
    projectConfig?.value?.commerce?.routes?.orderFailure ||
    '/zamowienie/niepowodzenie'
  )
})

const currency = computed(() => projectConfig?.value?.commerce?.currency || 'PLN')

const t = (key: string) => {
  const lang = props.language || 'pl'
  const dict: Record<string, Record<string, string>> = {
    pl: {
      heading: 'Dziękujemy za zamówienie!',
      thankYouMessage: 'Twoje zamówienie zostało przyjęte. Potwierdzenie wyślemy na Twój adres e-mail.',
      orderNumber: 'Numer zamówienia',
      paymentStatus: 'Status płatności',
      orderItems: 'Zamówione produkty',
      shippingAddress: 'Adres dostawy',
      subtotal: 'Suma częściowa',
      shipping: 'Wysyłka',
      paymentFee: 'Opłata za pobranie',
      discount: 'Rabat',
      total: 'Razem',
      continueShopping: 'Kontynuuj zakupy',
      loading: 'Ładowanie zamówienia…',
      processing: 'Przetwarzamy Twoją płatność, chwilę…',
      missingOrder: 'Nie znaleziono numeru zamówienia w adresie URL.',
      orderNotFound: 'Nie znaleziono zamówienia o numerze {order}.',
      fetchError: 'Nie udało się pobrać danych zamówienia.',
      statusPaid: 'Opłacone',
      statusPending: 'Oczekuje',
      statusFailed: 'Nieudana',
      statusCancelled: 'Anulowana',
      statusRefunded: 'Zwrócona',
      qty: 'szt.',
      paymentSection: 'Płatność',
      paymentMethod: 'Metoda płatności',
      bankTransferTitle: 'Dane do przelewu',
      bankRecipient: 'Odbiorca',
      bankName: 'Bank',
      bankAccount: 'Numer konta',
      bankReference: 'Tytuł przelewu',
      bankAmount: 'Kwota',
      bankHint: 'Zrób przelew na poniższe konto, w tytule wpisz numer zamówienia. Zamówienie zrealizujemy po zaksięgowaniu wpłaty.',
      blikPhoneTitle: 'Zapłać BLIK-iem na telefon',
      bankPayTitle: 'Zapłać przelewem',
      blikPhoneNumber: 'Numer telefonu',
      blikPhoneHint: 'W aplikacji banku wybierz przelew BLIK na telefon, wpisz ten numer, kwotę i w tytule numer zamówienia. Zamówienie zrealizujemy po otrzymaniu wpłaty.',
      itemFallbackName: 'Produkt',
    },
    en: {
      heading: 'Thank you for your order!',
      thankYouMessage: 'Your order has been received. A confirmation will be sent to your email.',
      orderNumber: 'Order number',
      paymentStatus: 'Payment status',
      orderItems: 'Ordered items',
      shippingAddress: 'Shipping address',
      subtotal: 'Subtotal',
      shipping: 'Shipping',
      paymentFee: 'Cash on delivery fee',
      discount: 'Discount',
      total: 'Total',
      continueShopping: 'Continue shopping',
      loading: 'Loading order…',
      processing: 'Processing your payment, please wait…',
      missingOrder: 'Order number missing from URL.',
      orderNotFound: 'Order {order} was not found.',
      fetchError: 'Failed to fetch order data.',
      statusPaid: 'Paid',
      statusPending: 'Pending',
      statusFailed: 'Failed',
      statusCancelled: 'Cancelled',
      statusRefunded: 'Refunded',
      qty: 'pcs',
      paymentSection: 'Payment',
      paymentMethod: 'Payment method',
      bankTransferTitle: 'Bank transfer details',
      bankRecipient: 'Recipient',
      bankName: 'Bank',
      bankAccount: 'Account number',
      bankReference: 'Transfer title',
      bankAmount: 'Amount',
      bankHint: 'Make a bank transfer to the account below with the order number as the title. We will process the order once the payment arrives.',
      blikPhoneTitle: 'Pay with BLIK phone transfer',
      bankPayTitle: 'Pay by bank transfer',
      blikPhoneNumber: 'Phone number',
      blikPhoneHint: 'In your banking app choose BLIK phone transfer, enter this number, the amount and the order number as the title. We will process the order once the payment arrives.',
      itemFallbackName: 'Product',
    },
  }
  return dict[lang]?.[key] || dict.pl[key] || key
}

const headingText = computed(() => extractValue(props.data?.heading?.text) || t('heading'))
const thankYouMessageText = computed(
  () => extractValue(props.data?.thank_you_message?.text) || t('thankYouMessage')
)
const continueShoppingText = computed(
  () => extractValue(props.data?.continue_shopping_button?.text) || t('continueShopping')
)
const continueShoppingHref = computed(() => props.data?.continue_shopping_button?.href || '/')

const order = ref<StorefrontOrder | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const isPolling = ref(false)
let pollTimer: ReturnType<typeof setTimeout> | null = null
let pollDeadline = 0

const orderNumber = computed(() => {
  if (typeof window === 'undefined') return null
  return new URL(window.location.href).searchParams.get('order')
})

const paymentStatusLabel = computed(() => {
  if (!order.value) return ''
  const s = order.value.payment_status
  const map: Record<string, string> = {
    paid: 'statusPaid',
    pending: 'statusPending',
    failed: 'statusFailed',
    cancelled: 'statusCancelled',
    refunded: 'statusRefunded',
  }
  return t(map[s] || s)
})

// Item name comes back as `product_name` from the order serializer; `name`
// is a legacy fallback. Never render an empty cell.
function itemName(item: any): string {
  return item?.product_name || item?.name || t('itemFallbackName')
}
function itemImage(item: any): string | null {
  return item?.product?.image || null
}

// Prettify the payment method code for the summary card.
const PAYMENT_METHOD_LABELS: Record<string, string> = {
  przelewy24: 'Przelewy24',
  p24: 'Przelewy24',
  stripe: props.language === 'en' ? 'Card (Stripe)' : 'Karta (Stripe)',
  blik: 'BLIK',
  cod: props.language === 'en' ? 'Cash on delivery' : 'Za pobraniem',
  transfer: props.language === 'en' ? 'Bank transfer' : 'Przelew bankowy',
  bank_transfer: props.language === 'en' ? 'Bank transfer' : 'Przelew bankowy',
  blik_phone: props.language === 'en' ? 'BLIK phone transfer' : 'BLIK na telefon',
}
const paymentMethodLabel = computed(() => {
  const m = order.value?.payment_method
  if (!m) return null
  return PAYMENT_METHOD_LABELS[m] || m
})

function stopPolling() {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = null
  }
  isPolling.value = false
}

async function fetchOrder() {
  if (!orderNumber.value) {
    error.value = t('missingOrder')
    loading.value = false
    return
  }
  if (!isAvailable.value || !client.value) {
    error.value = t('fetchError')
    loading.value = false
    return
  }

  try {
    const { data } = await client.value.getOrderByNumber(orderNumber.value)
    order.value = data
    loading.value = false

    const status = data.payment_status
    if (status === 'failed' || status === 'cancelled' || status === 'expired') {
      stopPolling()
      if (typeof window !== 'undefined') {
        window.location.replace(`${failureRoute.value}?order=${orderNumber.value}`)
      }
      return
    }

    trackPurchaseOnce(data.order_number, {
      currency: data.currency || currency.value,
      value: data.total,
      shipping: data.shipping_cost,
      items: (data.items || []).map((i) => analyticsItem(i.sku, i.product_name || i.name, i.unit_price, i.quantity)),
    })

    // Transfer / COD stay pending until someone books the money — nothing to wait for.
    const offline = ['bank_transfer', 'cod', 'blik_phone'].includes(data.payment_method)
    if (status === 'pending' && !offline && Date.now() < pollDeadline) {
      isPolling.value = true
      pollTimer = setTimeout(fetchOrder, 3000)
    } else {
      stopPolling()
    }
  } catch (e: any) {
    const status = e?.status ?? e?.response?.status
    const raw = String(e?.message || '')
    if (status === 404 || /not\s*found/i.test(raw)) {
      error.value = t('orderNotFound').replace('{order}', orderNumber.value || '')
    } else {
      error.value = t('fetchError')
    }
    loading.value = false
    stopPolling()
  }
}

onMounted(() => {
  pollDeadline = Date.now() + pendingPollSeconds.value * 1000
  fetchOrder()
})

onBeforeUnmount(() => {
  stopPolling()
})

function formatOrderPrice(value: number | null | undefined): string {
  if (value === null || value === undefined) return ''
  return formatPrice(value, (order.value as any)?.currency || currency.value)
}
</script>

<template>
  <div class="lcms-order-success">
    <h2 class="lcms-order-success__heading">{{ headingText }}</h2>

    <!-- Loading -->
    <div v-if="loading" class="lcms-order-success__loading">
      <p>{{ t('loading') }}</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="lcms-order-success__error">
      <p>{{ error }}</p>
    </div>

    <!-- Pending polling -->
    <div v-else-if="isPolling" class="lcms-order-success__pending">
      <p>{{ t('processing') }}</p>
    </div>

    <!-- Order content -->
    <div v-else-if="order" class="lcms-order-success__content">
      <p class="lcms-order-success__message">{{ thankYouMessageText }}</p>

      <div v-if="showOrderNumber" class="lcms-order-success__ordernum">
        <span class="lcms-order-success__ordernum-label">{{ t('orderNumber') }}</span>
        <span class="lcms-order-success__ordernum-badge">{{ order.order_number }}</span>
      </div>

      <!-- Jak zapłacić (przelew / BLIK na telefon) — od razu pod numerem
           zamówienia, zanim klient zjedzie do produktów. -->
      <section
        v-if="order.bank_transfer && order.payment_status !== 'paid'"
        class="lcms-order-success__payinfo"
      >
        <div class="lcms-order-success__payinfo-head">
          <h3>{{ t('bankPayTitle') }}</h3>
          <span class="lcms-order-success__payinfo-amount">{{ formatOrderPrice(order.bank_transfer.amount) }}</span>
        </div>
        <p>{{ t('bankHint') }}</p>
        <dl class="lcms-order-success__payinfo-list">
          <dt>{{ t('bankRecipient') }}</dt>
          <dd>
            {{ order.bank_transfer.account_holder }}<template v-if="order.bank_transfer.account_address">, {{ order.bank_transfer.account_address }}</template>
          </dd>
          <template v-if="order.bank_transfer.bank_name">
            <dt>{{ t('bankName') }}</dt>
            <dd>{{ order.bank_transfer.bank_name }}</dd>
          </template>
          <dt>{{ t('bankAccount') }}</dt>
          <dd>{{ order.bank_transfer.account_number }}</dd>
          <template v-if="order.bank_transfer.swift">
            <dt>SWIFT/BIC</dt>
            <dd>{{ order.bank_transfer.swift }}</dd>
          </template>
          <dt>{{ t('bankReference') }}</dt>
          <dd class="lcms-order-success__payinfo-ref">{{ order.bank_transfer.transfer_title }}</dd>
          <dt>{{ t('bankAmount') }}</dt>
          <dd>{{ formatOrderPrice(order.bank_transfer.amount) }}</dd>
        </dl>
      </section>

      <section
        v-if="order.blik_phone && order.payment_status !== 'paid'"
        class="lcms-order-success__payinfo"
      >
        <div class="lcms-order-success__payinfo-head">
          <h3>{{ t('blikPhoneTitle') }}</h3>
          <span class="lcms-order-success__payinfo-amount">{{ formatOrderPrice(order.blik_phone.amount) }}</span>
        </div>
        <p>{{ t('blikPhoneHint') }}</p>
        <dl class="lcms-order-success__payinfo-list">
          <dt>{{ t('blikPhoneNumber') }}</dt>
          <dd>{{ order.blik_phone.phone }}</dd>
          <template v-if="order.blik_phone.recipient">
            <dt>{{ t('bankRecipient') }}</dt>
            <dd>{{ order.blik_phone.recipient }}</dd>
          </template>
          <dt>{{ t('bankReference') }}</dt>
          <dd class="lcms-order-success__payinfo-ref">{{ order.blik_phone.transfer_title }}</dd>
          <dt>{{ t('bankAmount') }}</dt>
          <dd>{{ formatOrderPrice(order.blik_phone.amount) }}</dd>
        </dl>
      </section>

      <section v-if="showItems && order.items?.length" class="lcms-order-success__items">
        <h3>{{ t('orderItems') }}</h3>
        <ul>
          <li v-for="item in order.items" :key="item.uuid">
            <div class="lcms-order-success__item-thumb">
              <img
                v-if="itemImage(item)"
                :src="itemImage(item)!"
                :alt="itemName(item)"
              >
              <span v-else class="lcms-order-success__item-thumb-ph">◵</span>
            </div>
            <span class="lcms-order-success__item-name">{{ itemName(item) }}</span>
            <span class="lcms-order-success__item-qty">{{ item.quantity }} {{ t('qty') }}</span>
            <span class="lcms-order-success__item-price">{{ formatOrderPrice(item.subtotal) }}</span>
          </li>
        </ul>
      </section>

      <section v-if="showTotals" class="lcms-order-success__totals">
        <div><span>{{ t('subtotal') }}</span><span>{{ formatOrderPrice(order.subtotal) }}</span></div>
        <div v-if="order.shipping_cost"><span>{{ t('shipping') }}</span><span>{{ formatOrderPrice(order.shipping_cost) }}</span></div>
        <div v-if="order.payment_fee"><span>{{ t('paymentFee') }}</span><span>{{ formatOrderPrice(order.payment_fee) }}</span></div>
        <div v-if="order.discount"><span>{{ t('discount') }}</span><span>−{{ formatOrderPrice(order.discount) }}</span></div>
        <div class="lcms-order-success__total"><span>{{ t('total') }}</span><span>{{ formatOrderPrice(order.total) }}</span></div>
      </section>

      <!-- Two clean cards: shipping address + payment -->
      <div class="lcms-order-success__cards">
        <section
          v-if="showShippingAddress && order.shipping_address"
          class="lcms-order-success__card"
        >
          <h3>{{ t('shippingAddress') }}</h3>
          <p>
            {{ order.customer_name }}<br>
            {{ order.shipping_address.street }}<br>
            {{ order.shipping_address.postal_code }} {{ order.shipping_address.city }}<br>
            {{ order.shipping_address.country }}
          </p>
        </section>

        <section
          v-if="showPaymentStatus"
          class="lcms-order-success__card"
        >
          <h3>{{ t('paymentSection') }}</h3>
          <dl class="lcms-order-success__card-list">
            <dt>{{ t('paymentStatus') }}</dt>
            <dd>{{ paymentStatusLabel }}</dd>
            <template v-if="paymentMethodLabel">
              <dt>{{ t('paymentMethod') }}</dt>
              <dd>{{ paymentMethodLabel }}</dd>
            </template>
          </dl>
        </section>
      </div>

      <div class="lcms-order-success__actions">
        <a :href="continueShoppingHref" class="lcms-order-success__btn">
          {{ continueShoppingText }}
        </a>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lcms-order-success {
  max-width: 720px;
  margin: 0 auto;
}

.lcms-order-success__heading {
  text-align: center;
  margin-bottom: 1rem;
}

.lcms-order-success__message {
  text-align: center;
  opacity: 0.85;
  margin-bottom: 2rem;
}

/* Order number — centered, larger, in a pill badge */
.lcms-order-success__ordernum {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  margin: 2rem 0 3rem;
}

.lcms-order-success__ordernum-label {
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--lcms-color-muted, #6b7280);
}

.lcms-order-success__ordernum-badge {
  display: inline-block;
  padding: 0.45rem 1.25rem;
  border-radius: 999px;
  background: var(--lcms-color-background-alt, #f1f3f5);
  border: 1px solid var(--lcms-color-border, #e9ecef);
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--lcms-color-text, #1f2937);
}

/* Generous breathing room around the items block */
.lcms-order-success__items {
  margin-bottom: 3rem;
}

.lcms-order-success__items h3 {
  margin-bottom: 1rem;
}

.lcms-order-success__items ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.lcms-order-success__items li {
  display: grid;
  grid-template-columns: 48px 1fr auto auto;
  align-items: center;
  gap: 1rem;
  padding: 0.6rem 0;
  border-bottom: 1px solid var(--lcms-color-border, #eee);
}

.lcms-order-success__item-thumb {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  overflow: hidden;
  background: var(--lcms-color-background-alt, #f1f3f5);
  border: 1px solid var(--lcms-color-border, #e9ecef);
  display: flex;
  align-items: center;
  justify-content: center;
}

.lcms-order-success__item-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.lcms-order-success__item-thumb-ph {
  color: var(--lcms-color-muted, #adb5bd);
  font-size: 1.25rem;
  line-height: 1;
}

.lcms-order-success__item-name {
  font-weight: 600;
  min-width: 0;
}

.lcms-order-success__item-qty {
  color: var(--lcms-color-muted, #6b7280);
  white-space: nowrap;
}

.lcms-order-success__item-price {
  font-weight: 600;
  white-space: nowrap;
}

.lcms-order-success__totals {
  margin: 1.5rem 0;
}

.lcms-order-success__totals > div {
  display: flex;
  justify-content: space-between;
  padding: 0.25rem 0;
}

.lcms-order-success__total {
  font-weight: 700;
  font-size: 1.15rem;
  border-top: 1px solid var(--lcms-color-border, #eee);
  padding-top: 0.75rem !important;
  margin-top: 0.5rem;
}

/* Two clean cards: shipping address + payment */
.lcms-order-success__cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.25rem;
  margin: 2rem 0 0;
}

@media (max-width: 560px) {
  .lcms-order-success__cards {
    grid-template-columns: 1fr;
  }
}

.lcms-order-success__card {
  background: var(--lcms-color-background-alt, #f8f9fa);
  border: 1px solid var(--lcms-color-border, #eee);
  border-radius: 8px;
  padding: 1.1rem 1.25rem;
}

.lcms-order-success__card h3 {
  margin: 0 0 0.6rem;
  font-size: 1rem;
}

.lcms-order-success__card p {
  margin: 0;
  line-height: 1.6;
}

.lcms-order-success__card-list {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.25rem 0.75rem;
  margin: 0;
}

.lcms-order-success__card-list dt {
  color: var(--lcms-color-muted, #6b7280);
  font-weight: 500;
}

.lcms-order-success__card-list dd {
  margin: 0;
  font-weight: 600;
}

.lcms-order-success__payinfo {
  margin: 1.5rem auto 2rem;
  padding: 1.1rem 1.25rem;
  background: var(--lcms-color-background-alt, #f8f9fa);
  border: 1px solid var(--lcms-color-border, #eee);
  border-radius: 8px;
}

.lcms-order-success__payinfo-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
  margin: 0 0 0.9rem;
}

.lcms-order-success__payinfo h3 {
  margin: 0;
  font-size: 1.05rem;
}

.lcms-order-success__payinfo-amount {
  font-family: var(--lcms-font-heading, inherit);
  font-size: 1.05rem;
  font-weight: 700;
  white-space: nowrap;
}

.lcms-order-success__payinfo p {
  margin: 0 0 0.75rem;
  line-height: 1.6;
}

.lcms-order-success__payinfo-list {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.55rem 0.9rem;
  margin: 0;
  line-height: 1.5;
}

.lcms-order-success__payinfo-list dt {
  color: var(--lcms-color-muted, #6b7280);
  font-weight: 400;
}

.lcms-order-success__payinfo-list dd {
  margin: 0;
  font-weight: 400;
}

.lcms-order-success__payinfo-list dd.lcms-order-success__payinfo-ref {
  font-weight: 600;
}

.lcms-order-success__actions {
  text-align: center;
  margin-top: 3.5rem;
}

.lcms-order-success__btn {
  display: inline-block;
  padding: 0.75rem 1.5rem;
  background: var(--lcms-color-primary, #3d2b1f);
  color: var(--lcms-color-white, #fff);
  text-decoration: none;
  border-radius: 4px;
}

.lcms-order-success__loading,
.lcms-order-success__pending,
.lcms-order-success__error {
  text-align: center;
  padding: 2rem 0;
}

.lcms-order-success__error {
  color: var(--lcms-color-danger, #e74c3c);
}
</style>
