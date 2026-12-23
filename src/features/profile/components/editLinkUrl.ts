import type { Link } from '@/features/links/types'
import { PLATFORM_BASE_URLS, buildPlatformUrl, isValidWhatsAppInput } from '@/features/onboarding/data'

interface Rule {
    prefix: string
    handle: RegExp
    aliases?: string[]
}

// Use the same profile paths as onboarding and Add Link. A platform ID is
// normalized only for this lookup, never for the mutation.
const rules: Record<string, Rule> = {
    tiktok: { prefix: PLATFORM_BASE_URLS.tiktok, handle: /^[A-Za-z0-9._]{2,24}$/ },
    instagram: { prefix: PLATFORM_BASE_URLS.instagram, handle: /^[A-Za-z0-9._]{1,30}$/ },
    youtube: { prefix: PLATFORM_BASE_URLS.youtube, handle: /^[\p{L}\p{M}\p{N}._-]{3,30}$/u },
    twitter: { prefix: PLATFORM_BASE_URLS.X, handle: /^\w{1,15}$/, aliases: ['twitter.com/'] },
    snapchat: { prefix: PLATFORM_BASE_URLS.snapchat, handle: /^[a-z][\w.-]{1,13}[a-z0-9]$/i },
    linkedin: { prefix: PLATFORM_BASE_URLS.linkedin, handle: /^[\p{L}\p{N}_-]{2,100}$/u },
    telegram: { prefix: PLATFORM_BASE_URLS.telegram, handle: /^[A-Za-z]\w{3,31}$/, aliases: ['telegram.me/'] },
    whatsapp: { prefix: PLATFORM_BASE_URLS.whatsapp, handle: /^[1-9]\d{6,14}$/ },
    github: { prefix: 'github.com/', handle: /^(?!.*--)[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i },
    facebook: { prefix: 'facebook.com/', handle: /^[A-Za-z0-9.]{2,50}$/, aliases: ['fb.com/'] },
    discord: { prefix: 'discord.gg/', handle: /^[\w-]{2,64}$/, aliases: ['discord.com/invite/'] },
    twitch: { prefix: 'twitch.tv/', handle: /^\w{2,25}$/ },
    spotify: { prefix: 'open.spotify.com/user/', handle: /^[\w.-]{1,80}$/ },
    reddit: { prefix: 'reddit.com/user/', handle: /^[\w-]{3,20}$/, aliases: ['reddit.com/u/'] },
    pinterest: { prefix: 'pinterest.com/', handle: /^\w{2,30}$/ },
    medium: { prefix: 'medium.com/@', handle: /^[\w.-]{2,50}$/ },
}

function profileHandle(raw: string, rule: Rule): string | null {
    const path = raw
        .replace(/^https?:\/\//i, '')
        .replace(/^www\./i, '')
        .split(/[?#]/)[0]
    for (const prefix of [rule.prefix, ...(rule.aliases ?? [])]) {
        if (!path.toLowerCase().startsWith(prefix)) continue
        const handle = path.slice(prefix.length).replace(/\/$/, '')
        // A post, video or repository URL must not turn into its owner's profile.
        if (handle.includes('/') || (!handle && prefix.endsWith('/'))) return null
        try {
            return decodeURIComponent(handle).replace(/^@/, '')
        } catch {
            return null
        }
    }
    if (rule === rules.whatsapp && /^(?:https?:\/\/)?api\.whatsapp\.com\/send\?/i.test(raw)) {
        return new URLSearchParams(raw.slice(raw.indexOf('?') + 1)).get('phone')?.replace(/\D/g, '') ?? null
    }
    return null
}

function websiteUrl(text: string) {
    try {
        const url = new URL(text)
        if (!/^https?:$/.test(url.protocol) || /[\s\\]/.test(text) || url.username || url.password) return null
        if (!/^[^./]+(?:\.[^./]+)+$/.test(url.hostname)) return null
        return text
    } catch {
        return null
    }
}

export function editLinkUrl(link: Pick<Link, 'platform' | 'url'>) {
    const platform = link.platform.toLowerCase()
    const key = platform === 'x' ? 'twitter' : platform
    const rule = Object.hasOwn(rules, key) ? rules[key] : undefined
    const saved = link.url.trim()
    const initialHandle = rule && profileHandle(saved, rule)
    const bare = !/[/:?#]/.test(saved) && rule?.handle.test(saved.replace(/^@/, ''))
    if (rule && (initialHandle != null || bare || !saved)) {
        const value = initialHandle ?? saved.replace(/^@/, '')
        const normalize = (text: string) => {
            const raw = text.trim()
            const account = (profileHandle(raw, rule) ?? raw).replace(/^@/, '')
            return key === 'whatsapp' ? account.replace(/^(\+|00)/, '').replace(/[() -]/g, '') : account
        }
        return {
            prefix: rule.prefix,
            value,
            mode: key === 'whatsapp' ? ('tel' as const) : ('text' as const),
            normalize,
            resolve(handle: string) {
                if (!rule.handle.test(handle) || handle === '.' || handle === '..') return null
                const full = 'https://' + rule.prefix + handle
                if (key === 'whatsapp') {
                    return isValidWhatsAppInput(full) ? buildPlatformUrl('whatsapp', full) : null
                }
                // A title-only edit preserves the original host, query and fragment.
                return handle === value && !bare ? saved : full
            },
        }
    }

    // Keep arbitrary destinations editable, including sites saved with a social icon.
    const scheme = saved.match(/^https?:\/\//i)?.[0] ?? 'https://'
    const value = saved.replace(/^https?:\/\//i, '')
    return {
        prefix: scheme,
        value,
        mode: 'url' as const,
        normalize: (text: string) => text.trim().replace(/^https?:\/\//i, ''),
        resolve: (path: string, prefix = scheme) =>
            !path || /^(?:[/?#]|[a-z][\w+.-]*:\/\/)/i.test(path) ? null : websiteUrl(prefix + path),
    }
}
