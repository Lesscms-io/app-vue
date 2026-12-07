<script setup lang="ts">
/**
 * Menu Widget
 *
 * Renders a navigation menu fetched from the API.
 * Supports a hamburger toggle for mobile/tablet breakpoints.
 * Uses element-group structure: link, logo, config, cta, dropdown.
 */

import { computed, ref, inject, watch, onMounted, onUnmounted } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import { useMenu } from '@/composables/useMenu'
import { useLanguage } from '@/composables/useLanguage'
import { useResponsiveSettings } from '@/composables/useResponsiveSettings'
import { buildSrc, buildSrcset } from '@/composables/useImageOptimization'
import type { MenuItem } from '@/api/types'
import LcmsCurrencySwitcher from '../ecommerce/LcmsCurrencySwitcher.vue'
import LcmsLanguageSwitcher from './LcmsLanguageSwitcher.vue'

defineOptions({
  inheritAttrs: false
})

interface Props {
  data: Record<string, any>
  language?: string
  settings?: Record<string, any>
}

const props = defineProps<Props>()

const { extractValue } = useLanguage(props.language)
const { currentBreakpoint } = useResponsiveSettings()

const resolvePageUrl = inject<(code: string | null, uuid: string | null) => string>(
  'lesscms-resolve-page-url',
  () => '#'
)

const resolveCollectionUrl = inject<(collectionCode: string, slug: string) => string>(
  'lesscms-resolve-collection-url',
  () => '#'
)

// Scrolled state from parent section (sticky section provides this)
const sectionIsScrolled = inject('sectionIsScrolled', ref(false))

// Current path for active-item highlighting. The renderer provides it from
// the router (SSR-safe); outside Nuxt we fall back to window.location on mount.
const injectedCurrentPath = inject<Ref<string> | ComputedRef<string> | null>('lesscms-current-path', null)
const fallbackCurrentPath = ref('')
const currentPath = computed(() => injectedCurrentPath?.value ?? fallbackCurrentPath.value)

// Element groups
const linkGroup = computed(() => props.data.link || {})
const logoGroup = computed(() => props.data.logo || {})
const configGroup = computed(() => props.data.config || {})
const ctaGroup = computed(() => props.data.cta || {})
const dropdownGroup = computed(() => props.data.dropdown || {})
// Mobile drawer extras (hamburger mode only): search field, currency and language switchers
const drawerGroup = computed(() => props.data.drawer || {})
const drawerSearch = computed(() => drawerGroup.value.search === true)
const drawerSearchUrl = computed(() => drawerGroup.value.search_url || '/szukaj')
const drawerSearchPlaceholder = computed(() => {
  const v = drawerGroup.value.search_placeholder
  const text = v && typeof v === 'object' ? (extractValue(v) as string) : v
  return text || (props.language === 'en' ? 'Search products…' : 'Szukaj produktów…')
})
const drawerCurrency = computed(() => drawerGroup.value.currency === true)
const drawerLanguage = computed(() => drawerGroup.value.language === true)
const hasDrawerExtras = computed(() => drawerSearch.value || drawerCurrency.value || drawerLanguage.value)
const drawerQuery = ref('')

function submitDrawerSearch() {
  const q = drawerQuery.value.trim()
  if (!q) return
  const url = drawerSearchUrl.value
  closeHamburger()
  window.location.href = `${url}${url.includes('?') ? '&' : '?'}q=${encodeURIComponent(q)}`
}

// "All in <category>" row on top of an opened drawer submenu — the parent row only
// toggles the accordion, so without it the parent's own page is unreachable on phones.
function hasOwnUrl(item: MenuItem): boolean {
  const url = getItemUrl(item)
  return !!url && url !== '#'
}

function allInLabel(item: MenuItem): string {
  return `${props.language === 'en' ? 'All:' : 'Wszystko:'} ${getItemLabel(item)}`
}

// Config group
const menuCode = computed(() => configGroup.value.menu_code || '')
const labelField = computed(() => configGroup.value.label_field || '')
const layout = computed(() => configGroup.value.layout || 'horizontal')
// Layout preset — gdy ustawiony (logo-left/right/center-split/center-below) renderujemy
// uproszczony 1-rzędowy układ. Stare widgety bez tego pola lecą starym renderem (legacy).
const layoutPreset = computed(() => configGroup.value.layout_preset || '')
const isPresetMode = computed(() => !!layoutPreset.value)
const hamburgerBreakpoint = computed(() => configGroup.value.hamburger_breakpoint || 'never')
const itemsAlignment = computed(() => configGroup.value.items_alignment || 'left')
// Thin vertical divider between top-level items (horizontal lists only)
const linkDivider = computed(() => !!linkGroup.value.divider)
const itemsGap = computed(() => {
  const v = configGroup.value.items_gap
  if (v === 'sm') return 4
  if (v === 'md' || v === undefined || v === null) return 12
  if (v === 'lg') return 24
  const n = Number(v)
  if (isNaN(n)) return 12
  // The builder stores 0 for a cleared field, and every menu saved before
  // dividers existed carries that 0 as "default" — so 0 only means flush
  // when the dividers that need it are on; otherwise it stays the default.
  if (n === 0 && !linkDivider.value) return 12
  return n
})
const itemsPadding = computed(() => {
  const v = configGroup.value.items_padding
  if (v === null || v === undefined || v === 0) return null
  if (typeof v === 'number') return `${v}px`
  return v
})
const itemsIndent = computed(() => configGroup.value.items_indent || 0)

// Link group
const linkColor = computed(() => linkGroup.value.color || null)
const linkHoverColor = computed(() => linkGroup.value['color:hover'] || null)
const linkActiveColor = computed(() => linkGroup.value['color:active'] || null)
const linkActiveBackground = computed(() => linkGroup.value['background:active'] || null)
const linkBackground = computed(() => linkGroup.value.background || null)
const linkBackgroundHover = computed(() => linkGroup.value['background:hover'] || null)
const linkHoverAnimation = computed(() => linkGroup.value.hover_animation || 'none')
const linkHoverAnimationColor = computed(() => linkGroup.value.hover_animation_color || null)
const linkDividerColor = computed(() => linkGroup.value.divider_color || null)
// Caret / chevron after items that have a submenu (desktop lists; hamburger has its own toggle)
const dropdownIndicator = computed(() => configGroup.value.dropdown_indicator || 'none')

// Logo group
const logoLight = computed(() => logoGroup.value.light || '')
const logoDark = computed(() => logoGroup.value.dark || '')
const logoHeight = computed(() => logoGroup.value.height || 40)
const logoPosition = computed(() => logoGroup.value.position || 'left')
const logoType = computed(() => logoGroup.value.type || 'image')
const logoText = computed(() => logoGroup.value.text || '')
const logoFontFamily = computed(() => logoGroup.value.font_family || '')
const logoFontSize = computed(() => logoGroup.value.font_size || 20)
const logoFontWeight = computed(() => logoGroup.value.font_weight || '700')
const logoColor = computed(() => {
  const val = logoGroup.value.color as string | null
  if (!val) return null
  if (val.startsWith('var:')) return `var(--lcms-color-${val.split(':')[1]})`
  return val
})

// Optimized logo with srcset for responsive sizing. The logo renders at a
// fixed height, so size it by height (assume up to a 4:1 aspect) — the
// generic 200px "small image" preset upscales wide logos and blurs them.
const logoOptimized = computed(() => {
  const url = logoLight.value || logoDark.value
  if (!url) return null
  const width = Math.max(200, Math.ceil(logoHeight.value * 4 / 100) * 100)
  return {
    src: buildSrc(url, width),
    srcset: buildSrcset(url, [200, 400, 800, 1200]),
    sizes: `${width}px`
  }
})

// CTA group
const ctaText = computed(() => ctaGroup.value.html || ctaGroup.value.content || '')
const ctaPosition = computed(() => ctaGroup.value.position || 'right')
const ctaLinkType = computed(() => ctaGroup.value.link_type || 'custom')
const ctaUrl = computed(() => ctaGroup.value.url || '#')
const ctaPageId = computed(() => ctaGroup.value.page_id || null)
const ctaCollectionCode = computed(() => ctaGroup.value.collection_code || null)
const ctaEntryId = computed(() => ctaGroup.value.entry_id || null)
const ctaRouteUuid = computed(() => ctaGroup.value.route_uuid || null)
const ctaTargetBlank = computed(() => ctaGroup.value.target_blank || false)
const ctaStyle = computed(() => ctaGroup.value.style || 'info')
const ctaSize = computed(() => ctaGroup.value.size || 'md')
const ctaBorderRadius = computed(() => ctaGroup.value.border_radius || 'md')
const ctaIcon = computed(() => ctaGroup.value.icon || '')
const ctaIconPosition = computed(() => ctaGroup.value.icon_position || 'left')
// Custom CTA colors override the preset (`style`) via CSS vars
const ctaCustomColors = computed(() => !!ctaGroup.value.custom_colors)
const isCtaSvgIcon = computed(() => ctaIcon.value.startsWith('svg:'))
const ctaSvgContent = computed(() => isCtaSvgIcon.value ? ctaIcon.value.slice(4) : '')

// Dropdown group
const dropdownBg = computed(() => dropdownGroup.value.background || null)
const dropdownLinkColor = computed(() => dropdownGroup.value.link_color || null)
const dropdownLinkHoverColor = computed(() => dropdownGroup.value.link_hover_color || null)
const dropdownFontSize = computed(() => dropdownGroup.value.font_size || 14)
const linkFontSize = computed(() => linkGroup.value.font_size || 14)
const dropdownBorderRadius = computed(() => dropdownGroup.value.border_radius || 'md')
const dropdownShadow = computed(() => dropdownGroup.value.shadow || 'lg')

// Resolve CTA URL based on link type (prefer server-resolved URL)
const resolvedCtaUrl = computed(() => {
  const linkType = ctaLinkType.value
  const serverUrl = ctaUrl.value

  if (linkType === 'page') {
    if (serverUrl && serverUrl !== '#') return serverUrl
    if (ctaPageId.value) {
      const clientResolved = resolvePageUrl(null, ctaPageId.value)
      if (clientResolved && clientResolved !== '#') return clientResolved
    }
    return serverUrl
  }

  if (linkType === 'route' && ctaRouteUuid.value) {
    return resolvePageUrl(null, ctaRouteUuid.value)
  }

  if (linkType === 'entry') {
    if (serverUrl && serverUrl !== '#') return serverUrl
    if (ctaCollectionCode.value && ctaEntryId.value) {
      const clientResolved = resolveCollectionUrl(ctaCollectionCode.value, ctaEntryId.value)
      if (clientResolved && clientResolved !== '#') return clientResolved
    }
    return serverUrl
  }

  // For 'url' or fallback, use raw URL
  return serverUrl
})

const ctaInlineStyle = computed(() => {
  const style: Record<string, string> = {}
  if (ctaBorderRadius.value === 'pill') {
    style.borderRadius = '50px'
  } else if (ctaBorderRadius.value === 'lg') {
    style.borderRadius = '12px'
  } else if (ctaBorderRadius.value === 'sm') {
    style.borderRadius = '2px'
  }
  return style
})

const hasLogo = computed(() => logoType.value === 'text' ? !!logoText.value : !!(logoLight.value || logoDark.value))

function hexToRgba(hex: string, opacity: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${opacity / 100})`
}

function resolveColorValue(val: string | null): string | null {
  if (!val) return null
  if (val.startsWith('var:')) {
    const parts = val.split(':')
    const code = parts[1]
    const opacity = parts.length >= 3 ? parseInt(parts[2]) : 100
    if (opacity < 100) {
      return `color-mix(in srgb, var(--lcms-color-${code}) ${opacity}%, transparent)`
    }
    return `var(--lcms-color-${code})`
  }
  if (val.startsWith('#') && val.includes(':')) {
    const parts = val.split(':')
    const hex = parts[0]
    const opacity = parseInt(parts[1]) || 100
    if (opacity < 100) return hexToRgba(hex, opacity)
    return hex
  }
  return val
}

const menuCssVars = computed(() => {
  const vars: Record<string, string> = {}
  const lc = resolveColorValue(linkColor.value)
  const lhc = resolveColorValue(linkHoverColor.value)
  const lhb = resolveColorValue(linkBackground.value)
  const lhbh = resolveColorValue(linkBackgroundHover.value)
  if (lc) vars['--lcms-menu-link-color'] = lc
  if (lhc) vars['--lcms-menu-link-hover-color'] = lhc
  if (lhb) vars['--lcms-menu-link-bg'] = lhb
  if (lhbh) vars['--lcms-menu-link-hover-bg'] = lhbh
  const lac2 = resolveColorValue(linkActiveColor.value)
  const labg = resolveColorValue(linkActiveBackground.value)
  if (lac2) vars['--lcms-menu-link-active-color'] = lac2
  if (labg) vars['--lcms-menu-link-active-bg'] = labg
  vars['--lcms-menu-link-font-size'] = `${linkFontSize.value}px`
  vars['--lcms-menu-items-gap'] = `${itemsGap.value}px`
  if (itemsIndent.value) vars['--lcms-menu-items-indent'] = `${itemsIndent.value}px`
  const lac = resolveColorValue(linkHoverAnimationColor.value)
  if (lac) vars['--lcms-menu-link-hover-anim-color'] = lac
  else if (lhc) vars['--lcms-menu-link-hover-anim-color'] = lhc
  if (itemsPadding.value) vars['--lcms-menu-items-padding'] = itemsPadding.value
  const ldc = resolveColorValue(linkDividerColor.value)
  if (ldc) vars['--lcms-menu-divider-color'] = ldc

  if (ctaCustomColors.value) {
    const cbg = resolveColorValue(ctaGroup.value.background as string || null)
    const cc = resolveColorValue(ctaGroup.value.color as string || null)
    const cb = resolveColorValue(ctaGroup.value.border_color as string || null)
    const cbgh = resolveColorValue(ctaGroup.value['background:hover'] as string || null)
    const cch = resolveColorValue(ctaGroup.value['color:hover'] as string || null)
    if (cbg) vars['--lcms-menu-cta-bg'] = cbg
    if (cc) vars['--lcms-menu-cta-color'] = cc
    if (cb) vars['--lcms-menu-cta-border'] = cb
    if (cbgh) vars['--lcms-menu-cta-hover-bg'] = cbgh
    if (cch) vars['--lcms-menu-cta-hover-color'] = cch
  }

  // Scrolled state colors
  const slc = resolveColorValue(linkGroup.value['color:scrolled'] as string || null)
  const slogo = resolveColorValue(logoGroup.value['color:scrolled'] as string || null)
  const sctaC = resolveColorValue(ctaGroup.value['color:scrolled'] as string || null)
  const sctaBg = resolveColorValue(ctaGroup.value['background:scrolled'] as string || null)
  if (slc) vars['--lcms-menu-scrolled-link-color'] = slc
  if (slogo) vars['--lcms-menu-scrolled-logo-color'] = slogo
  if (sctaC) vars['--lcms-menu-scrolled-cta-color'] = sctaC
  if (sctaBg) vars['--lcms-menu-scrolled-cta-bg'] = sctaBg

  // Dropdown styling
  const dlc = resolveColorValue(dropdownLinkColor.value)
  const dlhc = resolveColorValue(dropdownLinkHoverColor.value)
  if (dlc) vars['--lcms-menu-dropdown-link-color'] = dlc
  if (dlhc) vars['--lcms-menu-dropdown-link-hover-color'] = dlhc
  const dbg = resolveColorValue(dropdownBg.value)
  if (dbg) {
    vars['--lcms-menu-dropdown-bg'] = dbg
    // custom dropdown background: the default light frame / hover tint would show as a white edge on dark menus
    vars['--lcms-menu-dropdown-border'] = dbg
    vars['--lcms-menu-dropdown-link-hover-bg'] = `color-mix(in srgb, ${dbg} 88%, #fff)`
  }
  vars['--lcms-menu-dropdown-font-size'] = `${dropdownFontSize.value}px`

  const radiusMap: Record<string, string> = { none: '0', sm: '4px', md: '8px', lg: '12px' }
  vars['--lcms-menu-dropdown-radius'] = radiusMap[dropdownBorderRadius.value] || '8px'

  const shadowMap: Record<string, string> = {
    none: 'none',
    sm: '0 1px 3px rgba(0,0,0,0.12)',
    md: '0 4px 6px rgba(0,0,0,0.1)',
    lg: '0 10px 25px rgba(0,0,0,0.15)'
  }
  vars['--lcms-menu-dropdown-shadow'] = shadowMap[dropdownShadow.value] || shadowMap.lg

  return vars
})

const { items, loading, error } = useMenu(menuCode, props.language)

// Split items for logo-center-split preset (logo siedzi w środku rzędu między dwiema połówkami).
const presetFirstHalf = computed(() => {
  if (!items.value?.length) return []
  const mid = Math.ceil(items.value.length / 2)
  return items.value.slice(0, mid)
})
const presetSecondHalf = computed(() => {
  if (!items.value?.length) return []
  const mid = Math.ceil(items.value.length / 2)
  return items.value.slice(mid)
})

const hamburgerOpen = ref(false)
const openSubmenus = ref<Record<string, boolean>>({})

function toggleSubmenu(itemId: string) {
  openSubmenus.value[itemId] = !openSubmenus.value[itemId]
}

const isHamburgerMode = computed(() => {
  if (hamburgerBreakpoint.value === 'never') return false
  if (hamburgerBreakpoint.value === 'mobile') return currentBreakpoint.value === 'mobile'
  if (hamburgerBreakpoint.value === 'tablet') return currentBreakpoint.value === 'mobile' || currentBreakpoint.value === 'tablet'
  return false
})

function toggleHamburger() {
  hamburgerOpen.value = !hamburgerOpen.value
  document.body.style.overflow = hamburgerOpen.value ? 'hidden' : ''
}

function closeHamburger() {
  hamburgerOpen.value = false
  document.body.style.overflow = ''
}

function handleLinkClick() {
  if (isHamburgerMode.value) {
    closeHamburger()
  }
}

// Reset submenus when drawer closes
watch(hamburgerOpen, (open) => {
  if (!open) {
    openSubmenus.value = {}
  }
})

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && hamburgerOpen.value) {
    closeHamburger()
  }
}

onMounted(() => {
  if (!injectedCurrentPath) fallbackCurrentPath.value = window.location.pathname
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
})

function getItemLabel(item: MenuItem): string {
  if (labelField.value && item.fields) {
    const val = item.fields[labelField.value]
    if (val) {
      const resolved = extractValue(val)
      if (resolved) return resolved as string
    }
  }
  // Bez label_field w konfiguracji: etykieta per język z pól pozycji (np. fields.etykieta = {pl, en}).
  const lang = props.language
  if (lang && item.fields) {
    for (const val of Object.values(item.fields)) {
      if (val && typeof val === 'object' && typeof (val as Record<string, unknown>)[lang] === 'string' && (val as Record<string, string>)[lang]) {
        return (val as Record<string, string>)[lang]
      }
    }
  }
  return extractValue(item.label) as string
}

function getItemUrl(item: MenuItem): string {
  return item.metadata?.url || '#'
}

function getItemTarget(item: MenuItem): string | undefined {
  return item.metadata?.target
}

// Path-only, no trailing slash (except root), no query/hash. Anchors and
// external hosts never match the current page.
function normalizePath(url: string | null | undefined): string | null {
  if (!url || url === '#' || url.startsWith('#')) return null
  let path = url
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) {
    try {
      const u = new URL(url)
      if (typeof window !== 'undefined' && u.host !== window.location.host) return null
      path = u.pathname
    } catch {
      return null
    }
  }
  path = path.split('#')[0].split('?')[0]
  if (!path.startsWith('/')) path = `/${path}`
  if (path.length > 1) path = path.replace(/\/+$/, '')
  return path
}

function isItemActive(item: MenuItem): boolean {
  const cur = normalizePath(currentPath.value)
  if (!cur) return false
  return normalizePath(getItemUrl(item)) === cur
}

function isItemActiveDeep(item: MenuItem): boolean {
  if (isItemActive(item)) return true
  return (item.children || []).some(child => isItemActive(child))
}
</script>

<template>
  <nav
    class="lcms-menu"
    :class="[
      `lcms-menu--${layout}`,
      `lcms-menu--align-${itemsAlignment}`,
      isPresetMode && !isHamburgerMode ? `lcms-menu--preset-${layoutPreset}` : '',
      linkHoverAnimation !== 'none' ? `lcms-menu--anim-${linkHoverAnimation}` : '',
      { 'lcms-menu--dividers': linkDivider && layout !== 'vertical', 'lcms-menu--hamburger': isHamburgerMode, 'lcms-menu--open': hamburgerOpen && isHamburgerMode, 'is-scrolled': sectionIsScrolled.value }
    ]"
    :style="menuCssVars"
  >
    <div
      v-if="loading"
      class="lcms-menu__loading"
    >
      <i class="fa-solid fa-spinner fa-spin" />
    </div>

    <div
      v-else-if="error"
      class="lcms-menu__error"
    >
      Failed to load menu
    </div>

    <!-- =========================================================
         PRESET MODE — uproszczony 1-rzędowy układ (logo + lista + CTA).
         Render tylko gdy layout_preset jest ustawiony I nie jesteśmy
         w hamburger mode. Hamburger zawsze leci legacy drawerem.
         ========================================================= -->
    <template v-else-if="isPresetMode && !isHamburgerMode">
      <a
        v-if="hasLogo"
        href="/"
        class="lcms-menu__logo lcms-menu__preset-logo"
      >
        <img
          v-if="logoType === 'image'"
          :src="logoOptimized?.src || logoLight || logoDark"
          :srcset="logoOptimized?.srcset || undefined"
          :sizes="logoOptimized?.sizes || undefined"
          :style="{ height: `${logoHeight}px` }"
          alt="Logo"
          decoding="async"
          class="lcms-menu__logo-img"
        >
        <span
          v-else
          class="lcms-menu__logo-text"
          :style="{ fontFamily: logoFontFamily || undefined, fontSize: `${logoFontSize}px`, fontWeight: logoFontWeight, color: logoColor || undefined }"
        >{{ logoText }}</span>
      </a>

      <ul class="lcms-menu__list lcms-menu__list--primary">
        <li
          v-for="item in (layoutPreset === 'logo-center-split' ? presetFirstHalf : items)"
          :key="item.id"
          class="lcms-menu__item"
          :class="{ 'lcms-menu__item--has-children': item.children && item.children.length > 0, 'lcms-menu__item--active': isItemActiveDeep(item) }"
        >
          <a
            :href="getItemUrl(item)"
            class="lcms-menu__link"
            :class="{ 'lcms-menu__link--active': isItemActive(item) }"
            :style="itemsPadding ? { padding: itemsPadding } : undefined"
            :target="getItemTarget(item)"
            @click="handleLinkClick"
          >
            {{ getItemLabel(item) }}
            <span v-if="dropdownIndicator !== 'none' && item.children && item.children.length > 0" class="lcms-menu__indicator" :class="`lcms-menu__indicator--${dropdownIndicator}`" aria-hidden="true">
              <svg v-if="dropdownIndicator === 'caret'" viewBox="0 0 10 6" width="10" height="6"><path d="M0 0h10L5 6z" fill="currentColor"/></svg>
              <svg v-else viewBox="0 0 12 12" width="12" height="12" fill="none"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </span>
          </a>
          <ul
            v-if="item.children && item.children.length > 0"
            class="lcms-menu__submenu"
          >
            <li
              v-for="child in item.children"
              :key="child.id"
              class="lcms-menu__subitem"
              :class="{ 'lcms-menu__subitem--has-children': child.children && child.children.length > 0 }"
            >
              <a
                :href="getItemUrl(child)"
                class="lcms-menu__sublink"
                :class="{ 'lcms-menu__sublink--active': isItemActiveDeep(child) }"
                :target="getItemTarget(child)"
                @click="handleLinkClick"
              >
                {{ getItemLabel(child) }}
              </a>
              <ul
                v-if="child.children && child.children.length > 0"
                class="lcms-menu__submenu lcms-menu__submenu--flyout"
              >
                <li
                  v-for="grandchild in child.children"
                  :key="grandchild.id"
                  class="lcms-menu__subitem"
                >
                  <a
                    :href="getItemUrl(grandchild)"
                    class="lcms-menu__sublink"
                    :class="{ 'lcms-menu__sublink--active': isItemActive(grandchild) }"
                    :target="getItemTarget(grandchild)"
                    @click="handleLinkClick"
                  >
                    {{ getItemLabel(grandchild) }}
                  </a>
                </li>
              </ul>
            </li>
          </ul>
        </li>
      </ul>

      <ul
        v-if="layoutPreset === 'logo-center-split' && presetSecondHalf.length > 0"
        class="lcms-menu__list lcms-menu__list--secondary"
      >
        <li
          v-for="item in presetSecondHalf"
          :key="item.id"
          class="lcms-menu__item"
          :class="{ 'lcms-menu__item--has-children': item.children && item.children.length > 0, 'lcms-menu__item--active': isItemActiveDeep(item) }"
        >
          <a
            :href="getItemUrl(item)"
            class="lcms-menu__link"
            :class="{ 'lcms-menu__link--active': isItemActive(item) }"
            :style="itemsPadding ? { padding: itemsPadding } : undefined"
            :target="getItemTarget(item)"
            @click="handleLinkClick"
          >
            {{ getItemLabel(item) }}
            <span v-if="dropdownIndicator !== 'none' && item.children && item.children.length > 0" class="lcms-menu__indicator" :class="`lcms-menu__indicator--${dropdownIndicator}`" aria-hidden="true">
              <svg v-if="dropdownIndicator === 'caret'" viewBox="0 0 10 6" width="10" height="6"><path d="M0 0h10L5 6z" fill="currentColor"/></svg>
              <svg v-else viewBox="0 0 12 12" width="12" height="12" fill="none"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </span>
          </a>
          <ul
            v-if="item.children && item.children.length > 0"
            class="lcms-menu__submenu"
          >
            <li
              v-for="child in item.children"
              :key="child.id"
              class="lcms-menu__subitem"
              :class="{ 'lcms-menu__subitem--has-children': child.children && child.children.length > 0 }"
            >
              <a
                :href="getItemUrl(child)"
                class="lcms-menu__sublink"
                :class="{ 'lcms-menu__sublink--active': isItemActiveDeep(child) }"
                :target="getItemTarget(child)"
                @click="handleLinkClick"
              >
                {{ getItemLabel(child) }}
              </a>
              <ul
                v-if="child.children && child.children.length > 0"
                class="lcms-menu__submenu lcms-menu__submenu--flyout"
              >
                <li
                  v-for="grandchild in child.children"
                  :key="grandchild.id"
                  class="lcms-menu__subitem"
                >
                  <a
                    :href="getItemUrl(grandchild)"
                    class="lcms-menu__sublink"
                    :class="{ 'lcms-menu__sublink--active': isItemActive(grandchild) }"
                    :target="getItemTarget(grandchild)"
                    @click="handleLinkClick"
                  >
                    {{ getItemLabel(grandchild) }}
                  </a>
                </li>
              </ul>
            </li>
          </ul>
        </li>
      </ul>

      <a
        v-if="ctaText"
        :href="resolvedCtaUrl"
        class="lcms-menu__cta lcms-menu__preset-cta"
        :class="[
          `lcms-menu__cta--${ctaStyle}`,
          `lcms-menu__cta--size-${ctaSize}`,
          { 'lcms-menu__cta--custom': ctaCustomColors }
        ]"
        :style="ctaInlineStyle"
        :target="ctaTargetBlank ? '_blank' : undefined"
        :rel="ctaTargetBlank ? 'noopener noreferrer' : undefined"
        @click="handleLinkClick"
      >
        <span v-if="isCtaSvgIcon && ctaIconPosition === 'left'" class="lcms-menu__cta-icon lcms-menu__cta-icon--left lcms-menu__cta-svg" v-html="ctaSvgContent" />
        <i v-else-if="ctaIcon && ctaIconPosition === 'left'" :class="ctaIcon" class="lcms-menu__cta-icon lcms-menu__cta-icon--left" />
        {{ ctaText }}
        <span v-if="isCtaSvgIcon && ctaIconPosition === 'right'" class="lcms-menu__cta-icon lcms-menu__cta-icon--right lcms-menu__cta-svg" v-html="ctaSvgContent" />
        <i v-else-if="ctaIcon && ctaIconPosition === 'right'" :class="ctaIcon" class="lcms-menu__cta-icon lcms-menu__cta-icon--right" />
      </a>
    </template>

    <template v-else>
      <!-- Logo (before hamburger in markup for left position) -->
      <a
        v-if="hasLogo && logoPosition === 'left'"
        href="/"
        class="lcms-menu__logo lcms-menu__logo--left"
      >
        <img
          v-if="logoType === 'image'"
          :src="logoOptimized?.src || logoLight || logoDark"
          :srcset="logoOptimized?.srcset || undefined"
          :sizes="logoOptimized?.sizes || undefined"
          :style="{ height: `${logoHeight}px` }"
          alt="Logo"
          decoding="async"
          class="lcms-menu__logo-img"
        >
        <span
          v-else
          class="lcms-menu__logo-text"
          :style="{ fontFamily: logoFontFamily || undefined, fontSize: `${logoFontSize}px`, fontWeight: logoFontWeight, color: logoColor || undefined }"
        >{{ logoText }}</span>
      </a>

      <!-- Hamburger toggle button (right-aligned) -->
      <button
        v-if="isHamburgerMode && !hamburgerOpen"
        class="lcms-menu__hamburger"
        type="button"
        aria-label="Toggle menu"
        aria-expanded="false"
        @click="toggleHamburger"
      >
        <span class="lcms-menu__hamburger-bar" />
        <span class="lcms-menu__hamburger-bar" />
        <span class="lcms-menu__hamburger-bar" />
      </button>

      <!-- Backdrop overlay (hamburger mode) -->
      <Transition name="lcms-backdrop">
        <div
          v-if="isHamburgerMode && hamburgerOpen"
          class="lcms-menu__backdrop"
          @click="closeHamburger"
        />
      </Transition>

      <!-- Menu drawer panel.
        `--open` only controls the hamburger drawer slide-in transform.
        Desktop visibility is handled by `.lcms-menu:not(.--hamburger)
        .lcms-menu__panel` (always-visible rule), so we must NOT add
        `--open` based on `!isHamburgerMode`. Doing that put the class
        into SSR HTML (server defaults to desktop because there's no
        window.innerWidth), and after hydration flipped the menu into
        hamburger mode the drawer was momentarily visible at
        translateX(0) instead of off-screen — that's the lingering
        white panel users saw on mobile after a fresh load. -->
      <div
        class="lcms-menu__panel"
        :class="{ 'lcms-menu__panel--open': hamburgerOpen }"
      >
        <!-- Drawer header: logo + close button -->
        <div v-if="isHamburgerMode" class="lcms-menu__drawer-header">
          <a v-if="hasLogo" href="/" class="lcms-menu__drawer-logo" @click="closeHamburger">
            <img
              v-if="logoType === 'image'"
              :src="logoOptimized?.src || logoLight || logoDark"
              :srcset="logoOptimized?.srcset || undefined"
              :sizes="logoOptimized?.sizes || undefined"
              :style="{ height: `${logoHeight}px` }"
              alt="Logo"
              decoding="async"
            >
            <span
              v-else
              class="lcms-menu__logo-text"
              :style="{ fontFamily: logoFontFamily || undefined, fontSize: `${logoFontSize}px`, fontWeight: logoFontWeight }"
            >{{ logoText }}</span>
          </a>
          <button
            class="lcms-menu__drawer-close"
            type="button"
            aria-label="Close menu"
            @click="closeHamburger"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M15 5L5 15M5 5l10 10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
        <!-- Logo (center position) -->
        <a
          v-if="hasLogo && logoPosition === 'center'"
          href="/"
          class="lcms-menu__logo lcms-menu__logo--center"
        >
          <img
            v-if="logoType === 'image'"
            :src="logoOptimized?.src || logoLight || logoDark"
            :srcset="logoOptimized?.srcset || undefined"
            :sizes="logoOptimized?.sizes || undefined"
            :style="{ height: `${logoHeight}px` }"
            alt="Logo"
            decoding="async"
            class="lcms-menu__logo-img"
          >
          <span
            v-else
            class="lcms-menu__logo-text"
            :style="{ fontFamily: logoFontFamily || undefined, fontSize: `${logoFontSize}px`, fontWeight: logoFontWeight, color: logoColor || undefined }"
          >{{ logoText }}</span>
        </a>

        <!-- CTA Button (left position) -->
        <a
          v-if="ctaText && ctaPosition === 'left'"
          :href="resolvedCtaUrl"
          class="lcms-menu__cta lcms-menu__cta--left"
          :class="[
            `lcms-menu__cta--${ctaStyle}`,
            `lcms-menu__cta--size-${ctaSize}`,
            { 'lcms-menu__cta--custom': ctaCustomColors }
          ]"
          :style="ctaInlineStyle"
          :target="ctaTargetBlank ? '_blank' : undefined"
          :rel="ctaTargetBlank ? 'noopener noreferrer' : undefined"
          @click="handleLinkClick"
        >
          <span v-if="isCtaSvgIcon && ctaIconPosition === 'left'" class="lcms-menu__cta-icon lcms-menu__cta-icon--left lcms-menu__cta-svg" v-html="ctaSvgContent" />
          <i v-else-if="ctaIcon && ctaIconPosition === 'left'" :class="ctaIcon" class="lcms-menu__cta-icon lcms-menu__cta-icon--left" />
          {{ ctaText }}
          <span v-if="isCtaSvgIcon && ctaIconPosition === 'right'" class="lcms-menu__cta-icon lcms-menu__cta-icon--right lcms-menu__cta-svg" v-html="ctaSvgContent" />
          <i v-else-if="ctaIcon && ctaIconPosition === 'right'" :class="ctaIcon" class="lcms-menu__cta-icon lcms-menu__cta-icon--right" />
        </a>

        <ul class="lcms-menu__list">
          <li
            v-for="item in items"
            :key="item.id"
            class="lcms-menu__item"
            :class="{ 'lcms-menu__item--has-children': item.children && item.children.length > 0, 'lcms-menu__item--active': isItemActiveDeep(item) }"
          >
            <div v-if="isHamburgerMode && item.children && item.children.length > 0" class="lcms-menu__link-row" @click="toggleSubmenu(item.id)">
              <span class="lcms-menu__link">
                {{ getItemLabel(item) }}
              </span>
              <span class="lcms-menu__chevron" :class="{ 'lcms-menu__chevron--open': openSubmenus[item.id] }">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </span>
            </div>
            <a
              v-else
              :href="getItemUrl(item)"
              class="lcms-menu__link"
              :class="{ 'lcms-menu__link--active': isItemActive(item) }"
              :style="itemsPadding && !isHamburgerMode ? { padding: itemsPadding } : undefined"
              :target="getItemTarget(item)"
              @click="handleLinkClick"
            >
              {{ getItemLabel(item) }}
              <span v-if="!isHamburgerMode && dropdownIndicator !== 'none' && item.children && item.children.length > 0" class="lcms-menu__indicator" :class="`lcms-menu__indicator--${dropdownIndicator}`" aria-hidden="true">
                <svg v-if="dropdownIndicator === 'caret'" viewBox="0 0 10 6" width="10" height="6"><path d="M0 0h10L5 6z" fill="currentColor"/></svg>
                <svg v-else viewBox="0 0 12 12" width="12" height="12" fill="none"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </span>
            </a>

            <!-- Nested menu -->
            <ul
              v-if="item.children && item.children.length > 0"
              ref="submenuRefs"
              class="lcms-menu__submenu"
              :class="{ 'lcms-menu__submenu--open': !isHamburgerMode || openSubmenus[item.id] }"
            >
              <li
                v-if="isHamburgerMode && hasOwnUrl(item)"
                class="lcms-menu__subitem lcms-menu__subitem--all"
              >
                <a
                  :href="getItemUrl(item)"
                  class="lcms-menu__sublink"
                  :class="{ 'lcms-menu__sublink--active': isItemActive(item) }"
                  :target="getItemTarget(item)"
                  @click="handleLinkClick"
                >
                  {{ allInLabel(item) }}
                </a>
              </li>
              <li
                v-for="child in item.children"
                :key="child.id"
                class="lcms-menu__subitem"
                :class="{ 'lcms-menu__subitem--has-children': child.children && child.children.length > 0 }"
              >
                <div
                  v-if="isHamburgerMode && child.children && child.children.length > 0"
                  class="lcms-menu__sublink-row"
                >
                  <a
                    :href="getItemUrl(child)"
                    class="lcms-menu__sublink"
                    :class="{ 'lcms-menu__sublink--active': isItemActive(child) }"
                    :target="getItemTarget(child)"
                    @click="handleLinkClick"
                  >
                    {{ getItemLabel(child) }}
                  </a>
                  <button
                    type="button"
                    class="lcms-menu__subtoggle"
                    :aria-expanded="openSubmenus[child.id] ? 'true' : 'false'"
                    :aria-label="getItemLabel(child)"
                    @click.stop="toggleSubmenu(child.id)"
                  >
                    <span class="lcms-menu__chevron" :class="{ 'lcms-menu__chevron--open': openSubmenus[child.id] }">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </span>
                  </button>
                </div>
                <a
                  v-else
                  :href="getItemUrl(child)"
                  class="lcms-menu__sublink"
                  :class="{ 'lcms-menu__sublink--active': isItemActive(child) }"
                  :target="getItemTarget(child)"
                  @click="handleLinkClick"
                >
                  {{ getItemLabel(child) }}
                </a>
                <ul
                  v-if="child.children && child.children.length > 0"
                  class="lcms-menu__submenu"
                  :class="isHamburgerMode
                    ? ['lcms-menu__submenu--nested', { 'lcms-menu__submenu--open': openSubmenus[child.id] }]
                    : 'lcms-menu__submenu--flyout'"
                >
                  <li
                    v-for="grandchild in child.children"
                    :key="grandchild.id"
                    class="lcms-menu__subitem"
                  >
                    <a
                      :href="getItemUrl(grandchild)"
                      class="lcms-menu__sublink"
                      :class="{ 'lcms-menu__sublink--active': isItemActive(grandchild) }"
                      :target="getItemTarget(grandchild)"
                      @click="handleLinkClick"
                    >
                      {{ getItemLabel(grandchild) }}
                    </a>
                  </li>
                </ul>
              </li>
            </ul>
          </li>
        </ul>

        <!-- Drawer extras (phones): search, currency, language -->
        <div
          v-if="isHamburgerMode && hasDrawerExtras"
          class="lcms-menu__drawer-extras"
        >
          <form
            v-if="drawerSearch"
            class="lcms-menu__drawer-search"
            role="search"
            @submit.prevent="submitDrawerSearch"
          >
            <input
              v-model="drawerQuery"
              type="search"
              :placeholder="drawerSearchPlaceholder"
              :aria-label="drawerSearchPlaceholder"
              enterkeyhint="search"
            >
            <button
              type="submit"
              :aria-label="drawerSearchPlaceholder"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </button>
          </form>
          <div
            v-if="drawerCurrency || drawerLanguage"
            class="lcms-menu__drawer-switchers"
          >
            <LcmsCurrencySwitcher
              v-if="drawerCurrency"
              :data="{ config: { display_mode: 'codes-symbols', layout: 'inline' } }"
              :language="language"
            />
            <LcmsLanguageSwitcher
              v-if="drawerLanguage"
              :data="{ config: { display_mode: 'codes', layout: 'inline' } }"
              :language="language"
            />
          </div>
        </div>

        <!-- CTA Button (right position, default) -->
        <a
          v-if="ctaText && ctaPosition !== 'left'"
          :href="resolvedCtaUrl"
          class="lcms-menu__cta"
          :class="[
            `lcms-menu__cta--${ctaStyle}`,
            `lcms-menu__cta--size-${ctaSize}`,
            { 'lcms-menu__cta--custom': ctaCustomColors }
          ]"
          :style="ctaInlineStyle"
          :target="ctaTargetBlank ? '_blank' : undefined"
          :rel="ctaTargetBlank ? 'noopener noreferrer' : undefined"
          @click="handleLinkClick"
        >
          <span v-if="isCtaSvgIcon && ctaIconPosition === 'left'" class="lcms-menu__cta-icon lcms-menu__cta-icon--left lcms-menu__cta-svg" v-html="ctaSvgContent" />
          <i v-else-if="ctaIcon && ctaIconPosition === 'left'" :class="ctaIcon" class="lcms-menu__cta-icon lcms-menu__cta-icon--left" />
          {{ ctaText }}
          <span v-if="isCtaSvgIcon && ctaIconPosition === 'right'" class="lcms-menu__cta-icon lcms-menu__cta-icon--right lcms-menu__cta-svg" v-html="ctaSvgContent" />
          <i v-else-if="ctaIcon && ctaIconPosition === 'right'" :class="ctaIcon" class="lcms-menu__cta-icon lcms-menu__cta-icon--right" />
        </a>
      </div>

      <!-- Logo (right position) -->
      <a
        v-if="hasLogo && logoPosition === 'right'"
        href="/"
        class="lcms-menu__logo lcms-menu__logo--right"
      >
        <img
          v-if="logoType === 'image'"
          :src="logoOptimized?.src || logoLight || logoDark"
          :srcset="logoOptimized?.srcset || undefined"
          :sizes="logoOptimized?.sizes || undefined"
          :style="{ height: `${logoHeight}px` }"
          alt="Logo"
          decoding="async"
          class="lcms-menu__logo-img"
        >
        <span
          v-else
          class="lcms-menu__logo-text"
          :style="{ fontFamily: logoFontFamily || undefined, fontSize: `${logoFontSize}px`, fontWeight: logoFontWeight, color: logoColor || undefined }"
        >{{ logoText }}</span>
      </a>
    </template>
  </nav>
</template>

<style scoped>
/* ===========================
   Base nav layout
   =========================== */
.lcms-menu {
  display: flex;
  align-items: center;
  width: 100%;
  gap: var(--lcms-menu-items-gap, 12px);
}

.lcms-menu--vertical:not(.lcms-menu--hamburger) {
  flex-direction: column;
  align-items: stretch;
}

.lcms-menu--centered:not(.lcms-menu--hamburger) {
  flex-direction: column;
  align-items: center;
}

/* ===========================
   Layout presets (1-rzędowe układy)
   - logo-left: [LOGO] [lista→prawo] [CTA]
   - logo-right: [CTA] [lista→lewo] [LOGO]
   - logo-center-split: [pół listy→prawo] [LOGO] [pół listy→lewo] [CTA]
   - logo-center-below: kolumna [LOGO] / [lista wycentrowana] / [CTA]
   =========================== */

/* Wspólne: w trybie preset nav jest flex, dzieci pozycjonowane przez order */
.lcms-menu[class*="lcms-menu--preset-"]:not(.lcms-menu--hamburger) {
  display: flex;
  align-items: center;
  gap: var(--lcms-menu-items-gap, 12px);
  width: 100%;
}

.lcms-menu[class*="lcms-menu--preset-"] .lcms-menu__preset-logo {
  flex-shrink: 0;
}

.lcms-menu[class*="lcms-menu--preset-"] .lcms-menu__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  gap: var(--lcms-menu-items-gap, 12px);
  flex-wrap: wrap;
  flex: 1;
}

/* logo-left: logo lewo, menu wyrównane do prawej, CTA na końcu */
.lcms-menu--preset-logo-left .lcms-menu__preset-logo { order: 0; }
.lcms-menu--preset-logo-left .lcms-menu__list--primary {
  order: 1;
  justify-content: flex-end;
}
.lcms-menu--preset-logo-left .lcms-menu__preset-cta { order: 2; margin-left: 0; }

/* logo-right: lustrzane odbicie */
.lcms-menu--preset-logo-right .lcms-menu__preset-cta { order: 0; margin-left: 0; margin-right: 0; }
.lcms-menu--preset-logo-right .lcms-menu__list--primary {
  order: 1;
  justify-content: flex-start;
}
.lcms-menu--preset-logo-right .lcms-menu__preset-logo { order: 2; }

/* logo-center-split: lista podzielona na pół, logo w środku */
.lcms-menu--preset-logo-center-split .lcms-menu__list--primary {
  order: 0;
  justify-content: flex-end;
  flex: 1;
}
.lcms-menu--preset-logo-center-split .lcms-menu__preset-logo {
  order: 1;
  flex: 0 0 auto;
}
.lcms-menu--preset-logo-center-split .lcms-menu__list--secondary {
  order: 2;
  justify-content: flex-start;
  flex: 1;
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  gap: var(--lcms-menu-items-gap, 12px);
  flex-wrap: wrap;
}
.lcms-menu--preset-logo-center-split .lcms-menu__preset-cta { order: 3; margin-left: 0; }

/* logo-center-aside: menu po lewej, logo strict-środek, CTA prawo. Grid 1fr auto 1fr
   gwarantuje że logo jest w geometrycznym środku niezależnie od długości listy/CTA. */
.lcms-menu--preset-logo-center-aside {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
}
.lcms-menu--preset-logo-center-aside .lcms-menu__list--primary {
  grid-column: 1;
  justify-content: flex-start;
}
.lcms-menu--preset-logo-center-aside .lcms-menu__preset-logo {
  grid-column: 2;
  justify-self: center;
}
.lcms-menu--preset-logo-center-aside .lcms-menu__preset-cta {
  grid-column: 3;
  justify-self: end;
  margin-left: 0;
}

/* logo-center-below: kolumna — logo nad menu */
.lcms-menu--preset-logo-center-below {
  flex-direction: column;
  align-items: center;
}
.lcms-menu--preset-logo-center-below .lcms-menu__preset-logo { order: 0; }
.lcms-menu--preset-logo-center-below .lcms-menu__list--primary {
  order: 1;
  justify-content: center;
  flex: 0 0 auto;
}
.lcms-menu--preset-logo-center-below .lcms-menu__preset-cta { order: 2; margin-left: 0; }

/* ===========================
   Logo
   =========================== */
.lcms-menu__logo {
  display: flex;
  align-items: center;
  text-decoration: none;
  flex-shrink: 0;
}

.lcms-menu__logo-img {
  display: block;
  width: auto;
  object-fit: contain;
}

.lcms-menu__logo-text {
  display: block;
  white-space: nowrap;
  line-height: 1.2;
  text-decoration: none;
}

/* ===========================
   Item divider + submenu indicator
   =========================== */
.lcms-menu--dividers .lcms-menu__list > .lcms-menu__item {
  position: relative;
}

.lcms-menu--dividers .lcms-menu__list > .lcms-menu__item:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 50%;
  right: calc(var(--lcms-menu-items-gap, 12px) / -2);
  /* --lcms-menu-divider-width/-height: overridable from custom CSS */
  width: var(--lcms-menu-divider-width, 1px);
  height: var(--lcms-menu-divider-height, 1em);
  transform: translate(50%, -50%);
  background-color: var(--lcms-menu-divider-color, var(--lcms-menu-link-color, currentColor));
  pointer-events: none;
}

.lcms-menu__indicator {
  display: inline-flex;
  align-items: center;
  margin-left: 6px;
  line-height: 0;
  transition: transform 0.2s ease;
}

.lcms-menu__item--has-children:hover > .lcms-menu__link > .lcms-menu__indicator--chevron {
  transform: rotate(180deg);
}

/* ===========================
   CTA icon
   =========================== */
.lcms-menu__cta-icon--left {
  margin-right: 6px;
}

.lcms-menu__cta-icon--right {
  margin-left: 6px;
}

.lcms-menu__cta-svg {
  display: inline-flex;
  align-items: center;
}

.lcms-menu__cta-svg :deep(svg) {
  width: 1em;
  height: 1em;
  fill: currentColor;
}

/* CTA sizes */
.lcms-menu__cta--size-sm {
  padding: 4px 12px;
  font-size: 0.85em;
}

.lcms-menu__cta--size-lg {
  padding: 12px 28px;
  font-size: 1.1em;
}

/* ===========================
   Hamburger button — right-aligned, link color
   =========================== */
.lcms-menu__hamburger {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 5px;
  width: 44px;
  height: 44px;
  padding: 8px;
  background: none;
  border: none;
  cursor: pointer;
  margin-left: auto;
  color: var(--lcms-menu-link-color, inherit);
  -webkit-tap-highlight-color: transparent;
}

.lcms-menu__hamburger-bar {
  display: block;
  width: 22px;
  height: 2px;
  background-color: currentColor;
  border-radius: 1px;
  transition: transform 0.3s ease, opacity 0.3s ease;
}

/* ===========================
   Backdrop overlay
   =========================== */
.lcms-menu__backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 9998;
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(2px);
}

.lcms-backdrop-enter-active,
.lcms-backdrop-leave-active {
  transition: opacity 0.3s ease;
}

.lcms-backdrop-enter-from,
.lcms-backdrop-leave-to {
  opacity: 0;
}

/* ===========================
   Full-screen drawer panel
   =========================== */
.lcms-menu--hamburger .lcms-menu__panel {
  position: fixed;
  top: 0;
  right: 0;
  width: min(380px, 85vw);
  height: 100vh;
  height: 100dvh;
  background: var(--lcms-color-white, #fff);
  z-index: 9999;
  transform: translateX(100%);
  transition: transform 0.35s cubic-bezier(0.32, 0.72, 0, 1), box-shadow 0.35s ease;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding: 0;
  box-sizing: border-box;
  /* Shadow only when open — a closed drawer sits just off-screen at right:0,
     so a permanent shadow bleeds ~30px into the viewport and washes out
     borders of content near the right edge on every mobile page. */
  box-shadow: none;
  display: flex;
  flex-direction: column;
}

.lcms-menu--hamburger .lcms-menu__panel--open {
  transform: translateX(0);
  box-shadow: -8px 0 30px rgba(0, 0, 0, 0.12);
}

/* Drawer header */
.lcms-menu__drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 20px 24px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  flex-shrink: 0;
  box-sizing: border-box;
}

.lcms-menu__drawer-logo {
  text-decoration: none;
  color: var(--lcms-color-dark, #333);
}

.lcms-menu__drawer-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--lcms-color-text-muted, #999);
  padding: 0;
  line-height: 1;
  margin-left: auto;
  border-radius: 50%;
  transition: background-color 0.2s ease, color 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}

.lcms-menu__drawer-close:hover {
  background-color: rgba(0, 0, 0, 0.05);
  color: var(--lcms-color-dark, #333);
}

/* Drawer list — flush top, scrollable area */
.lcms-menu--hamburger .lcms-menu__list {
  flex: none;
  width: 100%;
  padding: 8px 0;
  margin: 0;
  gap: 0;
}

.lcms-menu--hamburger .lcms-menu__item {
  width: 100%;
  opacity: 0;
  transform: translateX(20px);
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__item {
  opacity: 1;
  transform: translateX(0);
}

.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__item:nth-child(1) { transition-delay: 0.08s; }
.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__item:nth-child(2) { transition-delay: 0.12s; }
.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__item:nth-child(3) { transition-delay: 0.16s; }
.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__item:nth-child(4) { transition-delay: 0.20s; }
.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__item:nth-child(5) { transition-delay: 0.24s; }
.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__item:nth-child(6) { transition-delay: 0.28s; }
.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__item:nth-child(7) { transition-delay: 0.32s; }
.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__item:nth-child(8) { transition-delay: 0.36s; }
.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__item:nth-child(9) { transition-delay: 0.40s; }
.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__item:nth-child(n+10) { transition-delay: 0.44s; }

/* Link row with chevron */
.lcms-menu__link-row {
  display: flex;
  align-items: center;
  width: 100%;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.lcms-menu__link-row .lcms-menu__link {
  flex: 1;
  border-bottom: none;
}

.lcms-menu__chevron {
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  cursor: pointer;
  padding: 18px 24px 18px 12px;
  color: var(--lcms-color-text-muted, #999);
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), color 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}

.lcms-menu__chevron--open {
  transform: rotate(180deg);
  color: var(--lcms-menu-link-color, var(--lcms-color-dark, #333));
}

/* Non-hamburger panel */
.lcms-menu__panel {
  /* Base: hidden for hamburger, overridden below for non-hamburger */
}

/* When NOT in hamburger mode, panel is always visible without transition */
.lcms-menu:not(.lcms-menu--hamburger) .lcms-menu__panel {
  max-height: none;
  opacity: 1;
  overflow: visible;
  transition: none;
  display: flex;
  align-items: center;
  gap: var(--lcms-menu-items-gap, 12px);
  flex: 1;
  min-width: 0;
}

/* Menu list */
.lcms-menu__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  gap: var(--lcms-menu-items-gap, 12px);
  flex: 1;
  flex-wrap: wrap;
}

/* Items alignment — higher specificity to override layout defaults */
.lcms-menu.lcms-menu--align-left .lcms-menu__list {
  justify-content: flex-start;
}

/* Base link styling — picks up project `link.color`, `link.color:hover`,
 * `link.background`, `link.background:hover` through --lcms-menu-link-* vars
 * set on the root. Without these rules, user-configured hover color + bg are
 * silently ignored (the only hover styles living elsewhere are animation
 * modifiers like `--anim-highlight` which fire only when an animation is picked). */
.lcms-menu__link {
  color: var(--lcms-menu-link-color, inherit);
  background-color: var(--lcms-menu-link-bg, transparent);
  font-size: var(--lcms-menu-link-font-size, inherit);
  transition: color 0.15s ease, background-color 0.15s ease;
}

.lcms-menu__link:hover {
  color: var(--lcms-menu-link-hover-color, var(--lcms-menu-link-color, inherit));
  background-color: var(--lcms-menu-link-hover-bg, var(--lcms-menu-link-bg, transparent));
}

/* Active (current page) item — `link.color:active` / `link.background:active`,
 * falling back to the hover colors so the current page is highlighted even
 * without explicit configuration. */
.lcms-menu__link--active,
.lcms-menu__link--active:hover {
  color: var(--lcms-menu-link-active-color, var(--lcms-menu-link-hover-color, var(--lcms-menu-link-color, inherit)));
  background-color: var(--lcms-menu-link-active-bg, var(--lcms-menu-link-hover-bg, var(--lcms-menu-link-bg, transparent)));
}

.lcms-menu.lcms-menu--align-center .lcms-menu__list {
  justify-content: center;
}

.lcms-menu.lcms-menu--align-right .lcms-menu__list {
  justify-content: flex-end;
}

/* Vertical layout */
.lcms-menu--vertical .lcms-menu__list {
  flex-direction: column;
  flex-wrap: nowrap;
}

.lcms-menu--vertical:not(.lcms-menu--hamburger) .lcms-menu__panel {
  flex-direction: column;
  align-items: flex-start;
}

/* In hamburger mode, force vertical layout for the list */
.lcms-menu--hamburger .lcms-menu__list {
  flex-direction: column;
  gap: 0;
}

/* Drawer link styling */
.lcms-menu--hamburger .lcms-menu__panel .lcms-menu__link {
  color: var(--lcms-color-dark, #333);
  padding: 16px 24px;
  font-size: 1.05rem;
  font-weight: 400;
  letter-spacing: -0.01em;
  display: block;
  width: 100%;
  text-decoration: none;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  box-sizing: border-box;
  transition: background-color 0.15s ease, color 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}

.lcms-menu--hamburger .lcms-menu__panel .lcms-menu__link:active {
  background: rgba(0, 0, 0, 0.04);
}

/* Submenu: hidden by default, smooth accordion expand */
.lcms-menu--hamburger .lcms-menu__submenu {
  display: block;   /* the base dropdown rule hides it until :hover — useless in the touch drawer */
  position: static;
  box-shadow: none;
  background: rgba(0, 0, 0, 0.02);
  border: none;
  border-radius: 0;
  padding: 0;
  margin: 0;
  list-style: none;
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  width: 100%;
}

.lcms-menu--hamburger .lcms-menu__submenu--open {
  /* Big enough for long category lists (500px cut off shops with 10+ categories) */
  max-height: 4000px;
}

/* 3rd level in the drawer: link + its own toggle, indented accordion */
.lcms-menu__sublink-row {
  display: flex;
  align-items: stretch;
}

.lcms-menu__sublink-row .lcms-menu__sublink {
  flex: 1;
  min-width: 0;
}

.lcms-menu__subtoggle {
  display: flex;
  align-items: center;
  background: none;
  border: none;
  border-bottom: 1px solid rgba(0, 0, 0, 0.04);
  padding: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.lcms-menu__subtoggle .lcms-menu__chevron {
  padding: 14px 24px 14px 16px;
}

.lcms-menu--hamburger .lcms-menu__submenu--nested {
  background: rgba(0, 0, 0, 0.025);
}

.lcms-menu--hamburger .lcms-menu__submenu--nested .lcms-menu__sublink {
  padding-left: 60px;
  font-size: 0.9rem;
}

.lcms-menu--hamburger .lcms-menu__submenu--nested .lcms-menu__sublink::before {
  left: 44px;
}

.lcms-menu--hamburger .lcms-menu__subitem--all .lcms-menu__sublink {
  font-weight: 600;
  color: var(--lcms-menu-link-color, var(--lcms-color-dark, #333));
}

/* Drawer extras: search + currency / language */
.lcms-menu__drawer-extras {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  padding: 16px 24px 24px;
  box-sizing: border-box;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
}

.lcms-menu__drawer-search {
  display: flex;
  align-items: center;
  border: 1px solid var(--lcms-color-border, #e5e7eb);
  border-radius: 999px;
  overflow: hidden;
  background: var(--lcms-color-white, #fff);
}

.lcms-menu__drawer-search input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  padding: 11px 16px;
  font: inherit;
  font-size: 16px; /* ≥16px: iOS does not zoom the page on focus */
  color: var(--lcms-color-text, #333);
}

.lcms-menu__drawer-search button {
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: var(--lcms-color-primary, #333);
  color: var(--lcms-color-white, #fff);
  width: 46px;
  align-self: stretch;
  cursor: pointer;
}

.lcms-menu__drawer-switchers {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.lcms-menu--hamburger .lcms-menu__subitem {
  opacity: 0;
  transform: translateY(-8px);
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.lcms-menu--hamburger .lcms-menu__submenu--open .lcms-menu__subitem {
  opacity: 1;
  transform: translateY(0);
}

.lcms-menu--hamburger .lcms-menu__submenu--open .lcms-menu__subitem:nth-child(1) { transition-delay: 0.05s; }
.lcms-menu--hamburger .lcms-menu__submenu--open .lcms-menu__subitem:nth-child(2) { transition-delay: 0.1s; }
.lcms-menu--hamburger .lcms-menu__submenu--open .lcms-menu__subitem:nth-child(3) { transition-delay: 0.1s; }
.lcms-menu--hamburger .lcms-menu__submenu--open .lcms-menu__subitem:nth-child(4) { transition-delay: 0.15s; }
.lcms-menu--hamburger .lcms-menu__submenu--open .lcms-menu__subitem:nth-child(5) { transition-delay: 0.15s; }
.lcms-menu--hamburger .lcms-menu__submenu--open .lcms-menu__subitem:nth-child(n+6) { transition-delay: 0.2s; }

.lcms-menu--hamburger .lcms-menu__submenu .lcms-menu__sublink {
  display: block;
  padding: 14px 24px 14px 44px;
  font-size: 0.95rem;
  color: var(--lcms-color-text-muted, #666);
  text-decoration: none;
  border-bottom: 1px solid rgba(0, 0, 0, 0.04);
  transition: background-color 0.15s ease, color 0.15s ease;
  position: relative;
  -webkit-tap-highlight-color: transparent;
}

.lcms-menu--hamburger .lcms-menu__submenu .lcms-menu__sublink::before {
  content: '';
  position: absolute;
  left: 28px;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background-color: currentColor;
  opacity: 0.35;
}

.lcms-menu--hamburger .lcms-menu__submenu .lcms-menu__sublink:active {
  background: rgba(0, 0, 0, 0.04);
}

/* ===========================
   CTA Button
   =========================== */
.lcms-menu__cta {
  display: inline-flex;
  align-items: center;
  padding: 8px 20px;
  font-size: inherit;
  font-weight: 500;
  text-decoration: none;
  border-radius: 4px;
  transition: opacity 0.15s;
  white-space: nowrap;
  margin-left: 8px;
}

.lcms-menu__cta--left {
  margin-left: 0;
  margin-right: 8px;
}

.lcms-menu__cta:hover {
  filter: brightness(0.9);
}

/* Custom colors — declared after the presets so they win at equal specificity */
.lcms-menu__cta.lcms-menu__cta--custom {
  background-color: var(--lcms-menu-cta-bg, transparent);
  color: var(--lcms-menu-cta-color, inherit);
  border: 1px solid var(--lcms-menu-cta-border, transparent);
}

.lcms-menu__cta.lcms-menu__cta--custom:hover {
  filter: none;
  background-color: var(--lcms-menu-cta-hover-bg, var(--lcms-menu-cta-bg, transparent));
  color: var(--lcms-menu-cta-hover-color, var(--lcms-menu-cta-color, inherit));
}

.lcms-menu__cta--primary {
  background-color: var(--lcms-color-primary, #3B82F6);
  color: #fff;
  border: 1px solid var(--lcms-color-primary, #3B82F6);
}

.lcms-menu__cta--secondary {
  background-color: var(--lcms-color-secondary, #64748B);
  color: #fff;
  border: 1px solid var(--lcms-color-secondary, #64748B);
}

.lcms-menu__cta--success {
  background-color: var(--lcms-color-success, #28a745);
  color: #fff;
  border: 1px solid var(--lcms-color-success, #28a745);
}

.lcms-menu__cta--danger {
  background-color: var(--lcms-color-danger, #dc3545);
  color: #fff;
  border: 1px solid var(--lcms-color-danger, #dc3545);
}

.lcms-menu__cta--warning {
  background-color: var(--lcms-color-warning, #ffc107);
  color: var(--lcms-color-text, #212529);
  border: 1px solid var(--lcms-color-warning, #ffc107);
}

.lcms-menu__cta--info {
  background-color: var(--lcms-color-info, #17a2b8);
  color: #fff;
  border: 1px solid var(--lcms-color-info, #17a2b8);
}

.lcms-menu__cta--light {
  background-color: var(--lcms-color-light, #f8f9fa);
  color: var(--lcms-color-text, #212529);
  border: 1px solid var(--lcms-color-light, #f8f9fa);
}

.lcms-menu__cta--dark {
  background-color: var(--lcms-color-dark, #343a40);
  color: #fff;
  border: 1px solid var(--lcms-color-dark, #343a40);
}

.lcms-menu__cta--outline,
.lcms-menu__cta--outline-primary {
  background-color: transparent;
  color: var(--lcms-color-primary, #3B82F6);
  border: 1px solid var(--lcms-color-primary, #3B82F6);
}

.lcms-menu__cta--outline-secondary {
  background-color: transparent;
  color: var(--lcms-color-secondary, #64748B);
  border: 1px solid var(--lcms-color-secondary, #64748B);
}

.lcms-menu__cta--outline-success {
  background-color: transparent;
  color: var(--lcms-color-success, #28a745);
  border: 1px solid var(--lcms-color-success, #28a745);
}

.lcms-menu__cta--outline-danger {
  background-color: transparent;
  color: var(--lcms-color-danger, #dc3545);
  border: 1px solid var(--lcms-color-danger, #dc3545);
}

.lcms-menu__cta--outline-warning {
  background-color: transparent;
  color: var(--lcms-color-warning, #ffc107);
  border: 1px solid var(--lcms-color-warning, #ffc107);
}

.lcms-menu__cta--outline-info {
  background-color: transparent;
  color: var(--lcms-color-info, #17a2b8);
  border: 1px solid var(--lcms-color-info, #17a2b8);
}

.lcms-menu__cta--outline-light {
  background-color: transparent;
  color: var(--lcms-color-light, #f8f9fa);
  border: 1px solid var(--lcms-color-light, #f8f9fa);
}

.lcms-menu__cta--outline-dark {
  background-color: transparent;
  color: var(--lcms-color-dark, #343a40);
  border: 1px solid var(--lcms-color-dark, #343a40);
}

.lcms-menu__cta--accent {
  background-color: var(--lcms-color-accent, #FF6B35);
  color: #fff;
  border: 1px solid var(--lcms-color-accent, #FF6B35);
}

.lcms-menu__cta--outline-accent {
  background-color: transparent;
  color: var(--lcms-color-accent, #FF6B35);
  border: 1px solid var(--lcms-color-accent, #FF6B35);
}

/* Link-style CTA — transparent, underlined, dziedziczy kolor linków menu */
.lcms-menu__cta--link {
  background-color: transparent;
  border: none;
  border-radius: 0;
  padding: 0;
  color: var(--lcms-menu-link-color, inherit);
  text-decoration: underline;
  text-underline-offset: 4px;
  font-weight: inherit;
}

.lcms-menu__cta--link:hover {
  filter: none;
  color: var(--lcms-menu-link-hover-color, var(--lcms-menu-link-color, inherit));
  text-decoration: underline;
}

.lcms-menu--vertical .lcms-menu__cta {
  margin-left: 0;
  margin-top: 8px;
  align-self: flex-start;
}

.lcms-menu--hamburger .lcms-menu__cta {
  margin: 16px 24px 24px;
  width: calc(100% - 48px);
  justify-content: center;
  flex-shrink: 0;
  opacity: 0;
  transform: translateY(10px);
  transition: opacity 0.3s ease 0.3s, transform 0.3s ease 0.3s, filter 0.15s;
}

.lcms-menu--hamburger .lcms-menu__panel--open .lcms-menu__cta {
  opacity: 1;
  transform: translateY(0);
}

/* ===========================
   Hover animations
   =========================== */

/* Shared: links need position relative for pseudo-elements */
.lcms-menu--anim-underline .lcms-menu__link,
.lcms-menu--anim-overline .lcms-menu__link,
.lcms-menu--anim-bracket .lcms-menu__link {
  position: relative;
}

/* --- Underline animation --- */
.lcms-menu--anim-underline .lcms-menu__link::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: -4px;
  width: 0;
  height: 2px;
  background-color: var(--lcms-menu-link-hover-anim-color, var(--lcms-color-primary, currentColor));
  transition: width 0.3s ease;
}

.lcms-menu--anim-underline .lcms-menu__link:hover::after,
.lcms-menu--anim-underline .lcms-menu__link--active::after {
  width: 100%;
}

/* --- Overline animation --- */
.lcms-menu--anim-overline .lcms-menu__link::after {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 2px;
  background-color: var(--lcms-menu-link-hover-anim-color, var(--lcms-color-primary, currentColor));
  transition: width 0.3s ease;
}

.lcms-menu--anim-overline .lcms-menu__link:hover::after,
.lcms-menu--anim-overline .lcms-menu__link--active::after {
  width: 100%;
}

/* --- Highlight animation --- */
.lcms-menu--anim-highlight .lcms-menu__link {
  transition: background-color 0.3s ease;
}

.lcms-menu--anim-highlight .lcms-menu__link:hover {
  /* User-configured `link.background:hover` wins over the animation's
   * default anim-color. Without this the highlight animation always
   * painted its own default primary/muted bg regardless of what user
   * set in Kolor tła linku po najechaniu. */
  background-color: var(
    --lcms-menu-link-hover-bg,
    var(--lcms-menu-link-hover-anim-color, var(--lcms-color-primary, rgba(0, 0, 0, 0.05)))
  );
  opacity: 0.85;
}

/* --- Scale animation --- */
.lcms-menu--anim-scale .lcms-menu__link {
  transition: transform 0.2s ease;
}

.lcms-menu--anim-scale .lcms-menu__link:hover {
  transform: scale(1.05);
}

/* --- Bracket animation --- */
.lcms-menu--anim-bracket .lcms-menu__link::before,
.lcms-menu--anim-bracket .lcms-menu__link::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 0;
  border-color: var(--lcms-menu-link-hover-anim-color, var(--lcms-color-primary, currentColor));
  border-style: solid;
  transition: width 0.3s ease, border-width 0.3s ease;
  border-width: 0;
}

.lcms-menu--anim-bracket .lcms-menu__link::before {
  left: 0;
  border-left-width: 0;
  border-top-width: 0;
  border-bottom-width: 0;
}

.lcms-menu--anim-bracket .lcms-menu__link::after {
  right: 0;
  border-right-width: 0;
  border-top-width: 0;
  border-bottom-width: 0;
}

.lcms-menu--anim-bracket .lcms-menu__link:hover::before {
  width: 6px;
  border-left-width: 2px;
  border-top-width: 2px;
  border-bottom-width: 2px;
}

.lcms-menu--anim-bracket .lcms-menu__link:hover::after {
  width: 6px;
  border-right-width: 2px;
  border-top-width: 2px;
  border-bottom-width: 2px;
}

/* ===========================
   Submenu / Dropdown
   =========================== */
.lcms-menu__submenu {
  list-style: none;
  margin: 0;
  padding: 4px;
  position: absolute;
  top: 100%;
  left: 0;
  background: var(--lcms-menu-dropdown-bg, #fff);
  border-radius: var(--lcms-menu-dropdown-radius, 8px);
  box-shadow: var(--lcms-menu-dropdown-shadow, 0 10px 25px rgba(0,0,0,0.15));
  min-width: 180px;
  display: none;
  z-index: 10;
}

.lcms-menu__item:hover > .lcms-menu__submenu {
  display: block;
}

.lcms-menu__sublink {
  display: block;
  padding: 8px 14px;
  color: var(--lcms-menu-dropdown-link-color, var(--lcms-color-text, #495057)) !important;
  text-decoration: none;
  font-size: var(--lcms-menu-dropdown-font-size, 0.9em);
  border-radius: 4px;
  transition: background-color 0.15s, color 0.15s;
  white-space: nowrap;
}

.lcms-menu__sublink:hover,
.lcms-menu__sublink--active {
  color: var(--lcms-menu-dropdown-link-hover-color, var(--lcms-menu-link-hover-color, var(--lcms-color-primary, #50a5f1))) !important;
  background-color: rgba(0, 0, 0, 0.04);
}

/* 3rd level on desktop: flyout to the right of the hovered row */
.lcms-menu:not(.lcms-menu--hamburger) .lcms-menu__subitem {
  position: relative;
}

.lcms-menu:not(.lcms-menu--hamburger) .lcms-menu__submenu--flyout {
  top: -4px;
  left: 100%;
  margin-left: 2px;
}

.lcms-menu:not(.lcms-menu--hamburger) .lcms-menu__subitem:hover > .lcms-menu__submenu--flyout,
.lcms-menu:not(.lcms-menu--hamburger) .lcms-menu__subitem:focus-within > .lcms-menu__submenu--flyout {
  display: block;
}

.lcms-menu:not(.lcms-menu--hamburger) .lcms-menu__subitem--has-children > .lcms-menu__sublink {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.lcms-menu:not(.lcms-menu--hamburger) .lcms-menu__subitem--has-children > .lcms-menu__sublink::after {
  content: '';
  width: 6px;
  height: 6px;
  border-right: 1.5px solid currentColor;
  border-top: 1.5px solid currentColor;
  transform: rotate(45deg);
  opacity: 0.6;
  flex-shrink: 0;
}

/* Scrolled state should NOT affect dropdown links — dropdown has its own colors */
.lcms-menu.is-scrolled .lcms-menu__sublink {
  color: var(--lcms-menu-dropdown-link-color, var(--lcms-color-text, #495057)) !important;
}

.lcms-menu.is-scrolled .lcms-menu__sublink:hover {
  color: var(--lcms-menu-dropdown-link-hover-color, var(--lcms-menu-link-hover-color, var(--lcms-color-primary, #50a5f1))) !important;
}

/* ===========================
   Scrolled state (from sticky section)
   =========================== */
.lcms-menu.is-scrolled {
  transition: color 0.3s ease;
}

.lcms-menu.is-scrolled .lcms-menu__link {
  color: var(--lcms-menu-scrolled-link-color, var(--lcms-menu-link-color, inherit));
}

.lcms-menu.is-scrolled .lcms-menu__logo-text {
  color: var(--lcms-menu-scrolled-logo-color, inherit) !important;
}

.lcms-menu.is-scrolled .lcms-menu__hamburger-bar {
  background-color: var(--lcms-menu-scrolled-link-color, currentColor);
}

.lcms-menu.is-scrolled .lcms-menu__cta {
  color: var(--lcms-menu-scrolled-cta-color, inherit) !important;
  background-color: var(--lcms-menu-scrolled-cta-bg, inherit) !important;
  border-color: var(--lcms-menu-scrolled-cta-bg, inherit) !important;
}
</style>
