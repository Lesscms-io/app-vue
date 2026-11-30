/**
 * Widget Registry
 *
 * Maps widget type strings to their Vue components.
 */

import type { Component } from 'vue'

// Basic widgets
import LcmsButton from './basic/LcmsButton.vue'
import LcmsDivider from './basic/LcmsDivider.vue'
import LcmsSpacer from './basic/LcmsSpacer.vue'
import LcmsIconBox from './content/LcmsIconBox.vue'
import LcmsNumberedBox from './basic/LcmsNumberedBox.vue'
import LcmsServiceCard from './basic/LcmsServiceCard.vue'
import LcmsCredits from './basic/LcmsCredits.vue'
import LcmsLink from './basic/LcmsLink.vue'
import LcmsPill from './basic/LcmsPill.vue'
import LcmsTeamMember from './basic/LcmsTeamMember.vue'
import LcmsPricingTable from './basic/LcmsPricingTable.vue'
import LcmsCtaBox from './basic/LcmsCtaBox.vue'
import LcmsFeatureList from './basic/LcmsFeatureList.vue'
import LcmsIconList from './basic/LcmsIconList.vue'

// Text widgets
import LcmsText from './text/LcmsText.vue'
import LcmsHeading from './text/LcmsHeading.vue'
import LcmsBlockquote from './text/LcmsBlockquote.vue'
import LcmsTable from './text/LcmsTable.vue'

// Media widgets
import LcmsImage from './media/LcmsImage.vue'
import LcmsIcon from './media/LcmsIcon.vue'
import LcmsGallery from './media/LcmsGallery.vue'
import LcmsVideo from './media/LcmsVideo.vue'
import LcmsAudio from './media/LcmsAudio.vue'
import LcmsPdfViewer from './media/LcmsPdfViewer.vue'
import LcmsGoogleMaps from './media/LcmsGoogleMaps.vue'
import LcmsOpenStreetMap from './media/LcmsOpenStreetMap.vue'
import LcmsStoreLocator from './media/LcmsStoreLocator.vue'

// Layout widgets
import LcmsHero from './layout/LcmsHero.vue'
import LcmsHeroSlider from './layout/LcmsHeroSlider.vue'
import LcmsSplitPanels from './layout/LcmsSplitPanels.vue'
import LcmsGrid from './layout/LcmsGrid.vue'

// Interactive widgets
import LcmsCountdown from './interactive/LcmsCountdown.vue'
import LcmsCounter from './interactive/LcmsCounter.vue'
import LcmsProgressBar from './interactive/LcmsProgressBar.vue'
import LcmsTestimonial from './interactive/LcmsTestimonial.vue'
import LcmsAlert from './interactive/LcmsAlert.vue'
import LcmsAccordion from './interactive/LcmsAccordion.vue'
import LcmsTabs from './interactive/LcmsTabs.vue'
import LcmsEmbed from './interactive/LcmsEmbed.vue'
import LcmsTimeline from './interactive/LcmsTimeline.vue'
import LcmsFamilyTree from './interactive/LcmsFamilyTree.vue'
import LcmsCookieConsent from './interactive/LcmsCookieConsent.vue'
import LcmsGoogleReviews from './interactive/LcmsGoogleReviews.vue'

// Navigation widgets
import LcmsMenu from './navigation/LcmsMenu.vue'
import LcmsMegaMenu from './navigation/LcmsMegaMenu.vue'
import LcmsOffCanvas from './navigation/LcmsOffCanvas.vue'
import LcmsLottie from './media/LcmsLottie.vue'
import LcmsVideoLightbox from './media/LcmsVideoLightbox.vue'
import LcmsHotspots from './media/LcmsHotspots.vue'
import LcmsBeforeAfter from './media/LcmsBeforeAfter.vue'
import LcmsFlipBox from './content/LcmsFlipBox.vue'
import LcmsAnimatedHeadline from './text/LcmsAnimatedHeadline.vue'
import LcmsNavBar from './navigation/LcmsNavBar.vue'
import LcmsSocialIcons from './navigation/LcmsSocialIcons.vue'
import LcmsBreadcrumbs from './navigation/LcmsBreadcrumbs.vue'
import LcmsToc from './navigation/LcmsToc.vue'
import LcmsLanguageSwitcher from './navigation/LcmsLanguageSwitcher.vue'
import LcmsCurrencySwitcher from './ecommerce/LcmsCurrencySwitcher.vue'

// Interactive widgets (forms)
import LcmsForm from './interactive/LcmsForm.vue'

// Content widgets
import LcmsBlockContent from './content/LcmsBlockContent.vue'
import LcmsBusinessInfo from './content/LcmsBusinessInfo.vue'

// Collection widgets
import LcmsCollectionGrid from './collections/LcmsCollectionGrid.vue'
import LcmsCollectionCarousel from './collections/LcmsCollectionCarousel.vue'
import LcmsCollectionSingle from './collections/LcmsCollectionSingle.vue'
import LcmsCollectionField from './collections/LcmsCollectionField.vue'
import LcmsValueList from './collections/LcmsValueList.vue'
import LcmsMarquee from './media/LcmsMarquee.vue'
import LcmsServiceMap from './content/LcmsServiceMap.vue'
import LcmsCollectionGrouped from './collections/LcmsCollectionGrouped.vue'

// E-commerce widgets
import LcmsMiniCart from './ecommerce/LcmsMiniCart.vue'
import LcmsAccountIcon from './ecommerce/LcmsAccountIcon.vue'
import LcmsProductGrid from './ecommerce/LcmsProductGrid.vue'
import LcmsCategoryGrid from './ecommerce/LcmsCategoryGrid.vue'
import LcmsCategoryTree from './ecommerce/LcmsCategoryTree.vue'
import LcmsRelatedProducts from './ecommerce/LcmsRelatedProducts.vue'
import LcmsSearchBar from './ecommerce/LcmsSearchBar.vue'
import LcmsShopFilters from './ecommerce/LcmsShopFilters.vue'
import LcmsSearchIcon from './ecommerce/LcmsSearchIcon.vue'
import LcmsEcommerceIcons from './ecommerce/LcmsEcommerceIcons.vue'
import LcmsProductCarousel from './ecommerce/LcmsProductCarousel.vue'
import LcmsLoginForm from './ecommerce/LcmsLoginForm.vue'
import LcmsRegisterForm from './ecommerce/LcmsRegisterForm.vue'
import LcmsGroupApplication from './ecommerce/LcmsGroupApplication.vue'
import LcmsCart from './ecommerce/LcmsCart.vue'
import LcmsCheckout from './ecommerce/LcmsCheckout.vue'
import LcmsCustomerAccount from './ecommerce/LcmsCustomerAccount.vue'
import LcmsProductDetail from './ecommerce/LcmsProductDetail.vue'
import LcmsProductConfigurator from './ecommerce/LcmsProductConfigurator.vue'
import LcmsProductVariants from './ecommerce/LcmsProductVariants.vue'
import LcmsCategoryHeader from './ecommerce/LcmsCategoryHeader.vue'
import LcmsProductField from './ecommerce/LcmsProductField.vue'
import LcmsProductGallery from './ecommerce/LcmsProductGallery.vue'
import LcmsProductPrice from './ecommerce/LcmsProductPrice.vue'
import LcmsProductCart from './ecommerce/LcmsProductCart.vue'
import LcmsOrderSuccess from './ecommerce/LcmsOrderSuccess.vue'
import LcmsOrderFailure from './ecommerce/LcmsOrderFailure.vue'
import LcmsMarketingTopBar from './ecommerce/LcmsMarketingTopBar.vue'
import LcmsCampaignBanner from './ecommerce/LcmsCampaignBanner.vue'

/**
 * Widget type to component mapping
 */
export const widgetComponents: Record<string, Component> = {
  // Basic
  button: LcmsButton,
  divider: LcmsDivider,
  spacer: LcmsSpacer,
  'icon-box': LcmsIconBox,
  'numbered-box': LcmsNumberedBox,
  'service-card': LcmsServiceCard,
  credits: LcmsCredits,
  link: LcmsLink,
  pill: LcmsPill,
  'team-member': LcmsTeamMember,
  'pricing-table': LcmsPricingTable,
  'cta-box': LcmsCtaBox,
  'feature-list': LcmsFeatureList,
  'icon-list': LcmsIconList,

  // Text
  text: LcmsText,
  heading: LcmsHeading,
  blockquote: LcmsBlockquote,
  table: LcmsTable,

  // Media
  image: LcmsImage,
  icon: LcmsIcon,
  gallery: LcmsGallery,
  video: LcmsVideo,
  audio: LcmsAudio,
  'pdf-viewer': LcmsPdfViewer,
  'google-maps': LcmsGoogleMaps,
  openstreetmap: LcmsOpenStreetMap,
  'store-locator': LcmsStoreLocator,

  // Layout
  hero: LcmsHero,
  'hero-slider': LcmsHeroSlider,
  'split-panels': LcmsSplitPanels,
  grid: LcmsGrid,

  // Interactive
  countdown: LcmsCountdown,
  counter: LcmsCounter,
  'progress-bar': LcmsProgressBar,
  testimonial: LcmsTestimonial,
  alert: LcmsAlert,
  accordion: LcmsAccordion,
  tabs: LcmsTabs,
  embed: LcmsEmbed,
  timeline: LcmsTimeline,
  'family-tree': LcmsFamilyTree,
  'cookie-consent': LcmsCookieConsent,
  'google-reviews': LcmsGoogleReviews,

  // Navigation
  menu: LcmsMenu,
  'mega-menu': LcmsMegaMenu,
  'off-canvas': LcmsOffCanvas,
  'lottie': LcmsLottie,
  'video-lightbox': LcmsVideoLightbox,
  'hotspots': LcmsHotspots,
  'before-after': LcmsBeforeAfter,
  'flip-box': LcmsFlipBox,
  'animated-headline': LcmsAnimatedHeadline,
  'nav-bar': LcmsNavBar,
  'social-icons': LcmsSocialIcons,
  breadcrumbs: LcmsBreadcrumbs,
  toc: LcmsToc,
  'language-switcher': LcmsLanguageSwitcher,
  'currency-switcher': LcmsCurrencySwitcher,

  // Forms
  form: LcmsForm,

  // Content
  'block-content': LcmsBlockContent,
  'business-info': LcmsBusinessInfo,

  // Collections
  'collection-grid': LcmsCollectionGrid,
  'collection-carousel': LcmsCollectionCarousel,
  'collection-single': LcmsCollectionSingle,
  'data-field': LcmsCollectionField,
  'value-list': LcmsValueList,
  'marquee': LcmsMarquee,
  'service-map': LcmsServiceMap,
  'collection-grouped': LcmsCollectionGrouped,

  // E-commerce
  'mini-cart': LcmsMiniCart,
  'account-icon': LcmsAccountIcon,
  'product-grid': LcmsProductGrid,
  'category-grid': LcmsCategoryGrid,
  'category-tree': LcmsCategoryTree,
  'related-products': LcmsRelatedProducts,
  'search-bar': LcmsSearchBar,
  'shop-filters': LcmsShopFilters,
  'search-icon': LcmsSearchIcon,
  'ecommerce-icons': LcmsEcommerceIcons,
  'product-carousel': LcmsProductCarousel,
  'login-form': LcmsLoginForm,
  'register-form': LcmsRegisterForm,
  'group-application': LcmsGroupApplication,
  cart: LcmsCart,
  checkout: LcmsCheckout,
  'customer-account': LcmsCustomerAccount,
  'product-detail': LcmsProductDetail,
  'product-configurator': LcmsProductConfigurator,
  'product-variants': LcmsProductVariants,
  'category-header': LcmsCategoryHeader,
  'product-field': LcmsProductField,
  'product-gallery': LcmsProductGallery,
  'product-price': LcmsProductPrice,
  'product-cart': LcmsProductCart,
  'order-success': LcmsOrderSuccess,
  'order-failure': LcmsOrderFailure,
  'marketing-topbar': LcmsMarketingTopBar,
  'campaign-banner': LcmsCampaignBanner,
}

/**
 * Get widget component by type
 */
export function getWidgetComponent(type: string): Component | null {
  return widgetComponents[type] || null
}

/**
 * Check if widget type is supported
 */
export function isWidgetSupported(type: string): boolean {
  return type in widgetComponents
}

/**
 * Get all supported widget types
 */
export function getSupportedWidgetTypes(): string[] {
  return Object.keys(widgetComponents)
}

// Re-export all widget components for direct import
export {
  // Basic
  LcmsButton,
  LcmsDivider,
  LcmsSpacer,
  LcmsIconBox,
  LcmsNumberedBox,
  LcmsServiceCard,
  LcmsLink,
  LcmsPill,
  LcmsTeamMember,
  LcmsPricingTable,
  LcmsCtaBox,
  LcmsFeatureList,
  LcmsIconList,
  // Text
  LcmsText,
  LcmsHeading,
  LcmsBlockquote,
  LcmsTable,
  // Media
  LcmsImage,
  LcmsIcon,
  LcmsGallery,
  LcmsVideo,
  LcmsAudio,
  LcmsPdfViewer,
  LcmsGoogleMaps,
  LcmsOpenStreetMap,
  LcmsStoreLocator,
  // Layout
  LcmsHero,
  LcmsHeroSlider,
  LcmsSplitPanels,
  LcmsGrid,
  // Interactive
  LcmsCountdown,
  LcmsCounter,
  LcmsProgressBar,
  LcmsTestimonial,
  LcmsAlert,
  LcmsAccordion,
  LcmsTabs,
  LcmsEmbed,
  LcmsTimeline,
  LcmsFamilyTree,
  LcmsCookieConsent,
  LcmsGoogleReviews,
  // Navigation
  LcmsMenu,
  LcmsMegaMenu,
  LcmsOffCanvas,
  LcmsLottie,
  LcmsVideoLightbox,
  LcmsHotspots,
  LcmsBeforeAfter,
  LcmsFlipBox,
  LcmsAnimatedHeadline,
  LcmsNavBar,
  LcmsSocialIcons,
  LcmsBreadcrumbs,
  LcmsToc,
  LcmsLanguageSwitcher,
  LcmsCurrencySwitcher,
  // Forms
  LcmsForm,
  // Content
  LcmsBlockContent,
  LcmsBusinessInfo,
  // Collections
  LcmsCollectionGrid,
  LcmsCollectionCarousel,
  LcmsCollectionSingle,
  LcmsCollectionField,
  LcmsValueList,
  LcmsMarquee,
  LcmsServiceMap,
  LcmsCollectionGrouped,
  // E-commerce
  LcmsMiniCart,
  LcmsAccountIcon,
  LcmsProductGrid,
  LcmsCategoryGrid,
  LcmsCategoryTree,
  LcmsRelatedProducts,
  LcmsSearchBar,
  LcmsShopFilters,
  LcmsSearchIcon,
  LcmsEcommerceIcons,
  LcmsProductCarousel,
  LcmsLoginForm,
  LcmsRegisterForm,
  LcmsGroupApplication,
  LcmsCart,
  LcmsCheckout,
  LcmsCustomerAccount,
  LcmsProductDetail,
  LcmsProductConfigurator,
  LcmsProductVariants,
  LcmsCategoryHeader,
  LcmsProductField,
  LcmsProductGallery,
  LcmsProductPrice,
  LcmsProductCart,
  LcmsOrderSuccess,
  LcmsOrderFailure,
  LcmsMarketingTopBar,
  LcmsCampaignBanner,
}
