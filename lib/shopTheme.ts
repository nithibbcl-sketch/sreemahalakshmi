/**
 * Preferred Colour Theme = selected CARD COLOUR + WHITE.
 *
 * Defaults to Sree Mahalakshmi Trendz maroon (#5A010B) with gold accents.
 * Driven by CSS variables holding raw RGB channels so Tailwind opacity modifiers keep working.
 */

export const DEFAULT_CARD_COLOR = '#5A010B'

const THEME_CACHE_KEY = 'smtrendz-shop-card-color'

type Rgb = { r: number; g: number; b: number }

export const normalizeHex = (value: string): string => {
  const raw = (value || '').trim()
  const short = /^#?([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(raw)
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toUpperCase()
  const full = /^#?([0-9a-f]{6})$/i.exec(raw)
  return full ? `#${full[1].toUpperCase()}` : ''
}

export const isValidHex = (value: string) => normalizeHex(value) !== ''

const toRgb = (hex: string): Rgb => {
  const safe = normalizeHex(hex) || DEFAULT_CARD_COLOR
  return {
    r: parseInt(safe.slice(1, 3), 16),
    g: parseInt(safe.slice(3, 5), 16),
    b: parseInt(safe.slice(5, 7), 16),
  }
}

const channels = ({ r, g, b }: Rgb) => `${r} ${g} ${b}`

/** Mix towards white — this is the "+ WHITE" half of the theme. */
const mixWhite = ({ r, g, b }: Rgb, amount: number): Rgb => ({
  r: Math.round(r + (255 - r) * amount),
  g: Math.round(g + (255 - g) * amount),
  b: Math.round(b + (255 - b) * amount),
})


/** Readable text colour on top of the card colour (white unless very light). */
export const contrastOn = (hex: string): '#FFFFFF' | '#111111' => {
  const { r, g, b } = toRgb(hex)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.68 ? '#111111' : '#FFFFFF'
}

/** Applies the card colour to the document as CSS variables. */
export const applyShopTheme = (hex?: string) => {
  if (typeof document === 'undefined') return
  const base = hex && isValidHex(hex) ? hex : DEFAULT_CARD_COLOR
  const rgb = toRgb(base)
  const root = document.documentElement
  root.style.setProperty('--shop-card-rgb', channels(rgb))
  root.style.setProperty('--shop-accent-rgb', '212 175 55')
  root.style.setProperty('--shop-soft-rgb', '255 247 238')
  // Page background is ultra-light clean tint #FFF7EE
  root.style.setProperty('--shop-tint-rgb', '255 247 238')
  // Deep chrome uses the card colour
  root.style.setProperty('--shop-deep-rgb', channels(rgb))
  root.style.setProperty('--shop-on-card', contrastOn(base))
  try {
    window.localStorage.setItem(THEME_CACHE_KEY, base)
  } catch {
    // Ignore storage failures
  }
}

export const readCachedCardColor = (): string => {
  if (typeof window === 'undefined') return DEFAULT_CARD_COLOR
  try {
    return window.localStorage.getItem(THEME_CACHE_KEY) || DEFAULT_CARD_COLOR
  } catch {
    return DEFAULT_CARD_COLOR
  }
}

export const resolveCardColorHex = (): string => readCachedCardColor()

const toHex = ({ r, g, b }: Rgb) =>
  `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`.toUpperCase()

export const resolveCardSoftHex = (): string => toHex(mixWhite(toRgb(readCachedCardColor()), 0.85))

export const CARD_COLOR_PRESETS = [
  '#5A010B', // Sree Mahalakshmi maroon (primary)
  '#0B0B0B', // Black
  '#1F1F1F', // Soft black
  '#D4AF37', // Gold
  '#111827', // Charcoal
  '#B8893E', // Antique gold
]

/** Named colours offered in Store Settings. */
export const CARD_COLOR_OPTIONS: { name: string; hex: string }[] = [
  { name: 'Mahalakshmi Maroon', hex: '#5A010B' },
  { name: 'Jet Black', hex: '#0B0B0B' },
  { name: 'Onyx', hex: '#1F1F1F' },
  { name: 'Charcoal', hex: '#27272A' },
  { name: 'Royal Gold', hex: '#D4AF37' },
  { name: 'Antique Gold', hex: '#B8893E' },
  { name: 'Midnight Navy', hex: '#14213D' },
  { name: 'Deep Maroon', hex: '#5E0B2B' },
  { name: 'Emerald', hex: '#0F5132' },
  { name: 'Bronze', hex: '#8A5A2B' },
]

/** Lightens (amount > 0, towards white) or darkens (amount < 0, towards black) a hex colour. */
export const shadeHex = (hex: string, amount: number): string => {
  const { r, g, b } = toRgb(hex)
  const mix = (c: number) => Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount))
  return toHex({ r: mix(r), g: mix(g), b: mix(b) })
}
