import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { createElement as h } from 'react'
import { ImageResponse } from '@vercel/og'

const origin = 'https://www.abio.site'
const reserved = new Set(
  'api assets auth business checkout contact-us dashboard onboarding orders pricing privacy-policy store template terms-and-condition themes'.split(
    ' ',
  ),
)
const clean = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '')
const shorten = (text, limit) => {
  const chars = Array.from(text)
  return chars.length > limit ? chars.slice(0, limit - 1).join('') + '…' : text
}
const escape = (text) =>
  text.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const hex = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : null)
const timeout = (ms) => ({ signal: AbortSignal.timeout(ms), redirect: 'error', cache: 'no-store' })

// No session tokens or viewer cookies are forwarded to the public profile API.
async function getProfile(slug) {
  const base = process.env.ABIO_API_BASE_URL || process.env.VITE_API_BASE_URL
  if (!base?.startsWith('https://'))
    throw new Error('Set ABIO_API_BASE_URL to your absolute HTTPS API base')
  const response = await fetch(
    base.replace(/\/+$/, '') + '/user/' + encodeURIComponent(slug),
    timeout(4000),
  )
  if ([401, 403, 404].includes(response.status)) return null
  if (!response.ok) throw new Error('Profile API failed')
  const { data: p, success } = await response.json()
  if (
    success === false ||
    p?.isPublic !== true ||
    clean(p.username).toLowerCase() !== slug.toLowerCase()
  )
    return null
  const display = p.display
  const wallpaper = display?.wallpaper_config
  const fill = wallpaper?.backgroundColor
  const bg = hex(fill) || hex(fill?.[0]?.color) || hex(display?.corner_config?.fillColor) || '#FFD85E'
  const name = clean(p.user?.name) || p.username
  return { name, username: p.username, bio: clean(p.bio), bg, avatar: clean(p.avatarUrl) }
}

function foreground(bg) {
  const [r, g, b] = bg
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#101010' : '#ffffff'
}

async function avatarData(value) {
  if (!value) return null
  try {
    const url = new URL(value)
    const hosts = (process.env.ABIO_IMAGE_HOSTS || 'res.cloudinary.com')
      .split(',')
      .map((s) => s.trim().toLowerCase())
    if (
      url.protocol !== 'https:' ||
      url.port ||
      url.username ||
      url.password ||
      !hosts.includes(url.hostname)
    )
      return null
    if (url.hostname === 'res.cloudinary.com') {
      url.pathname = url.pathname.replace(
        '/image/upload/',
        '/image/upload/c_fill,g_auto,w_512,h_512,f_jpg,q_85/',
      )
    }
    const response = await fetch(url, timeout(2800))
    const type = response.headers.get('content-type')?.split(';')[0]
    if (!response.ok || !['image/png', 'image/jpeg', 'image/webp'].includes(type)) return null
    let size = 0
    const chunks = []
    for await (const chunk of response.body) {
      size += chunk.length
      if (size > 5 * 1024 * 1024) return null
      chunks.push(chunk)
    }
    return 'data:' + type + ';base64,' + Buffer.concat(chunks).toString('base64')
  } catch {
    return null
  }
}

const row = (style, ...children) =>
  h(
    'div',
    { style: { display: 'flex', boxSizing: 'border-box', alignItems: 'center', ...style } },
    ...children,
  )
async function draw(p, avatar) {
  const logo = await readFile('public/Abio-logo.png')
  const font = await readFile('src/assets/fonts/Satoshi-Bold.otf')
  const color = foreground(p.bg)
  const photo = {
    width: 224,
    height: 224,
    borderRadius: 112,
    border: '4px solid ' + color,
    flexShrink: 0,
  }
  const name = shorten(p.name, 33)
  const size = Math.min(86, Math.floor(1080 / Array.from(name).length))
  const bio = shorten(p.bio, 89)
  const view = row(
    {
      width: 1200,
      height: 630,
      backgroundColor: p.bg,
      color,
      padding: '52px 64px',
      flexDirection: 'column',
      alignItems: 'stretch',
      justifyContent: 'space-between',
      fontFamily: 'Satoshi',
      fontWeight: 700,
    },
    row(
      { justifyContent: 'space-between' },
      row(
        { gap: 16, fontSize: 34, letterSpacing: -1 },
        h('img', { src: 'data:image/png;base64,' + logo.toString('base64'), width: 52, height: 52 }),
        'ABIO',
      ),
      row({ fontSize: 22, letterSpacing: 3 }, 'PERSONAL PROFILE'),
    ),
    row(
      { gap: 48 },
      avatar
        ? h('img', { src: avatar, width: 224, height: 224, style: { ...photo, objectFit: 'cover' } })
        : row({ ...photo, justifyContent: 'center', fontSize: 100 }, Array.from(name)[0].toUpperCase()),
      row(
        { width: 800, flexDirection: 'column', alignItems: 'flex-start', gap: 12 },
        row(
          {
            fontSize: size,
            lineHeight: 1.1,
            letterSpacing: -1.6,
            maxWidth: 800,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          },
          name,
        ),
        row({ fontSize: 32, opacity: 0.82 }, '@' + p.username),
        ...(bio
          ? [
              row(
                {
                  fontSize: 30,
                  lineHeight: 1.28,
                  maxWidth: 790,
                  wordBreak: 'break-word',
                  lineClamp: 2,
                },
                bio,
              ),
            ]
          : []),
      ),
    ),
    row(
      {
        justifyContent: 'space-between',
        borderTop: '2px solid ' + color,
        paddingTop: 23,
        fontSize: 26,
      },
      'Everything about me. One link.',
      row({ fontSize: 24 }, 'abio.site/' + p.username),
    ),
  )
  const response = new ImageResponse(view, {
    width: 1200,
    height: 630,
    fonts: [{ name: 'Satoshi', data: font, weight: 700, style: 'normal' }],
  })
  return Buffer.from(await response.arrayBuffer())
}

function withMetadata(html, p) {
  const title = shorten(p.name, 64) + ' | Abio'
  const description = shorten(p.bio || 'Connect with ' + p.name + ' on Abio.', 160)
  const canonical = origin + '/' + encodeURIComponent(p.username)
  const version = createHash('sha256').update(JSON.stringify(p)).digest('hex').slice(0, 16)
  const image =
    origin + '/api/personal-share?image=1&username=' + encodeURIComponent(p.username) + '&v=' + version
  const tags = {
    description,
    'og:title': title,
    'og:description': description,
    'og:url': canonical,
    'og:type': 'profile',
    'og:site_name': 'Abio',
    'og:image': image,
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': title,
    'twitter:card': 'summary_large_image',
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
    'twitter:image:alt': title,
  }
  const meta = Object.entries(tags).map(
    ([key, value]) =>
      '<meta ' +
      (key.startsWith('og:') ? 'property' : 'name') +
      '="' +
      key +
      '" content="' +
      escape(value) +
      '">',
  )
  return html
    .replace(
      /<meta\b[^>]*(?:property=["']og:[^"']+["']|name=["'](?:twitter:[^"']+|description)["'])[^>]*>/gi,
      '',
    )
    .replace(/<title>[^<]*<\/title>/i, '')
    .replace(/<head>/i, () => '<head>\n<title>' + escape(title) + '</title>\n' + meta.join('\n') + '\n')
}

async function shell() {
  try {
    return await readFile('dist/index.html', 'utf8')
  } catch {
    // Use the static Vite shell if the function was packaged before dist was built.
    const response = await fetch(origin + '/index.html', timeout(4500))
    if (!response.ok) throw new Error('Vite shell unavailable')
    return response.text()
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).end()
  const host = (req.headers.host || '').toLowerCase().split(':')[0]
 if (
  host !== 'www.abio.site' &&
  host !== 'abio.site' &&
  host !== 'localhost' &&
  host !== '127.0.0.1'
) {
  return res.status(404).end()
}
  const image = req.query.slug === undefined && req.query.image === '1'
  const slug = image ? req.query.username : req.query.slug
  const valid =
    typeof slug === 'string' &&
    /^[a-z0-9._-]{1,64}$/i.test(slug) &&
    slug !== '.' &&
    slug !== '..' &&
    !reserved.has(slug.toLowerCase())
  let p = null
  if (valid) {
    try {
      p = await getProfile(slug)
    } catch {
      console.warn('Abio preview unavailable. Check the API base and public profile endpoint.')
    }
  }
  if (image) {
    if (!p) return res.status(404).end()
    const avatar = await avatarData(p.avatar)
    let png
    try {
      png = await draw(p, avatar)
    } catch (error) {
      if (!avatar) throw error
      png = await draw(p, null)
    }
    res.setHeader('Content-Type', 'image/png')
    res.setHeader('Content-Length', String(png.length))
    return res.status(200).end(req.method === 'HEAD' ? undefined : png)
  }
  const html = await shell()
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  return res.status(200).end(req.method === 'HEAD' ? undefined : p ? withMetadata(html, p) : html)
}
