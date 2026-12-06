export type DeliveryZone = 'lagos' | 'outside_lagos'

/** Must match OUTSIDE_LAGOS_DELIVERY_FEE_KOBO in Abio-Backend astore.commerce.ts. */
export const OUTSIDE_LAGOS_FEE_KOBO = 500000

export const DELIVERY_SUMMARY = 'Free delivery in Lagos · ₦5,000 elsewhere in Nigeria'

export const NIGERIAN_STATES = [
  'Lagos',
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT Abuja',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
] as const

export const zoneForState = (state: string): DeliveryZone =>
  state === 'Lagos' ? 'lagos' : 'outside_lagos'

export const deliveryFeeKobo = (zone: DeliveryZone) =>
  zone === 'lagos' ? 0 : OUTSIDE_LAGOS_FEE_KOBO

/** Nigerian numbers: 0803…, 803…, 234803… or +234 803…; spaces, dashes and brackets are ignored. */
export const isValidPhone = (phone: string) =>
  /^(\+?234|0)?[1-9][0-9]{7,9}$/.test(phone.replace(/[\s()-]/g, ''))

/**
 * Until the backend stores these fields separately (Phase 2), everything is
 * packed into the existing shippingAddress text (max 500 chars on the API).
 */
export function buildShippingAddress(d: {
  name: string
  phone: string
  state: string
  city: string
  address: string
  notes: string
}) {
  const lines = [
    `${d.name.trim()} · ${d.phone.trim()}`,
    `${d.address.trim()}, ${d.city.trim()}, ${d.state}`,
  ]
  if (d.notes.trim()) lines.push(`Notes: ${d.notes.trim()}`)
  return lines.join('\n').slice(0, 500)
}
