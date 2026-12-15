<script setup lang="ts">
/**
 * Product Price Widget (E-commerce)
 *
 * Displays product price with optional compare-at price and discount badge.
 */

import LcmsLowestPrice from './LcmsLowestPrice.vue'
import { computed, inject, type Ref } from 'vue'
import { getProductField } from '../../../utils/productField'
import { calculateDiscount, hasDisplayablePrice } from '../../../utils/currency'
import { useShopCurrency } from '../../../composables/useShopCurrency'
import { resolveColor } from '../../../utils/resolveColor'

defineOptions({ inheritAttrs: false })

interface Props {
  data: Record<string, any>
  language?: string
  settings?: Record<string, any>
}

const props = defineProps<Props>()

const product = inject<Ref<any> | null>('lcms-product', null)
const projectConfig = inject<Ref<any> | null>('lesscms-project-config', null)

const config = computed(() => props.data?.config || props.data || {})
const fieldPrice = computed(() => config.value.field_price || 'price')
const fieldComparePrice = computed(() => config.value.field_compare_price || 'compare_at_price')

const { currency, money } = useShopCurrency(projectConfig)

// Produkt z wariantami: klient płaci cenę wariantu, więc pokazujemy najniższą z nich.
const isContainer = computed(() => product?.value?.is_container === true && hasDisplayablePrice(product.value.price_min))
const fromLabel = computed(() =>
  isContainer.value && product?.value?.price_varies === true ? (props.language === 'en' ? 'from ' : 'od ') : ''
)

const price = computed(() => {
  if (isContainer.value && fieldPrice.value === 'price') return Number(product!.value.price_min)
  const val = getProductField(product?.value, fieldPrice.value)
  return val != null ? Number(val) : null
})

const comparePrice = computed(() => {
  if (isContainer.value) return null
  const val = getProductField(product?.value, fieldComparePrice.value)
  return val != null ? Number(val) : null
})

// Base price 0 = product priced by the configurator — nothing to show yet.
const showPrice = computed(() => hasDisplayablePrice(price.value))

const hasDiscount = computed(() =>
  showPrice.value && comparePrice.value != null && comparePrice.value > (price.value || 0)
)

const discountPercent = computed(() => {
  if (!hasDiscount.value || !comparePrice.value || !price.value) return 0
  return calculateDiscount(comparePrice.value, price.value)
})

// Element-group styles
const priceGroup = computed(() => props.data?.price || {})
const compareGroup = computed(() => props.data?.compare || {})
const badgeGroup = computed(() => props.data?.badge || {})
const showBadge = computed(() => badgeGroup.value.show !== false)

const priceStyle = computed(() => {
  const s: Record<string, string> = {}
  if (priceGroup.value.color) s.color = resolveColor(priceGroup.value.color)
  if (priceGroup.value.font_size) s.fontSize = `${priceGroup.value.font_size}px`
  if (priceGroup.value.font_weight) s.fontWeight = priceGroup.value.font_weight
  return s
})

const compareStyle = computed(() => {
  const s: Record<string, string> = {}
  if (compareGroup.value.color) s.color = resolveColor(compareGroup.value.color)
  if (compareGroup.value.font_size) s.fontSize = `${compareGroup.value.font_size}px`
  return s
})

const badgeStyle = computed(() => {
  const s: Record<string, string> = {}
  if (badgeGroup.value.background) s.background = resolveColor(badgeGroup.value.background)
  if (badgeGroup.value.color) s.color = resolveColor(badgeGroup.value.color)
  return s
})
</script>

<template>
  <div v-if="showPrice" class="lcms-product-price">
    <span v-if="hasDiscount" class="lcms-product-price__original" :style="compareStyle">
      {{ money(comparePrice!) }}
    </span>
    <span class="lcms-product-price__current" :style="priceStyle">
      {{ fromLabel }}{{ money(price) }}
    </span>
    <span v-if="hasDiscount && showBadge" class="lcms-product-price__discount" :style="badgeStyle">
      -{{ discountPercent }}%
    </span>
    <LcmsLowestPrice v-if="hasDiscount" :product="product" :money="money" :language="language" />
  </div>
</template>

<style scoped>
.lcms-product-price {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 0.75rem;
  row-gap: 0.25rem;
  font-family: var(--lcms-font-body, system-ui, sans-serif);
}

.lcms-product-price__current {
  font-size: 2rem;
  font-weight: 800;
  color: var(--lcms-color-primary, #3b82f6);
  line-height: 1;
}

.lcms-product-price__original {
  font-size: 1.125rem;
  color: var(--lcms-color-muted, #9ca3af);
  text-decoration: line-through;
}

.lcms-product-price__discount {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--lcms-color-white, #fff);
  background: var(--lcms-color-danger, #ef4444);
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
}
</style>
