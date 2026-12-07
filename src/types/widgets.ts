/**
 * Widget Data Types
 */

import type { MultilingualValue } from '../api/types'

// ============================================
// Base Widget
// ============================================

export interface BaseWidgetData {
  [key: string]: any
}

// ============================================
// Basic Widgets
// ============================================

export interface ButtonTextGroup {
  text?: MultilingualValue
}

export interface ButtonConfigGroup {
  style?: string
  size?: string
  border_radius?: string
  padding?: string
  icon?: string
  icon_position?: string
  /** hide icon until hover, then reveal with a slide (Divi-style) */
  icon_hover_only?: boolean
  /** hover fill from the bottom ('fill-up') */
  hover_effect?: 'none' | 'fill-up'
  /** fill color (var:code or hex), null = white */
  fill_color?: string | null
  /** text color on hover, null = dark */
  fill_text_color?: string | null
  /** button follows the cursor inside itself */
  magnetic?: boolean
  /** 0.1–0.6, share of cursor offset applied as translate */
  magnetic_strength?: number
  /** diameter in px when border_radius = 'circle' */
  circle_size?: number | null
  /** diameter in px on mobile (falls back to min(circle_size, 150px)) */
  circle_size_mobile?: number | null
}

export interface ButtonLinkGroup {
  url?: string
  link_type?: string
  page_id?: string | null
  collection_code?: string | null
  entry_id?: string | null
  route_uuid?: string | null
  target_blank?: boolean
}

export interface ButtonWidgetData extends BaseWidgetData {
  text?: ButtonTextGroup
  config?: ButtonConfigGroup
  link?: ButtonLinkGroup
}

export interface IconWidgetData extends BaseWidgetData {
  icon: string // FontAwesome class
  size?: string // 24, 32, 48, 64
  color?: string
}

export interface DividerLineGroup {
  line_style?: 'solid' | 'dashed' | 'dotted'
  color?: string
  'color:hover'?: string | null
  width?: string // 1, 2, 3
}

export interface DividerWidgetData extends BaseWidgetData {
  line?: DividerLineGroup
  // Legacy flat fields (backward compat)
  style?: 'solid' | 'dashed' | 'dotted'
  color?: string
  width?: string
}

export interface SpacerWidgetData extends BaseWidgetData {
  height?: number
}

export interface PillWidgetData extends BaseWidgetData {
  text: MultilingualValue
  variant?: 'filled' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  background_color?: string
  text_color?: string
  uppercase?: boolean
}

export interface CreditsWidgetData extends BaseWidgetData {
  text?: {
    made_by?: MultilingualValue
    running_on?: MultilingualValue
    color?: string | null
    size?: number
  }
  logo?: {
    color?: string | null
    'color:hover'?: string | null
    height?: number
    accent?: boolean
  }
  config?: {
    show_made_by?: boolean
    show_running_on?: boolean
    alignment?: 'left' | 'center' | 'right'
    separator?: '' | '·' | '|'
    layout?: 'inline' | 'stacked'
    link_made_by?: string | null
    link_running_on?: string | null
    target_blank?: boolean
  }
}

export interface LinkWidgetData extends BaseWidgetData {
  // API (grouped): text.html/text.color, icon.icon/position, config.url/animation/target_blank
  text: { html?: MultilingualValue; content?: MultilingualValue; color?: string; 'color:hover'?: string } | MultilingualValue
  icon?: string | { icon?: string; position?: 'left' | 'right' | 'none' }
  config?: { url?: string; animation?: 'none' | 'slide' | 'fade' | 'underline'; target_blank?: boolean }
  // legacy flat keys
  url?: string
  icon_position?: 'left' | 'right' | 'none'
  animation?: 'none' | 'slide' | 'fade' | 'underline'
  color?: string
  target_blank?: boolean
}

export interface StarRatingWidgetData extends BaseWidgetData {
  rating: number
  max_stars?: number
  color?: string
}

// ============================================
// Text Widgets
// ============================================

export interface TextWidgetData extends BaseWidgetData {
  content: MultilingualValue // HTML from TipTap
}

export interface HeadingWidgetData extends BaseWidgetData {
  text: MultilingualValue
  level?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  align?: 'left' | 'center' | 'right'
}

export interface BlockquoteWidgetData extends BaseWidgetData {
  quote: {
    text: MultilingualValue
    color?: string
    'color:hover'?: string
  }
  author?: {
    text: MultilingualValue
  }
  source?: {
    text: MultilingualValue
  }
  config?: {
    blockquote_style?: 'simple' | 'bordered' | 'filled'
  }
}

export interface IconListItem {
  icon: string
  text: MultilingualValue
}

export interface IconListWidgetData extends BaseWidgetData {
  items: IconListItem[]
}

// ============================================
// Media Widgets
// ============================================

export interface ImageWidgetData extends BaseWidgetData {
  image: string
  alt?: MultilingualValue
  image_style?: 'none' | 'rounded' | 'rounded-lg' | 'circle' | 'shadow-sm' | 'shadow-lg' | 'rounded-shadow' | 'border' | 'border-rounded'
}

export interface GalleryImage {
  url: string
  alt?: string
  /** 'image' (default) or 'video' — videos render as <video> with a play overlay. */
  type?: 'image' | 'video'
  /** Optional poster image for video items. */
  poster?: string
}

export interface GalleryWidgetData extends BaseWidgetData {
  images: (string | GalleryImage)[]
  type?: 'grid' | 'carousel'
  columns?: number
  gap?: number
  aspect?: 'square' | 'landscape' | 'portrait' | 'auto'
  // Carousel options
  carouselStyle?: 'default' | 'coverflow' | 'fade'
  autoplay?: boolean
  interval?: number
  showArrows?: boolean
  showDots?: boolean
  loop?: boolean
}

export interface VideoWidgetData extends BaseWidgetData {
  source: 'youtube' | 'vimeo' | 'url'
  url: string
  autoplay?: boolean
  loop?: boolean
  muted?: boolean
}

export interface AudioTrack {
  url: string
  title?: string
}

export interface AudioWidgetData extends BaseWidgetData {
  tracks: (string | AudioTrack)[]
  show_playlist?: boolean
  autoplay?: boolean
  loop?: boolean
}

export interface ImageCarouselWidgetData extends BaseWidgetData {
  images: (string | GalleryImage)[]
  autoplay?: boolean
  interval?: number
  show_dots?: boolean
  show_arrows?: boolean
}

// ============================================
// Layout Widgets
// ============================================

export interface HeroWidgetData extends BaseWidgetData {
  title: MultilingualValue
  subtitle?: MultilingualValue
  background?: string
  button_text?: MultilingualValue
  button_link?: string
  button_style?: string
  button_size?: string
}

export interface HeroSliderButton {
  text?: MultilingualValue
  url?: string
  link_type?: 'custom' | 'page' | 'entry' | 'route'
  page_id?: string | null
  entry_id?: string | null
  collection_code?: string | null
  route_uuid?: string | null
  target_blank?: boolean
  show?: boolean
  // Look overrides — 'inherit' / '' = the widget-level `buttons` group
  style?: string
  size?: 'inherit' | 'sm' | 'md' | 'lg'
  border_radius?: 'inherit' | 'none' | 'sm' | 'md' | 'lg' | 'pill' | 'full'
  padding?: string
  icon?: string
  icon_position?: 'left' | 'right'
}

export interface HeroSliderSlide {
  uuid?: string
  /** false = slide switched off in the editor (kept, not shown). */
  enabled?: boolean
  label_show?: boolean
  label_style?: 'inherit' | 'pill' | 'outline' | 'text'
  label?: MultilingualValue
  title?: MultilingualValue
  subtitle?: MultilingualValue
  background?: {
    type?: 'image' | 'video' | 'color'
    image?: string
    image_optimized?: string
    /** Separate photo for phones (≤767px); empty = desktop image. */
    image_mobile?: string
    image_mobile_optimized?: string
    video?: string
    color?: string
    focal?: string
  }
  button_primary?: HeroSliderButton
  button_secondary?: HeroSliderButton
  layout?: {
    position?: 'inherit' | 'left' | 'center' | 'right' | 'image-left' | 'image-right'
    image_fill?: 'inherit' | 'split' | 'full'
    content_width?: 'inherit' | 'narrow' | 'normal' | 'wide'
    text_align?: 'inherit' | 'left' | 'center' | 'right'
    vertical_align?: 'inherit' | 'top' | 'center' | 'bottom'
  }
  animation?: { preset?: string; label?: string; title?: string; subtitle?: string; buttons?: string }
}

export interface AnimatedHeadlineWidgetData extends BaseWidgetData {
  text?: { before?: MultilingualValue; words?: MultilingualValue; after?: MultilingualValue }
  animation?: { type?: 'rotate' | 'typewriter' | 'slide' | 'flip' | 'clip' | 'none'; interval?: number; speed?: number; loop?: boolean; cursor?: boolean }
  highlight?: { style?: 'none' | 'underline' | 'double' | 'circle' | 'marker' | 'strike' | 'zigzag'; color?: string; weight?: number; animate?: boolean }
  heading?: { tag?: string; size?: number; weight?: string; align?: 'left' | 'center' | 'right'; color?: string; word_color?: string; font_family?: string; line_height?: number }
}

export interface FlipBoxSide {
  icon?: string
  image?: string
  title?: MultilingualValue
  text?: MultilingualValue
  background?: string
  background_image?: string
  color?: string
  align?: 'left' | 'center' | 'right'
}

export interface FlipBoxWidgetData extends BaseWidgetData {
  front?: FlipBoxSide
  back?: FlipBoxSide
  button?: {
    show?: boolean; text?: MultilingualValue; style?: string; size?: string; border_radius?: string
    url?: string; link_type?: string; page_id?: string | null; collection_code?: string | null; entry_id?: string | null; route_uuid?: string | null; target_blank?: boolean
  }
  config?: {
    effect?: 'flip-h' | 'flip-v' | 'slide-up' | 'slide-left' | 'zoom' | 'fade'; trigger?: 'hover' | 'click'
    height?: number; duration?: number; radius?: number; padding?: number; icon_size?: number; title_size?: number; overlay?: number; font_family?: string
  }
}

export interface BeforeAfterWidgetData extends BaseWidgetData {
  before?: { image?: string; label?: MultilingualValue; alt?: MultilingualValue }
  after?: { image?: string; label?: MultilingualValue; alt?: MultilingualValue }
  config?: { mode?: 'standard' | 'thermal'; orientation?: 'horizontal' | 'vertical'; start_position?: number; start?: number; hover_move?: boolean; auto_demo?: boolean; ratio?: string; radius?: number; labels?: boolean; show_scale?: boolean }
  labels?: { before?: MultilingualValue; after?: MultilingualValue; background?: string; color?: string; position?: 'top' | 'center' | 'bottom' }
  handle?: { style?: 'circle' | 'bar' | 'minimal'; background?: string | null; color?: string | null; 'color:hover'?: string | null; width?: number; size?: number }
  thermal?: { intensity?: number; min_label?: MultilingualValue; max_label?: MultilingualValue }
  /** @deprecated use labels.background / labels.color / labels.position */
  label?: { background?: string; color?: string; position?: 'top' | 'center' | 'bottom' }
}

export interface HotspotItem {
  uuid?: string | null
  x?: number
  y?: number
  title?: MultilingualValue
  text?: MultilingualValue
  image?: string
  icon?: string
  url?: string
  link_type?: string
  page_id?: string | null
  collection_code?: string | null
  entry_id?: string | null
  route_uuid?: string | null
  target_blank?: boolean
}

export interface HotspotsWidgetData extends BaseWidgetData {
  image?: { src?: string; alt?: MultilingualValue; radius?: number }
  items?: HotspotItem[]
  marker?: { style?: 'dot' | 'number' | 'icon'; size?: number; color?: string; background?: string; 'background:hover'?: string | null; pulse?: boolean }
  tooltip?: { trigger?: 'hover' | 'click' | 'always'; position?: 'auto' | 'top' | 'bottom' | 'left' | 'right'; background?: string; color?: string; width?: number; radius?: number }
}

export interface VideoLightboxWidgetData extends BaseWidgetData {
  video?: { source?: 'youtube' | 'vimeo' | 'file'; url?: string; start?: number; embed_url?: string | null }
  poster?: { image?: string; alt?: MultilingualValue; ratio?: string; overlay?: number; radius?: number }
  play?: { style?: 'circle' | 'pulse' | 'outline' | 'minimal'; size?: number; color?: string; background?: string; 'background:hover'?: string | null }
  text?: { title?: MultilingualValue; subtitle?: MultilingualValue; color?: string; position?: 'overlay-bottom' | 'overlay-center' | 'below' | 'none' }
  lightbox?: { enabled?: boolean; backdrop?: string; width?: number }
}

export interface LottieWidgetData extends BaseWidgetData {
  source?: { src?: string; alt?: MultilingualValue }
  playback?: { trigger?: 'load' | 'viewport' | 'hover' | 'click' | 'scroll'; loop?: boolean; speed?: number; direction?: 1 | -1; renderer?: 'svg' | 'canvas'; hover_pause?: boolean }
  layout?: { max_width?: number; align?: 'left' | 'center' | 'right'; background?: string | null; radius?: number; padding?: number }
}

export interface OffCanvasWidgetData extends BaseWidgetData {
  trigger?: { type?: 'button' | 'icon' | 'text'; text?: MultilingualValue; icon?: string; icon_position?: 'left' | 'right'; style?: string; size?: string; border_radius?: string; align?: 'left' | 'center' | 'right'; color?: string }
  panel?: {
    side?: 'right' | 'left' | 'top' | 'bottom'; width?: number; title?: MultilingualValue; html?: MultilingualValue
    menu_code?: string; menu_position?: 'above' | 'below'; background?: string; color?: string; padding?: number; radius?: number; close?: boolean; link_size?: number
  }
  backdrop?: { color?: string; blur?: number; close_on_click?: boolean }
  animation?: { type?: 'slide' | 'fade' | 'scale'; duration?: number }
}

export interface HeroSliderWidgetData extends BaseWidgetData {
  items?: HeroSliderSlide[]
  layout?: {
    height?: 'sm' | 'md' | 'lg' | 'full'
    content_width?: 'narrow' | 'normal' | 'wide' | 'container' | 'custom'
    custom_width?: number
    position?: 'left' | 'center' | 'right' | 'image-left' | 'image-right'
    image_fill?: 'split' | 'full'
    text_align?: 'left' | 'center' | 'right'
    vertical_align?: 'top' | 'center' | 'bottom'
  }
  label?: { color?: string; background?: string; style?: 'pill' | 'outline' | 'text'; font_family?: string; 'color:hover'?: string; 'background:hover'?: string }
  heading?: { color?: string; tag?: string; size?: 'md' | 'lg' | 'xl' | 'xxl'; font_family?: string; 'color:hover'?: string }
  subheading?: { color?: string; size?: 'sm' | 'md' | 'lg'; font_family?: string; 'color:hover'?: string }
  buttons?: { primary_style?: string; secondary_style?: string; size?: 'sm' | 'md' | 'lg'; border_radius?: string; gap?: number }
  overlay?: { color?: string; opacity?: number; gradient?: 'none' | 'bottom' | 'top' | 'left' | 'right'; 'color:hover'?: string }
  animation?: {
    preset?: 'none' | 'fade' | 'stagger-up' | 'stagger-left' | 'zoom' | 'reveal'
    duration?: number
    stagger?: number
    easing?: string
    replay_on_slide?: boolean
    background_effect?: 'none' | 'kenburns' | 'parallax'
    label?: string
    title?: string
    subtitle?: string
    buttons?: string
  }
  navigation?: {
    autoplay?: boolean
    interval?: number
    pause_on_hover?: boolean
    loop?: boolean
    arrows?: boolean
    dots?: boolean
    keyboard?: boolean
    swipe?: boolean
    transition?: 'fade' | 'slide' | 'zoom'
    transition_duration?: number
  }
}

export interface ToggleWidgetData extends BaseWidgetData {
  title: MultilingualValue
  content: MultilingualValue // HTML
  default_open?: boolean
}

// ============================================
// Interactive Widgets
// ============================================

export interface CountdownWidgetData extends BaseWidgetData {
  config?: {
    target_date?: string // ISO datetime
    show_days?: boolean
    show_hours?: boolean
    show_minutes?: boolean
    show_seconds?: boolean
    separator?: string
  }
  value?: {
    color?: string | null
    'color:hover'?: string | null
  }
  label?: {
    color?: string | null
    'color:hover'?: string | null
  }
  item?: {
    background?: string | null
    'background:hover'?: string | null
  }
}

export interface CounterWidgetData extends BaseWidgetData {
  number?: {
    number?: number | string
    from?: number | null
    duration?: number // milliseconds
    decimals?: number | null
    prefix?: MultilingualValue
    suffix?: MultilingualValue
    separator?: 'none' | 'space' | 'dot' | 'comma'
    style?: 'fill' | 'outline'
    color?: string | null
    'color:hover'?: string | null
    prefix_color?: string | null
    outline_width?: number
    font_stretch?: number | null
    text_style?: string
    size?: 'md' | 'lg' | 'xl' | '2xl'
    tag?: string
  } | number // legacy flat value
  label?: {
    text?: MultilingualValue
    color?: string | null
    'color:hover'?: string | null
    tag?: string
  }
  config?: {
    alignment?: 'left' | 'center' | 'right'
    gap?: number
    animate_on_scroll?: boolean
    once?: boolean
  }
  /** legacy label group, read as fallback for `label` */
  title?: MultilingualValue | { html?: MultilingualValue; tag?: string; color?: string | null }
}

export interface ProgressBarWidgetData extends BaseWidgetData {
  title?: MultilingualValue
  percentage: number
  color?: string
  show_percentage?: boolean
}

export interface TestimonialWidgetData extends BaseWidgetData {
  quote: MultilingualValue
  author: MultilingualValue
  position?: MultilingualValue
  image?: string
  rating?: number
}

export interface AlertWidgetData extends BaseWidgetData {
  title?: MultilingualValue
  content: MultilingualValue
  type?: 'info' | 'success' | 'warning' | 'danger'
  dismissible?: boolean
}

export interface AccordionItem {
  title: MultilingualValue
  content: MultilingualValue
}

export interface AccordionWidgetData extends BaseWidgetData {
  items: AccordionItem[]
  icon_color?: string
  border_color?: string
  allow_multiple?: boolean
  first_open?: boolean
}

export interface TabsItem {
  title: MultilingualValue
  content: MultilingualValue
}

export interface TabsWidgetData extends BaseWidgetData {
  items: TabsItem[]
  active_color?: string
  border_color?: string
  style?: 'underline' | 'pills' | 'boxed'
  alignment?: 'left' | 'center' | 'right' | 'stretch'
}

export interface TableHeader {
  text: MultilingualValue
}

export interface TableWidgetData extends BaseWidgetData {
  headers: TableHeader[]
  rows: any[][]
  header_bg?: string
  header_text?: 'light' | 'dark'
  striped?: boolean
  bordered?: boolean
}

export interface EmbedWidgetData extends BaseWidgetData {
  code: string
  height?: number | string
}

export interface CtaBoxWidgetData extends BaseWidgetData {
  title: MultilingualValue
  subtitle?: MultilingualValue
  button_text?: MultilingualValue
  button_url?: string
  background_color?: string
  button_color?: string
  text_color?: 'light' | 'dark'
  alignment?: 'left' | 'center' | 'right'
}

export interface FeatureListItem {
  text: MultilingualValue
  included: boolean
}

export interface FeatureListWidgetData extends BaseWidgetData {
  items: FeatureListItem[]
  icon_included?: string
  icon_excluded?: string
  color_included?: string
  color_excluded?: string
  columns?: number | string
}

export interface TimelineItem {
  /** Optional custom label (multilingual). When empty the header is
   *  auto-formatted from date_from/date_to. */
  date: MultilingualValue
  /** Structured event date / range start, ISO 'YYYY-MM-DD'. */
  date_from?: string
  /** Optional range end, ISO 'YYYY-MM-DD'. */
  date_to?: string
  title: MultilingualValue
  content: MultilingualValue
}

export interface TimelineWidgetData extends BaseWidgetData {
  items: TimelineItem[]
  layout?: 'left' | 'right' | 'alternate'
  /** Show "how long ago" relative to now, computed from date_from. */
  show_relative?: boolean
  /** Show "how long it lasted" for items that have a date range. */
  show_duration?: boolean
  line_color?: string
  dot_color?: string
}

export interface PdfViewerWidgetData extends BaseWidgetData {
  file?: string
  height?: number | string
  height_mode?: 'fixed' | 'container'
  page_mode?: 'single' | 'double'
  show_controls?: boolean
  show_thumbnails?: boolean
  show_outline?: boolean
  show_fullscreen?: boolean
  show_download?: boolean
  background_color?: string
}

// ============================================
// Mega Menu Widget (premium)
// ============================================

export interface MegaMenuLink {
  text?: MultilingualValue | string
  url?: string
  link_type?: 'custom' | 'page' | 'entry' | 'route' | 'url'
  page_id?: string | null
  entry_id?: string | null
  collection_code?: string | null
  route_uuid?: string | null
  target_blank?: boolean
  show?: boolean
}

export interface MegaMenuItemConfig {
  id: string
  panel?: 'auto' | 'simple' | 'mega' | 'none'
  columns?: number
  width?: 'inherit' | 'container' | 'full' | 'auto'
  show_descriptions?: boolean
  show_icons?: boolean
  show_images?: boolean
  badge?: { show?: boolean; text?: MultilingualValue | string; color?: string }
  featured?: {
    show?: boolean
    position?: 'left' | 'right' | 'top'
    image?: string
    title?: MultilingualValue | string
    text?: MultilingualValue | string
    button?: MegaMenuLink
  }
}

export interface MegaMenuWidgetData extends BaseWidgetData {
  items?: MegaMenuItemConfig[]
  config?: {
    menu_code?: string | null
    label_field?: string | null
    description_field?: string | null
    icon_field?: string | null
    image_field?: string | null
    trigger?: 'hover' | 'click'
    panel_width?: 'container' | 'full' | 'auto'
    mobile_breakpoint?: 'sm' | 'md' | 'lg' | 'never'
    mobile_mode?: 'offcanvas-right' | 'offcanvas-left' | 'fullscreen' | 'dropdown'
  }
  logo?: {
    type?: 'image' | 'text' | 'none'
    light?: string | null
    dark?: string | null
    height?: number
    position?: 'left' | 'center' | 'stacked' | 'right'
    text?: MultilingualValue | string
    font_size?: number
    font_weight?: string
    font_family?: string
    color?: string | null
    'color:scrolled'?: string | null
  }
  bar?: {
    overlay?: boolean
    background?: string | null
    'background:scrolled'?: string | null
    height?: number
    width?: 'container' | 'full'
    align?: 'left' | 'center' | 'right' | 'spread'
    shadow?: 'none' | 'sm' | 'md'
    divider?: boolean
    sticky?: boolean
    sticky_mode?: 'always' | 'scroll-up'
  }
  link?: {
    color?: string | null
    'color:hover'?: string | null
    'color:scrolled'?: string | null
    background?: string | null
    'background:hover'?: string | null
    font_size?: number
    font_weight?: string
    font_family?: string
    uppercase?: boolean
    letter_spacing?: number
    hover_animation?: 'none' | 'underline' | 'pill' | 'lift'
    chevron?: boolean
    gap?: number
    padding_x?: number
    padding_y?: number
  }
  panel?: {
    background?: string
    color?: string
    heading_color?: string
    font_family?: string
    link_color?: string
    'link_color:hover'?: string
    description_color?: string
    icon_color?: string
    border_radius?: 'none' | 'sm' | 'md' | 'lg'
    shadow?: 'none' | 'sm' | 'md' | 'lg'
    padding?: number
    columns_gap?: number
    animation?: 'fade' | 'fade-down' | 'zoom' | 'slide'
    arrow?: boolean
    max_columns?: number
    link_padding_x?: number
    link_padding_y?: number
    link_gap?: number
    link_radius?: 'none' | 'sm' | 'md' | 'lg'
    link_font_size?: number
    'link_background:hover'?: string | null
  }
  cta?: MegaMenuLink & {
    position?: 'left' | 'right'
    style?: string
    size?: 'sm' | 'md' | 'lg'
    border_radius?: 'none' | 'sm' | 'md' | 'lg' | 'pill'
    icon?: string
    icon_position?: 'left' | 'right'
  }
  shop?: {
    show?: boolean
    search?: boolean
    account?: boolean
    cart?: boolean
    search_icon?: string
    account_icon?: string
    cart_icon?: string
    custom_icon?: string
    custom_url?: string
    custom_label?: string | Record<string, string>
    size?: number
    gap?: number
    color?: string | null
    'color:hover'?: string | null
    badge_background?: string | null
    badge_color?: string | null
    highlight_shape?: 'circle' | 'square' | 'none'
    highlight_background?: string | null
    highlight_color?: string | null
    highlight_padding?: number
    search_placeholder?: string | Record<string, string>
    mobile?: 'bar' | 'dock' | 'drawer-top' | 'drawer-bottom'
  }
  schemes?: {
    enabled?: boolean
    top?: 'light' | 'dark'
    scrolled?: 'light' | 'dark'
    light_background?: string | null
    light_text?: string | null
    light_text_hover?: string | null
    light_logo?: string | null
    light_icons?: string | null
    light_hamburger?: string | null
    dark_background?: string | null
    dark_text?: string | null
    dark_text_hover?: string | null
    dark_logo?: string | null
    dark_icons?: string | null
    dark_hamburger?: string | null
  }

  mobile?: {
    background?: string
    color?: string
    width?: number
    hamburger_color?: string | null
    animation?: 'slide' | 'fade'
  }
}

// ============================================
// Navigation Widgets
// ============================================

export interface MenuWidgetData extends BaseWidgetData {
  menu_code: string
  layout?: 'horizontal' | 'vertical'
  hamburger_breakpoint?: 'never' | 'mobile' | 'tablet'
  dropdown_bg?: string
  dropdown_border_radius?: 'none' | 'sm' | 'md' | 'lg'
  dropdown_shadow?: 'none' | 'sm' | 'md' | 'lg'
}

export interface SocialIconItem {
  platform: string
  url: string
}

export interface SocialIconsWidgetData extends BaseWidgetData {
  items: SocialIconItem[]
  size?: 'sm' | 'md' | 'lg'
  style?: 'default' | 'colored' | 'outlined' | 'circle' | 'square'
  color_mode?: 'brand' | 'custom'
  colorMode?: 'brand' | 'custom'
  icon_color?: string
  iconColor?: string
}

// ============================================
// Collection Widgets
// ============================================

export interface CollectionGridFilter {
  code: string
  name: MultilingualValue | string
  type: string
  options: Array<{ value: string; label: MultilingualValue | string }>
}

export interface CollectionGridWidgetData extends BaseWidgetData {
  collection_code: string
  layout?: 'grid' | 'list' | 'cards'
  columns?: number | string
  posts_count?: number
  order_by?: 'created_at' | 'title' | 'random'
  order_dir?: 'asc' | 'desc'
  exclude_current_entry?: boolean
  title_field?: string
  title_limit?: number
  excerpt_field?: string
  excerpt_limit?: number
  image_field?: string
  date_field?: string
  show_title?: boolean
  show_excerpt?: boolean
  show_image?: boolean
  show_date?: boolean
  show_read_more?: boolean
  read_more_text?: MultilingualValue
  // AJAX filters / search / load more (premium)
  filters_enabled?: boolean
  filter_fields?: string[]
  filters_style?: 'chips' | 'select' | 'sidebar'
  filters_all_text?: MultilingualValue
  search_enabled?: boolean
  search_placeholder?: MultilingualValue
  show_results_count?: boolean
  pagination_mode?: 'none' | 'load_more' | 'infinite'
  load_more_text?: MultilingualValue
  load_more_style?: string
  filters?: CollectionGridFilter[]
  entries_meta?: { total?: number; page?: number; pageSize?: number; totalPages?: number }
}

export interface CollectionCarouselWidgetData extends BaseWidgetData {
  collection_code: string
  posts_count?: number
  slides_per_view?: number | string
  autoplay?: boolean
  autoplay_interval?: number
  show_arrows?: boolean
  show_dots?: boolean
  exclude_current_entry?: boolean
  title_field?: string
  excerpt_field?: string
  image_field?: string
  show_title?: boolean
  show_excerpt?: boolean
}

export interface CollectionSingleWidgetData extends BaseWidgetData {
  collection_code: string
  entry_id: string
  layout?: 'standard' | 'card' | 'full'
  title_field?: string
  content_field?: string
  image_field?: string
  show_title?: boolean
  show_content?: boolean
  show_image?: boolean
}

// ============================================
// Widget Type Union
// ============================================

export type WidgetData =
  | ButtonWidgetData
  | IconWidgetData
  | DividerWidgetData
  | SpacerWidgetData
  | PillWidgetData
  | CreditsWidgetData
  | LinkWidgetData
  | StarRatingWidgetData
  | TextWidgetData
  | HeadingWidgetData
  | BlockquoteWidgetData
  | IconListWidgetData
  | ImageWidgetData
  | GalleryWidgetData
  | VideoWidgetData
  | AudioWidgetData
  | ImageCarouselWidgetData
  | HeroWidgetData
  | HeroSliderWidgetData
  | AnimatedHeadlineWidgetData
  | FlipBoxWidgetData
  | BeforeAfterWidgetData
  | HotspotsWidgetData
  | VideoLightboxWidgetData
  | LottieWidgetData
  | OffCanvasWidgetData
  | ToggleWidgetData
  | CountdownWidgetData
  | CounterWidgetData
  | ProgressBarWidgetData
  | TestimonialWidgetData
  | AlertWidgetData
  | AccordionWidgetData
  | TabsWidgetData
  | TableWidgetData
  | EmbedWidgetData
  | CtaBoxWidgetData
  | FeatureListWidgetData
  | TimelineWidgetData
  | PdfViewerWidgetData
  | MenuWidgetData
  | MegaMenuWidgetData
  | SocialIconsWidgetData
  | CollectionGridWidgetData
  | CollectionCarouselWidgetData
  | CollectionSingleWidgetData
  | BaseWidgetData
