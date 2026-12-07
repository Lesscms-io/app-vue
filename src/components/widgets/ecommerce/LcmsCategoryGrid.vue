<script setup lang="ts">
/**
 * Category Grid Widget (E-commerce)
 *
 * Displays product categories from LessCommerce.
 * source = 'all' (default): top-level categories in shop order.
 * source = 'manual': only the slugs listed in config.category_slugs, in that order
 * (subcategories allowed — the tree is flattened for lookup).
 */

import { computed, ref, onMounted, onServerPrefetch, watch, inject, type Ref } from 'vue'
import { useLanguage } from '../../../composables/useLanguage'
import { useStorefront } from '../../../composables/useStorefront'
import type { StorefrontCategory } from '../../../api/storefront'
import { categoryName } from '../../../api/storefront'
import { buildSrc, buildSrcset } from '../../../composables/useImageOptimization'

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

const config = computed(() => props.data?.config || props.data || {})
const headingText = computed(() => extractValue(props.data?.heading?.text) || '')

const columns = computed(() => Number(config.value.columns) || 3)
const columnsMobile = computed(() => Number(config.value.columns_mobile) || 1)
const showDescription = computed(() => config.value.show_description === true)
// 'overlay' (default): name on a gradient over the image; 'caption': square image, name below it
const cardStyle = computed(() => (config.value.card_style === 'caption' ? 'caption' : 'overlay'))

const source = computed(() => (config.value.source === 'manual' ? 'manual' : 'all'))
const manualSlugs = computed<string[]>(() => {
  const raw = config.value.category_slugs
  const list = Array.isArray(raw) ? raw : String(raw || '').split(/[\n,]/)
  return list.map((s: any) => String(s).trim()).filter(Boolean)
})

function flatten(tree: StorefrontCategory[]): StorefrontCategory[] {
  return tree.flatMap((c) => [c, ...flatten(c.children || [])])
}

function pickCategories(tree: StorefrontCategory[]): StorefrontCategory[] {
  if (source.value !== 'manual') return tree
  const bySlug = new Map(flatten(tree).filter((c) => c.slug).map((c) => [c.slug as string, c]))
  return manualSlugs.value.map((slug) => bySlug.get(slug)).filter(Boolean) as StorefrontCategory[]
}

const allCategories = ref<StorefrontCategory[]>([])
const categories = computed(() => pickCategories(allCategories.value))
const isLoading = ref(false)
const error = ref<string | null>(null)

const categoryUrl = (slug: string | null) => {
  if (!slug) return '#'
  const route = projectConfig?.value?.commerce?.routes?.category || '/kategoria/:slug'
  return route.replace(':slug', slug)
}

// Images on our proxy get resized variants; foreign hosts (e.g. an old shop) stay as they are.
const isProxied = (url: string) => /^https:\/\/img\.lesscms\.io\//.test(url)
const imageSrc = (url: string) => (isProxied(url) ? buildSrc(url, 480) : url)
const imageSrcset = (url: string) => (isProxied(url) ? buildSrcset(url, [240, 480, 800]) : undefined)
const imageSizes = computed(() => `(max-width: 768px) ${Math.round(100 / columnsMobile.value)}vw, ${Math.round(100 / columns.value)}vw`)

const gridStyle = computed(() => ({
  '--lcms-cat-cols-desktop': columns.value,
  '--lcms-cat-cols-mobile': columnsMobile.value,
} as any))

async function fetchCategories() {
  if (!client.value) return

  isLoading.value = true
  error.value = null

  try {
    const response = await client.value.getCategories()
    allCategories.value = response.data || []
  } catch (err: any) {
    error.value = err.message || (props.language === 'en' ? 'Failed to load categories' : 'Nie udało się załadować kategorii')
    allCategories.value = []
  } finally {
    isLoading.value = false
  }
}

onServerPrefetch(async () => {
  if (isAvailable.value) {
    await fetchCategories()
  }
})

onMounted(() => {
  if (isAvailable.value && allCategories.value.length === 0 && !error.value) {
    fetchCategories()
  }
})

watch(isAvailable, (avail) => {
  if (avail) fetchCategories()
})

const t = (key: string) => {
  const dict: Record<string, string> = props.language === 'en'
    ? { empty: 'No categories' }
    : { empty: 'Brak kategorii' }
  return dict[key] || ''
}
</script>

<template>
  <div class="lcms-category-grid">
    <h3 v-if="headingText" class="lcms-category-grid__heading">{{ headingText }}</h3>

    <div v-if="isLoading" class="lcms-category-grid__loading" :style="gridStyle">
      <div v-for="i in columns" :key="i" class="lcms-category-card lcms-category-card--skeleton" />
    </div>

    <div v-else-if="error" class="lcms-category-grid__error">{{ error }}</div>

    <div v-else-if="categories.length === 0" class="lcms-category-grid__empty">
      {{ t('empty') }}
    </div>

    <div v-else class="lcms-category-grid__grid" :style="gridStyle">
      <a
        v-for="category in categories"
        :key="category.uuid"
        :href="categoryUrl(category.slug)"
        class="lcms-category-card"
        :class="`lcms-category-card--${cardStyle}`"
      >
        <div class="lcms-category-card__image-wrap">
          <img
            v-if="category.image"
            :src="imageSrc(category.image)"
            :srcset="imageSrcset(category.image)"
            :sizes="imageSrcset(category.image) ? imageSizes : undefined"
            :alt="categoryName(category, language)"
            class="lcms-category-card__image"
            loading="lazy"
          />
          <div v-else class="lcms-category-card__placeholder">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M3 7h18M3 12h18M3 17h18" />
            </svg>
          </div>
          <div v-if="cardStyle === 'overlay'" class="lcms-category-card__overlay">
            <h4 class="lcms-category-card__name">{{ categoryName(category, language) }}</h4>
            <p v-if="showDescription && category.description" class="lcms-category-card__description">
              {{ category.description }}
            </p>
          </div>
        </div>
        <div v-if="cardStyle === 'caption'" class="lcms-category-card__caption">
          <span class="lcms-category-card__name">{{ categoryName(category, language) }}</span>
          <p v-if="showDescription && category.description" class="lcms-category-card__description">
            {{ category.description }}
          </p>
        </div>
      </a>
    </div>
  </div>
</template>

<style scoped>
.lcms-category-grid {
  font-family: var(--lcms-font-body, system-ui, sans-serif);
  color: var(--lcms-color-text, #1f2937);
}

.lcms-category-grid__heading {
  font-family: var(--lcms-font-heading, var(--lcms-font-body));
  font-size: var(--lcms-h2-font-size, 1.875rem);
  font-weight: var(--lcms-h2-font-weight, 700);
  color: var(--lcms-h2-color, var(--lcms-color-text));
  margin: 0 0 var(--lcms-section-gap, 1.5rem);
}

.lcms-category-grid__grid,
.lcms-category-grid__loading {
  display: grid;
  grid-template-columns: repeat(var(--lcms-cat-cols-desktop, 3), 1fr);
  gap: var(--lcms-section-gap, 1.5rem);
}

@media (max-width: 768px) {
  .lcms-category-grid__grid,
  .lcms-category-grid__loading {
    grid-template-columns: repeat(var(--lcms-cat-cols-mobile, 1), 1fr);
  }
}

.lcms-category-grid__empty,
.lcms-category-grid__error {
  text-align: center;
  padding: 3rem 1rem;
  color: var(--lcms-color-muted, #6b7280);
}

.lcms-category-grid__error {
  color: var(--lcms-color-danger, #ef4444);
}

.lcms-category-card {
  display: block;
  text-decoration: none;
  color: inherit;
  border-radius: var(--lcms-border-radius, 0.5rem);
  overflow: hidden;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.lcms-category-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
}

.lcms-category-card--skeleton {
  aspect-ratio: 4 / 3;
  background: linear-gradient(90deg, var(--lcms-color-background-alt, #f3f4f6) 0%, var(--lcms-color-border, #e5e7eb) 50%, var(--lcms-color-background-alt, #f3f4f6) 100%);
  background-size: 200% 100%;
  animation: lcms-skel 1.5s ease-in-out infinite;
}

.lcms-category-card__image-wrap {
  position: relative;
  aspect-ratio: 4 / 3;
  background: var(--lcms-color-background-alt, #f3f4f6);
  overflow: hidden;
}

.lcms-category-card__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}

.lcms-category-card:hover .lcms-category-card__image {
  transform: scale(1.05);
}

.lcms-category-card__placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--lcms-color-muted, #d1d5db);
}

.lcms-category-card__placeholder svg {
  width: 64px;
  height: 64px;
}

.lcms-category-card__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 1.5rem;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.7) 0%, rgba(0, 0, 0, 0.2) 60%, transparent 100%);
  color: var(--lcms-color-white, #fff);
}

.lcms-category-card__name {
  font-family: var(--lcms-font-heading, var(--lcms-font-body));
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0;
  line-height: 1.2;
}

.lcms-category-card__description {
  font-size: 0.875rem;
  margin: 0.5rem 0 0;
  opacity: 0.9;
  line-height: 1.4;
}

/* caption variant: square image, name in a band below — uniform tiles regardless of photo */
.lcms-category-card--caption {
  background: var(--lcms-color-background, #fff);
  box-shadow: 0 0 0 1px var(--lcms-color-border, #e5e7eb);
}

.lcms-category-card--caption .lcms-category-card__image-wrap {
  aspect-ratio: 1 / 1;
}

.lcms-category-card__caption {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 3.6rem;
  padding: 0.625rem 0.75rem;
  text-align: center;
  background: var(--lcms-color-background-alt, #f3f4f6);
}

.lcms-category-card__caption .lcms-category-card__name {
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--lcms-color-text, #1f2937);
}

.lcms-category-card--caption:hover .lcms-category-card__name {
  color: var(--lcms-color-primary, currentColor);
}

.lcms-category-card__caption .lcms-category-card__description {
  color: var(--lcms-color-muted, #6b7280);
}

@media (max-width: 768px) {
  .lcms-category-card__caption .lcms-category-card__name {
    font-size: 0.8125rem;
  }
}

@keyframes lcms-skel {
  0%, 100% { background-position: 200% 0; }
  50% { background-position: -200% 0; }
}
</style>
