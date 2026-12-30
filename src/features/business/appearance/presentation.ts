import {
  cornerConfigToButtonStyle,
  FONT_WEIGHT_CSS,
  FONT_OPTIONS,
  selectedThemeToWallpaperConfig,
  themePreviewStyle,
  wallpaperToSelectedTheme,
} from '@/features/appearance/lib'
import type { CornerType, DisplayTheme } from '@/features/appearance/types'
import type { StaffAppearance } from '../api/profile-appearance'

export const staffFonts = ['Geist Variable', 'Satoshi', ...FONT_OPTIONS] as const

// Resolve the existing brand tokens once when the editor or staff page mounts.
// Snapshots use the resolved colours so the visitor's dark mode cannot change the design.
export function staffThemes() {
  const styles = getComputedStyle(document.documentElement)
  const token = (name: string) => styles.getPropertyValue('--brand-' + name).trim()
  const white = '#ffffff'
  const ink = token('ink')
  const gold = token('gold')
  const night = token('dark-bg')
  const paper = token('cream')
  const purple = token('purple')
  const theme = (
    name: string,
    background: string,
    heading: string,
    fill: string,
    text: string,
    type: CornerType,
    font = staffFonts[0] as string,
  ) => {
    const look: StaffAppearance = {
      wallpaper: background.includes(':') ? 'gradient:' + background : 'fill:' + background,
      heading,
      layout: 'Center',
      font: { name: font, weight: 'medium', fillColor: text, italic: false, underline: false },
      button: { type, fillColor: fill, strokeColor: null, opacity: 1, shadow: 'none' },
    }
    return { name, look }
  }
  return [
    theme('Classic', white, night, token('neutral'), night, 'curved'),
    theme('Signature', gold, ink, ink, gold, 'round', 'Satoshi'),
    theme('Midnight', night, white, white, night, 'sharp'),
    theme('Sunset', paper + ':' + token('coral'), ink, white, ink, 'round'),
    theme('Iris', purple + ':' + night, white, white, purple, 'curved', 'Satoshi'),
    theme('Mint', token('mint') + ':' + paper, night, night, white, 'curved'),
  ]
}

export function fromTheme(theme: DisplayTheme, current: StaffAppearance): StaffAppearance {
  const { corner_config: corner, font_config: font } = theme
  return {
    ...current,
    wallpaper: wallpaperToSelectedTheme(theme.wallpaper_config),
    button: {
      type: corner.type,
      fillColor: corner.fillColor ?? current.button.fillColor,
      strokeColor: corner.strokeColor || null,
      shadow: corner.shadow ?? 'none',
      opacity: corner.opacity ?? 1,
    },
    font: {
      name: staffFonts.find((f) => f === font.name) ?? staffFonts[0],
      fillColor: font.fillColor ?? current.font.fillColor,
      weight: font.weight ?? 'regular',
      italic: !!font.italic,
      underline: !!font.underline,
    },
  }
}

// Only user-selected design values are dynamic. All layout uses Tailwind.
export function profileStyles(look: StaffAppearance) {
  const button = cornerConfigToButtonStyle(look.button)
  return {
    card: {
      ...themePreviewStyle(selectedThemeToWallpaperConfig(look.wallpaper)),
      color: look.heading,
      fontFamily: '"' + look.font.name + '", sans-serif',
    },
    link: {
      borderRadius: button.borderRadius,
      borderColor: button.borderColor,
      boxShadow: button.boxShadow,
      backgroundColor:
        button.backgroundColor +
        Math.round(button.opacity * 255)
          .toString(16)
          .padStart(2, '0'),
      color: look.font.fillColor,
      fontWeight: FONT_WEIGHT_CSS[look.font.weight ?? 'medium'],
      fontStyle: look.font.italic ? 'italic' : 'normal',
      textDecoration: look.font.underline ? 'underline' : 'none',
    },
  }
}

// A blob URL belongs to the editor tab. Resize a local copy for subdomain previews.
export async function readWallpaper(url: string) {
  const image = new Image()
  try {
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1440 / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Image resizing unavailable')
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.86, 0.7, 0.5, 0.32]) {
      const data = canvas.toDataURL('image/jpeg', quality)
      if (data.startsWith('data:image/jpeg;base64,') && data.length < 780000) return data
    }
    throw new Error('Image too large')
  } finally {
    URL.revokeObjectURL(url)
  }
}