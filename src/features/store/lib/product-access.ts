/** Storefront rules only. The catalogue still owns photos, variants, stock and prices. */
export type Access = 'retail' | 'business' | 'locked'
type Identity = { id: string; name?: string; slug?: string }

// Change access to 'retail' to release a product. IDs cover existing carts,
// which don't always have a slug. Slugs also work when the catalogue is reseeded.
const rules: { slug: string; id: string; access: Access }[] = [
  { slug: 'aw-card',    id: '4299a911-cd97-429c-a2bf-143f14a13773', access: 'locked' },
  { slug: 'am-card',    id: '7e0b0455-99c6-485d-8a7b-486099309709', access: 'locked' },
  { slug: 'ap-card-7',  id: 'a16f96ee-8c05-4a37-bb44-30f4d62904a8', access: 'locked' },
  { slug: 'a-tap-band', id: 'cdfcda91-0da4-4675-a414-ea63cea9b144', access: 'locked' },
  { slug: 'a-key-fob',  id: '95a6a061-b701-4fe2-be8a-7e23a297358e', access: 'locked' },
  { slug: 'a-stand',    id: '265b4722-f637-497e-bbd5-44ce817be127', access: 'locked' },
  { slug: 'ap-card-6',  id: '9ae9f672-2246-473f-bcc0-9aa7fa9cadc3', access: 'business' },
  { slug: 'ap-card-6-2',id: 'b3884360-7ab1-43c4-902e-3cd7bb96088a', access: 'business' }, // AP Card 6+
]

export function accessFor(product: Identity): Access {
  const name = product.name?.trim().toLowerCase().replace(/\s+/g, '-')
  const rule = rules.find(r => r.id === product.id)
    ?? rules.find(r => r.slug === product.slug || r.slug === name || (r.slug === 'ap-card-6-2' && name === 'ap-card-6+'))
  return rule?.access ?? 'retail'
}

export const canOrder = (product: Identity) => accessFor(product) === 'retail'

export function restriction(product: Identity) {
  switch (accessFor(product)) {
    case 'locked': return 'Locked'
    case 'business': return 'Business only'
    default: return null
  }
}

export function requireRetail(productId: string) {
  const status = restriction({ id: productId })
  if (status) throw new Error(status + '. Remove the saved selection before continuing.')
}
