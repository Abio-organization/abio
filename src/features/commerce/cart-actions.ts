import type { QueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth-store'
import { itemKey, useCartStore } from '@/features/store/store/cart-store'
import type { CartItem } from '@/features/store/types'
import { requireRetail } from '@/features/store/lib/product-access'
import { commerce } from './api'
import { serverItemKey } from './cart-sync'

/*
 * Signed-in shoppers write straight to their server cart. Only guests keep a
 * local draft cart, which is merged into the server cart once after sign-in.
 *
 * Before this, signed-in adds were also stored as local drafts and merged on
 * the next cart or checkout load. A draft left in another tab (or added after
 * the cart page loaded) was then merged at checkout, so the order came out
 * larger than the cart the shopper had just reviewed (4 in the cart, 6 paid).
 */
const signedIn = () => Boolean(useAuthStore.getState().user?.id)

const refresh = (cache: QueryClient) =>
  cache.invalidateQueries({ queryKey: ['commerce'] })

/** Add to cart: adds `item.quantity` on top of what is already there. */
export async function addToCart(item: CartItem, cache: QueryClient) {
  requireRetail(item.productId)
  if (!signedIn()) {
    useCartStore.getState().addItem(item)
    return
  }
  await commerce.add(item)
  await refresh(cache)
}

/**
 * Buy now: makes this exact selection's line hold `item.quantity`, so pressing
 * Add to cart and then Buy now (or Buy now twice) never doubles it. Other
 * lines already in the cart are left alone and shown in the checkout summary.
 */
export async function setCartLine(item: CartItem, cache: QueryClient) {
  requireRetail(item.productId)
  const key = itemKey(item)
  if (!signedIn()) {
    const store = useCartStore.getState()
    if (store.items.some((i) => itemKey(i) === key))
      store.setQuantity(key, item.quantity)
    else store.addItem(item)
    return
  }
  const cart = await commerce.cart()
  const line = cart.items.find((i) => serverItemKey(i) === key)
  if (!line) await commerce.add(item)
  else if (line.quantity !== item.quantity)
    await commerce.update(line.id, item.quantity)
  await refresh(cache)
}
