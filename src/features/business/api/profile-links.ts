import { LINK_PLATFORM_OPTIONS } from '../../links/platforms.ts'
import type { Link } from '../../links/types.ts'

export type PublicLink = Pick<Link, 'title' | 'url' | 'platform'>
export type ProfileLink = PublicLink & {
  id: string
  isVisible: boolean
  /** A null handle means every active staff profile in this workspace. */
  handle: string | null
}

export function validProfileLink(value: unknown): value is ProfileLink {
  if (typeof value !== 'object' || !value) return false
  const link = value as Partial<ProfileLink>
  if (
    typeof link.id !== 'string' ||
    !link.id ||
    typeof link.isVisible !== 'boolean' ||
    typeof link.title !== 'string' ||
    !link.title.trim() ||
    typeof link.url !== 'string' ||
    !LINK_PLATFORM_OPTIONS.some((item) => item.value === link.platform) ||
    !(link.handle === null || (typeof link.handle === 'string' && /^[a-z0-9-]+$/.test(link.handle)))
  )
    return false
  try {
    const url = new URL(link.url)
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      !!url.hostname &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}

// Both the in-app preview and the public route use this exact projection.
export function linksForProfile(links: ProfileLink[], handle: string): PublicLink[] {
  return links
    .filter(
      (link) =>
        validProfileLink(link) && link.isVisible && (link.handle === null || link.handle === handle),
    )
    .map(({ title, url, platform }) => ({ title, url, platform }))
}