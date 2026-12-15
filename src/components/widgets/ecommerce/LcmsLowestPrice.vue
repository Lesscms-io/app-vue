<script setup lang="ts">
/**
 * Omnibus note under a reduced price: the lowest price from the 30 days before
 * the discount (`lowest_price_30d`). Renders nothing without a discount or when
 * the shop has no price history from before it.
 */

import { computed } from 'vue'

const props = defineProps<{
  product: any
  money: (amount: any) => string
  language?: string
}>()

const lowest = computed(() => {
  const p = props.product
  const value = Number(p?.lowest_price_30d)
  const reduced = Number(p?.price) > 0 && Number(p?.compare_at_price) > Number(p?.price)
  return reduced && value > 0 ? value : null
})

const label = computed(() =>
  (props.language || 'pl') === 'pl'
    ? 'Najniższa cena z 30 dni przed obniżką'
    : 'Lowest price in the 30 days before the discount'
)
</script>

<template>
  <p v-if="lowest !== null" class="lcms-lowest-price">{{ label }}: <span class="lcms-lowest-price__value">{{ money(lowest) }}</span></p>
</template>

<style scoped>
.lcms-lowest-price {
  flex-basis: 100%;
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.35;
  color: var(--lcms-color-muted, #6b7280);
}

.lcms-lowest-price__value {
  white-space: nowrap;
}
</style>
