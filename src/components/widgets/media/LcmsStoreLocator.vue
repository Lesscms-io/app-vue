<template>
  <section
    class="lcms-store-locator"
    :class="{ 'lcms-store-locator--stacked': !mapEnabled || !listEnabled }"
    :style="rootStyle"
  >
    <component
      :is="headingTag"
      v-if="title"
      class="lcms-store-locator__heading"
    >
      {{ title }}
    </component>

    <div class="lcms-store-locator__toolbar">
      <input
        v-model="query"
        class="lcms-store-locator__search"
        type="search"
        :placeholder="searchPlaceholder"
        :style="inputStyle"
      >
      <select
        v-if="showCountryFilter && countryOptions.length"
        v-model="countryValue"
        class="lcms-store-locator__select"
        :style="inputStyle"
      >
        <option value="">
          {{ allCountriesLabel }}
        </option>
        <option v-for="opt in countryOptions" :key="opt.value" :value="opt.value">
          {{ opt.label }}
        </option>
      </select>
      <button
        v-if="showNearMe"
        type="button"
        class="lcms-button__link lcms-store-locator__near-me"
        :class="[`lcms-button__link--${nearMeStyle}`, `lcms-button__link--size-${nearMeSize}`]"
        :style="nearMeInlineStyle"
        @click="locateMe"
      >
        {{ nearMeLabel }}
      </button>
    </div>
    <p v-if="geoError" class="lcms-store-locator__geo-error">
      {{ geoError }}
    </p>

    <div class="lcms-store-locator__body">
      <div v-if="mapEnabled" class="lcms-store-locator__map-wrap">
        <div
          ref="mapEl"
          class="lcms-store-locator__map"
          :style="{ height: mapHeight + 'px' }"
        />
      </div>

      <div v-if="listEnabled" class="lcms-store-locator__list">
        <div class="lcms-store-locator__count">
          {{ results.length }} / {{ stores.length }}
        </div>
        <div v-if="visibleResults.length === 0" class="lcms-store-locator__empty">
          {{ noResultsLabel }}
        </div>
        <button
          v-for="s in visibleResults"
          :key="s.id || s.name + s.city + s.postal_code"
          type="button"
          class="lcms-store-locator__card"
          @click="selectStore(s)"
        >
          <span class="lcms-store-locator__name">{{ s.name }}</span>
          <span class="lcms-store-locator__address">{{ [s.street, s.city, s.province, s.postal_code].filter(Boolean).join(', ') }}</span>
          <span v-if="showPhone && s.phone" class="lcms-store-locator__phone">{{ s.phone }}</span>
          <span v-if="showDistance && s.distance != null" class="lcms-store-locator__distance">{{ formatDistance(s.distance) }}</span>
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, nextTick, ref, watch, type Ref } from 'vue'
import { useLanguage } from '@/composables/useLanguage'

interface Store {
  id: string | null
  name: string
  street: string
  city: string
  province: string
  postal_code: string
  country: string
  phone: string
  lat: number | null
  lng: number | null
  distance?: number | null
}

const props = defineProps<{
  data: {
    widget_type: string
    widget?: Record<string, any>
    config?: Record<string, any>
    settings?: Record<string, unknown>
  }
  language?: string
}>()

const { extractValue } = useLanguage(props.language)
const projectConfig = inject<Ref<Record<string, any> | null>>('lesscms-project-config', ref(null))
const projectStyles = computed(() => projectConfig?.value?.styles || {})

const config = computed<Record<string, any>>(() => props.data.widget || props.data.config || {})
const headingGroup = computed(() => config.value.heading || {})
const configGroup = computed(() => config.value.config || {})
const textsGroup = computed(() => config.value.texts || {})
const mapGroup = computed(() => config.value.map || {})

const mapEnabled = computed(() => configGroup.value.map_enabled !== false)
const listEnabled = computed(() => configGroup.value.list_enabled !== false)
const showCountryFilter = computed(() => configGroup.value.show_country_filter !== false)
const showNearMe = computed(() => configGroup.value.show_near_me !== false)
const showPhone = computed(() => configGroup.value.show_phone !== false)
const showDistance = computed(() => configGroup.value.show_distance !== false)
const mapHeight = computed(() => Number(configGroup.value.map_height) || 480)
const resultsLimit = computed(() => Number(configGroup.value.results_limit) || 50)
const zoomOnSelect = computed(() => Number(configGroup.value.zoom_on_select) || 12)

// ---------- colors / typography ----------
function resolveColor(val: string | null | undefined): string | null {
  if (!val) return null
  if (val.startsWith('var:')) {
    const parts = val.split(':')
    const code = parts[1]
    const opacity = parts.length >= 3 ? parseInt(parts[2]) : 100
    if (opacity < 100) return `color-mix(in srgb, var(--lcms-color-${code}) ${opacity}%, transparent)`
    return `var(--lcms-color-${code})`
  }
  return val
}

const headingTag = computed(() => headingGroup.value.tag || 'h2')
const title = computed(() => extractValue(headingGroup.value.text) || '')

const cardGroup = computed(() => config.value.card || {})
const rootStyle = computed(() => {
  const heading = headingGroup.value
  const vars: Record<string, string> = {}
  const set = (name: string, value: string | null | undefined) => { if (value) vars[name] = value }
  set('--sl-heading-color', resolveColor(heading.color))
  set('--sl-heading-hover', resolveColor(heading['color:hover']))
  set('--sl-card-bg', resolveColor(cardGroup.value.background))
  set('--sl-card-border', resolveColor(cardGroup.value.border_color))
  set('--sl-name-color', resolveColor(cardGroup.value.name_color))
  set('--sl-text-color', resolveColor(cardGroup.value.text_color))
  set('--sl-accent', resolveColor(cardGroup.value.accent_color))
  set('--sl-marker', resolveColor(mapGroup.value.marker_color))
  set('--sl-cluster', resolveColor(mapGroup.value.cluster_color))
  return vars
})

const RADIUS_MAP: Record<string, string> = { none: '0', sm: '4px', md: '8px', lg: '12px', pill: '50px', circle: '50%' }

const inputStyle = computed(() => {
  const s = projectStyles.value
  const styles: Record<string, string> = {}
  if (s.input_border_radius) styles.borderRadius = RADIUS_MAP[s.input_border_radius] || '8px'
  if (s.input_padding) styles.padding = `${s.input_padding}px`
  const bg = resolveColor(s.input_background_color)
  if (bg) styles.backgroundColor = bg
  const txt = resolveColor(s.input_text_color)
  if (txt) styles.color = txt
  if (s.input_border_color || s.input_border_width || s.input_border_style) {
    const w = s.input_border_width ? `${s.input_border_width}px` : '1px'
    const st = s.input_border_style || 'solid'
    const c = resolveColor(s.input_border_color) || 'var(--lcms-color-border, #d1d5db)'
    styles.border = `${w} ${st} ${c}`
  }
  return styles
})

const nearMe = computed(() => config.value.near_me_button || {})
const nearMeStyle = computed(() => nearMe.value.style || 'primary')
const nearMeSize = computed(() => nearMe.value.size || 'md')
const nearMeInlineStyle = computed(() => {
  const styles: Record<string, string> = {}
  if (nearMe.value.border_radius) styles.borderRadius = RADIUS_MAP[nearMe.value.border_radius] || '8px'
  if (nearMe.value.padding) styles.padding = `${nearMe.value.padding}px`
  return styles
})

const searchPlaceholder = computed(() => extractValue(textsGroup.value.search_placeholder) || 'City, postal code or name')
const nearMeLabel = computed(() => extractValue(textsGroup.value.near_me_label) || 'Near me')
const directionsLabel = computed(() => extractValue(textsGroup.value.directions_label) || 'Directions')
const noResultsLabel = computed(() => extractValue(textsGroup.value.no_results_label) || 'No stores found')
const allCountriesLabel = computed(() => extractValue(textsGroup.value.all_countries_label) || 'All countries')

// ---------- data (enriched server-side by the API transformer) ----------
const stores = computed<Store[]>(() => (config.value.stores as Store[]) || [])

const query = ref('')
const countryValue = ref(configGroup.value.default_country ? `country:${configGroup.value.default_country}` : '')
const userPos = ref<{ lat: number; lng: number } | null>(null)
const geoError = ref('')
const sortByDistance = ref(false)

const countryOptions = computed(() => {
  const countries = [...new Set(stores.value.map((s) => s.country).filter(Boolean))]
  const opts: { value: string; label: string }[] = []
  for (const c of countries) {
    opts.push({ value: `country:${c}`, label: c === 'CA' ? 'Canada' : c === 'US' ? 'United States' : c })
    const provinces = [...new Set(stores.value.filter((s) => s.country === c && s.province).map((s) => s.province))]
    for (const p of provinces) opts.push({ value: `province:${c}:${p}`, label: `  ${p}` })
  }
  return opts
})

function matchesFilters(s: Store): boolean {
  if (countryValue.value.startsWith('country:') && s.country !== countryValue.value.slice(8)) return false
  if (countryValue.value.startsWith('province:')) {
    const [, c, p] = countryValue.value.split(':')
    if (s.country !== c || s.province !== p) return false
  }
  const q = query.value.trim().toLowerCase()
  if (!q) return true
  const compactPc = q.replace(/\s+/g, '').toUpperCase()
  return s.name.toLowerCase().includes(q)
    || s.city.toLowerCase().includes(q)
    || (compactPc.length >= 2 && s.postal_code.replace(/\s+/g, '').toUpperCase().startsWith(compactPc))
}

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

const results = computed<Store[]>(() => {
  let list = stores.value.filter(matchesFilters)
  if (sortByDistance.value && userPos.value) {
    const pos = userPos.value
    list = list
      .map((s) => ({ ...s, distance: s.lat !== null && s.lng !== null ? distanceKm(pos, s as any) : null }))
      .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
  }
  return list
})

const visibleResults = computed(() => results.value.slice(0, resultsLimit.value))

function formatDistance(km: number): string {
  return (km < 10 ? km.toFixed(1) : String(Math.round(km))) + ' km'
}

function locateMe() {
  if (!navigator.geolocation) {
    geoError.value = 'Geolocation not supported'
    return
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      userPos.value = { lat: pos.coords.latitude, lng: pos.coords.longitude }
      sortByDistance.value = true
      geoError.value = ''
    },
    () => { geoError.value = 'Location unavailable' }
  )
}

// ---------- map (Leaflet loaded from CDN on the client only) ----------
const mapEl = ref<HTMLElement | null>(null)
let L: any = null
let map: any = null
let clusterLayer: any = null
const markerById = new Map<string, any>()

function loadLeaflet(): Promise<any> {
  return new Promise((resolve, reject) => {
    if ((window as any).L) return resolve((window as any).L)
    if (!document.querySelector('link[href*="leaflet"]')) {
      const css = document.createElement('link')
      css.rel = 'stylesheet'
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(css)
    }
    if (!document.querySelector('script[src*="leaflet"]')) {
      const script = document.createElement('script')
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      script.onerror = () => reject(new Error('Failed to load Leaflet'))
      document.head.appendChild(script)
    }
    const started = Date.now()
    const check = setInterval(() => {
      if ((window as any).L) { clearInterval(check); resolve((window as any).L) }
      else if (Date.now() - started > 15000) { clearInterval(check); reject(new Error('Leaflet timeout')) }
    }, 50)
  })
}

function escapeHtml(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c])
}

function popupHtml(s: Store): string {
  const addressLine = [s.street, [s.city, s.province, s.postal_code].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const phone = showPhone.value && s.phone ? `<div class="lcms-store-locator__popup-phone">${escapeHtml(s.phone)}</div>` : ''
  return `<div class="lcms-store-locator__popup">
    <strong class="lcms-store-locator__popup-name">${escapeHtml(s.name)}</strong>
    <div>${escapeHtml(addressLine)}</div>
    ${phone}
    <a class="lcms-store-locator__popup-link" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}">${escapeHtml(directionsLabel.value)} &rarr;</a>
  </div>`
}

function pinIcon() {
  return L.divIcon({
    className: 'lcms-store-locator__pin-wrap',
    html: '<span class="lcms-store-locator__pin"></span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  })
}

function clusterIcon(count: number) {
  return L.divIcon({
    className: 'lcms-store-locator__cluster-wrap',
    html: `<span class="lcms-store-locator__cluster">${count}</span>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  })
}

// Grid clustering in projected pixels (60px cells) at the current zoom
function renderMarkers() {
  if (!map || !L) return
  clusterLayer.clearLayers()
  markerById.clear()
  const zoom = map.getZoom()
  const buckets = new Map<string, Store[]>()
  for (const s of results.value) {
    if (s.lat === null || s.lng === null) continue
    const px = map.project([s.lat, s.lng], zoom)
    const key = `${Math.floor(px.x / 60)}:${Math.floor(px.y / 60)}`
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key)!.push(s)
  }
  for (const group of buckets.values()) {
    if (group.length === 1) {
      const s = group[0]
      const marker = L.marker([s.lat, s.lng], { icon: pinIcon(), title: s.name })
      marker.bindPopup(popupHtml(s))
      if (s.id) markerById.set(s.id, marker)
      clusterLayer.addLayer(marker)
    } else {
      const lat = group.reduce((acc, s) => acc + (s.lat as number), 0) / group.length
      const lng = group.reduce((acc, s) => acc + (s.lng as number), 0) / group.length
      const cluster = L.marker([lat, lng], { icon: clusterIcon(group.length) })
      cluster.on('click', () => {
        map.fitBounds(L.latLngBounds(group.map((s) => [s.lat, s.lng])), { padding: [30, 30], maxZoom: 14 })
      })
      clusterLayer.addLayer(cluster)
    }
  }
}

function fitToResults() {
  if (!map || !L) return
  const pts = results.value.filter((s) => s.lat !== null && s.lng !== null).map((s) => [s.lat, s.lng])
  if (!pts.length) return
  map.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 12 })
}

function selectStore(s: Store) {
  if (!map || s.lat === null || s.lng === null) return
  map.setView([s.lat, s.lng], zoomOnSelect.value)
  const open = () => {
    const marker = s.id ? markerById.get(s.id) : null
    if (marker) marker.openPopup()
  }
  map.once('moveend', () => { renderMarkers(); open() })
  open()
}

async function initMap() {
  if (!mapEl.value || !mapEnabled.value || map) return
  try {
    L = await loadLeaflet()
  } catch (e) {
    console.error('StoreLocator: Leaflet not available', e)
    return
  }
  if (map || !mapEl.value) return
  map = L.map(mapEl.value, { scrollWheelZoom: false }).setView([45, -95], 3)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map)
  clusterLayer = L.layerGroup().addTo(map)
  map.on('zoomend', renderMarkers)
  renderMarkers()
  fitToResults()
}

watch(results, () => {
  renderMarkers()
  fitToResults()
})

onMounted(async () => {
  await nextTick()
  initMap()
})

onBeforeUnmount(() => {
  if (map) { map.remove(); map = null }
})
</script>

<style scoped>
.lcms-store-locator {
  font-family: var(--lcms-font-body, inherit);
  width: 100%;
}

.lcms-store-locator__heading {
  margin: 0 0 16px;
  color: var(--sl-heading-color, inherit);
  font-family: var(--lcms-font-heading, var(--lcms-font-body, inherit));
}
.lcms-store-locator__heading:hover { color: var(--sl-heading-hover, var(--sl-heading-color, inherit)); }

.lcms-store-locator__toolbar { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.lcms-store-locator__search { flex: 1 1 220px; min-width: 0; padding: 8px 12px; border: 1px solid var(--lcms-color-border, #d1d5db); border-radius: 8px; font: inherit; }
.lcms-store-locator__select { flex: 0 1 200px; padding: 8px 12px; border: 1px solid var(--lcms-color-border, #d1d5db); border-radius: 8px; font: inherit; }
.lcms-store-locator__near-me { cursor: pointer; }
.lcms-store-locator__geo-error { font-size: 0.875rem; color: var(--lcms-color-danger, #b02a37); margin: 0 0 8px; }

.lcms-store-locator__body { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 16px; align-items: start; }
.lcms-store-locator--stacked .lcms-store-locator__body { grid-template-columns: minmax(0, 1fr); }
.lcms-store-locator__map { width: 100%; border-radius: var(--lcms-border-radius, 8px); overflow: hidden; background: var(--lcms-color-light, #eef1f4); }

.lcms-store-locator__list { max-height: 480px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
.lcms-store-locator__count { font-size: 0.875rem; color: var(--sl-text-color, inherit); }
.lcms-store-locator__empty { color: var(--sl-text-color, inherit); padding: 12px 0; }
.lcms-store-locator__card {
  display: flex; flex-direction: column; gap: 2px; text-align: left; cursor: pointer; font: inherit;
  background: var(--sl-card-bg, var(--lcms-color-white, #ffffff));
  border: 1px solid var(--sl-card-border, var(--lcms-color-border, #dee2e6));
  border-radius: var(--lcms-border-radius, 8px); padding: 12px; color: var(--sl-text-color, inherit);
}
.lcms-store-locator__card:hover { border-color: var(--sl-accent, var(--lcms-color-primary, #50a5f1)); }
.lcms-store-locator__name { font-weight: 600; color: var(--sl-name-color, inherit); }
.lcms-store-locator__distance { color: var(--sl-accent, var(--lcms-color-primary, #50a5f1)); font-size: 0.875rem; }

@media (max-width: 767px) {
  .lcms-store-locator__body { grid-template-columns: minmax(0, 1fr); }
}

:deep(.lcms-store-locator__pin) {
  display: block; width: 18px; height: 18px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
  background: var(--sl-marker, var(--lcms-color-primary, #50a5f1)); border: 2px solid var(--lcms-color-white, #ffffff);
}
:deep(.lcms-store-locator__cluster) {
  display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%;
  background: var(--sl-cluster, var(--lcms-color-primary, #50a5f1)); color: var(--lcms-color-white, #ffffff);
  font-weight: 600; border: 3px solid var(--lcms-color-white, #ffffff);
}
:deep(.lcms-store-locator__popup-name) { display: block; margin-bottom: 4px; }
:deep(.lcms-store-locator__popup-link) { display: inline-block; margin-top: 6px; }
</style>
