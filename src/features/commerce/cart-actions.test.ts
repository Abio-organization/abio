import { QueryClient } from '@tanstack/react-query'
import { beforeEach, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/features/auth/store/auth-store'
import { useCartStore } from '@/features/store/store/cart-store'
import { commerce, type ServerCart } from './api'
import { addToCart, setCartLine } from './cart-actions'

const item = { productId: 'p1', variantId: 'v1', colorName: 'Black', quantity: 2 }
let qty = 0
const cart = (): ServerCart => ({
  id: 'cart',
  itemCount: qty,
  subtotalKobo: qty * 100,
  items: qty
    ? [{ id: 'c1', quantity: qty, unitPriceKobo: 100, lineTotalKobo: qty * 100, customUsername: null, preferredColor: null, instructions: null, artworkUrl: null, product: { id: 'p1', name: 'Card', type: 'standard', active: true }, variant: { id: 'v1', colorName: 'Black', colorHex: null, stockQty: 10, active: true, imageUrls: [] } }]
    : [],
})
const cache = new QueryClient()

beforeEach(() => {
  qty = 0
  vi.restoreAllMocks()
  useCartStore.setState({ items: [] })
  vi.spyOn(commerce, 'cart').mockImplementation(async () => cart())
  vi.spyOn(commerce, 'add').mockImplementation(async (i) => { qty += i.quantity; return cart() })
  vi.spyOn(commerce, 'update').mockImplementation(async (_, q) => { qty = q; return cart() })
})

it('signed in: Add to cart then Buy now leaves the chosen quantity, not double', async () => {
  useAuthStore.setState({ user: { id: 'u1' } as never })
  await addToCart(item, cache)
  await setCartLine(item, cache)
  await setCartLine(item, cache)
  expect(qty).toBe(2)
  expect(useCartStore.getState().items).toEqual([])
})

it('guest: Buy now after Add to cart keeps one line at the chosen quantity', async () => {
  useAuthStore.setState({ user: null } as never)
  await addToCart(item, cache)
  await setCartLine(item, cache)
  expect(useCartStore.getState().items).toEqual([item])
  expect(commerce.add).not.toHaveBeenCalled()
})
