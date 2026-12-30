import type { CornerConfig, FontConfig } from '../../appearance/types.ts'

export type StaffAppearance = {
    wallpaper: string
    heading: string
    layout: 'Center' | 'Left'
    font: FontConfig
    button: CornerConfig
}

// Strictly constrain the values the local preview can share with staff pages.
const hex = (value: unknown) => typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value)
function validWallpaper(value: unknown) {
    if (typeof value !== 'string') return false
    if (/^(fill:#[a-f0-9]{6}|gradient:#[a-f0-9]{6}:#[a-f0-9]{6})$/i.test(value)) return true
    if (value.startsWith('data:image/jpeg;base64,')) {
        return value.length < 780000 && /^[A-Za-z0-9+/]+={0,2}$/.test(value.slice(23))
    }
    if (value.length > 4096 || !/^https:\/\/[^\s"'()\\]+$/.test(value)) return false
    try {
        const url = new URL(value)
        return Boolean(url.hostname && !url.username && !url.password)
    } catch {
        return false
    }
}
export function validAppearance(input: unknown): input is StaffAppearance {
    if (!input || typeof input !== 'object') return false
    const { wallpaper, heading, layout, font, button } = input as StaffAppearance
    return !!(
        font &&
        button &&
        validWallpaper(wallpaper) &&
        hex(heading) &&
        ['Center', 'Left'].includes(layout) &&
        typeof font.name === 'string' &&
        /^[A-Za-z0-9 -]{1,64}$/.test(font.name) &&
        hex(font.fillColor) &&
        ['regular', 'medium', 'semibold', 'bold'].includes(font.weight ?? '') &&
        typeof font.italic === 'boolean' &&
        typeof font.underline === 'boolean' &&
        ['sharp', 'curved', 'round'].includes(button.type) &&
        hex(button.fillColor) &&
        (button.strokeColor === null || hex(button.strokeColor)) &&
        ['none', 'soft', 'hard'].includes(button.shadow ?? '') &&
        typeof button.opacity === 'number' &&
        button.opacity >= 0 &&
        button.opacity <= 1
    )
}