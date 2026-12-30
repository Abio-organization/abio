import { validAppearance, type StaffAppearance } from '../api/profile-appearance'
import { validProfileLink, type ProfileLink } from '../api/profile-links'
import { useCallback, useEffect, useRef, useState } from 'react'
import { localWorkspace } from '../api/staff-links'
import {
  sample,
  summarize,
  type Member,
  type Order,
  type Workspace,
  type Activity,
} from '../api/business-preview'

export type Panel =
  | 'invite'
  | 'reports'
  | 'order'
  | 'account'
  | 'activity'
  | 'notifications'
  | 'help'
  | 'reset'
  | 'search'
  | 'workspace'
  | null
export type Business = ReturnType<typeof useBusiness>
export type BusinessProps = { business: Business }

// Replacing this preview with a server workspace will require server-checked membership.
// Nothing here changes the user's real tier, staff, payments or card orders.
export function useBusiness(accountId: string) {
  const key = 'abio.business.preview.v1.' + accountId
  const [data, setData] = useState<Workspace>(() => {
    try {
      const raw = sessionStorage.getItem(key)
      if (raw) {
        const stored = JSON.parse(raw) as Workspace
        return {
          ...stored,
          appearance: validAppearance(stored.appearance) ? stored.appearance : undefined,
          profileLinks: Array.isArray(stored.profileLinks)
            ? stored.profileLinks.filter(validProfileLink)
            : [],
        }
      }
    } catch {
      /* Storage is optional in private tabs. */
    }
    return sample
  })
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(data))
    } catch {
      /* Keep the preview in memory. */
    }
  }, [data, key])
  const [panel, setPanel] = useState<Panel>(null)
  const [product, setProduct] = useState<0 | 1>(0)
  const [member, setMember] = useState<Member | null>(null)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2900)
    return () => window.clearTimeout(timer)
  }, [notice])

  // Serialize changes so a slower initial sync cannot overwrite an edit.
  const lastBody = useRef('')
  const queue = useRef(Promise.resolve())
  const syncWorkspace = useCallback(
    (links: ProfileLink[], appearance?: StaffAppearance) => {
      if (!import.meta.env.DEV || !localWorkspace()) return Promise.resolve()
      const body = JSON.stringify({
        appearance,
        company: data.company,
        subdomain: data.subdomain,
        profileLinks: links.filter((link) => link.isVisible),
      })
      const request = queue.current.then(async () => {
        if (lastBody.current === body) return
        const response = await fetch('/__abio_demo/workspace', {
          method: 'PUT',
          credentials: 'omit',
          headers: { 'Content-Type': 'application/json' },
          body,
        })
        if (response.status !== 204)
          throw new Error('Could not sync the local staff profiles. Restart Vite and try again.')
        lastBody.current = body
      })
      queue.current = request.catch(() => {})
      return request
    },
    [data.company, data.subdomain],
  )

  useEffect(() => {
    void syncWorkspace(data.profileLinks, data.appearance).catch(() =>
      setNotice('Could not sync the local workspace. Restart Vite and refresh.'),
    )
  }, [syncWorkspace, data.profileLinks, data.appearance])

  const [savingLinks, setSavingLinks] = useState(false)
  async function saveProfileLinks(links: ProfileLink[]) {
    if (!links.every(validProfileLink))
      throw new Error('Enter a valid HTTP or HTTPS link without embedded credentials.')
    setSavingLinks(true)
    try {
      await syncWorkspace(links, data.appearance)
      setData((previous) => ({ ...previous, profileLinks: links }))
    } finally {
      setSavingLinks(false)
    }
  }

  async function saveAppearance(appearance: StaffAppearance) {
    if (!validAppearance(appearance)) throw new Error('Choose a supported theme or wallpaper.')
    await syncWorkspace(data.profileLinks, appearance)
    setData((previous) => ({ ...previous, appearance }))
    setNotice('Appearance saved for all staff profiles in this preview.')
  }

  function commit(changes: Partial<Workspace>, message: string, activity?: Activity) {
    setData((prev) => ({
      ...prev,
      ...changes,
      activity: activity ? [activity, ...prev.activity] : prev.activity,
    }))
    setPanel(null)
    setNotice(message)
  }
  function invite(person: Member) {
    commit({ staff: [person, ...data.staff] }, 'Invitation saved in this preview only.', {
      name: person.name,
      action: 'Invitation drafted',
      date: 'Just now',
      status: 'Pending',
    })
  }
  function order(item: Order) {
    commit({ orders: [item, ...data.orders] }, 'Preview order saved. No payment taken.', {
      name: data.company,
      action: item.quantity + (item.quantity === 1 ? ' card requested' : ' cards requested'),
      date: 'Just now',
      status: 'Pending',
    })
  }
  function startOrder(type: 0 | 1 = 0) {
    setProduct(type)
    setPanel('order')
  }
  function inspect(person: Member) {
    setPanel(null)
    setMember(person)
  }
  function reset() {
    setData(sample)
    setPanel(null)
    setNotice('Preview reset.')
  }
  return {
    data,
    stats: summarize(data),
    savingLinks,
    saveProfileLinks,
    saveAppearance,
    commit,
    invite,
    order,
    reset,
    panel,
    setPanel,
    product,
    startOrder,
    member,
    setMember,
    inspect,
    notice,
    setNotice,
  }
}