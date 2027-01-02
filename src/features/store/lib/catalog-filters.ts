import { accessFor, canOrder } from './product-access'
import type { Product } from '../types'

/*
 * Pure helpers for browsing the catalogue: price, stock, filtering and sorting.
 * They only read product data — they never change prices, stock or the cart.
 */

export type ProductTypeFilter = 'all' | Product['type']
export type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'name'

export interface CatalogFilters {
  type: ProductTypeFilter
  minPrice: number | null
  maxPrice: number | null
  inStockOnly: boolean
  /** Lower-cased colour names. */
  colors: string[]
}

export const emptyFilters: CatalogFilters = {
  type: 'all',
  minPrice: null,
  maxPrice: null,
  inStockOnly: false,
  colors: [],
}

export const typeLabels: Record<Product['type'], string> = {
  standard: 'Ready-made',
  custom: 'Custom design',
}

export const sortLabels: Record<SortKey, string> = {
  featured: 'Featured',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
  name: 'Name: A to Z',
}

/** Lowest price a shopper can pay — the same figure the product card shows. */
export function lowestPrice(product: Product) {
  return product.type === 'standard' && product.colors?.length
    ? Math.min(...product.colors.map((c) => c.price))
    : product.basePrice
}

/** True when colours are priced differently, so the card says "From". */
export function hasPriceRange(product: Product) {
  return (
    product.type === 'standard' &&
    new Set((product.colors ?? []).map((c) => c.price)).size > 1
  )
}

/** Custom products are made to order, so they are always available. */
export function isAvailable(product: Product) {
  if (!canOrder(product)) return false
  if (product.type === 'custom') return true
  return (product.colors ?? []).some((c) => c.stockQty > 0)
}

export function matchesSearch(product: Product, query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [
    product.name,
    product.tagline,
    product.description,
    product.badge,
    ...(product.colors ?? []).map((c) => c.name),
  ].some((field) => field?.toLowerCase().includes(q))
}

export function matchesFilters(product: Product, f: CatalogFilters) {
  if (f.type !== 'all' && product.type !== f.type) return false
  if ((f.minPrice != null || f.maxPrice != null) && !canOrder(product)) return false
  const price = lowestPrice(product)
  if (f.minPrice != null && price < f.minPrice) return false
  if (f.maxPrice != null && price > f.maxPrice) return false
  if (f.inStockOnly && !isAvailable(product)) return false
  if (f.colors.length) {
    const names = (product.colors ?? []).map((c) => c.name.toLowerCase())
    if (!f.colors.some((c) => names.includes(c))) return false
  }
  return true
}

// Do not treat a quote or a locked item as a free product.
const priority = { retail: 0, business: 1, locked: 2 }
export function sortProducts(products: Product[], sort: SortKey) {
  return [...products].sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name)
    const rank = priority[accessFor(a)] - priority[accessFor(b)]
    if (rank || !canOrder(a)) return rank
    if (sort === 'price-asc') return lowestPrice(a) - lowestPrice(b)
    if (sort === 'price-desc') return lowestPrice(b) - lowestPrice(a)
    return 0
  })
}

export function browseProducts(
  products: Product[],
  query: string,
  filters: CatalogFilters,
  sort: SortKey,
) {
  return sortProducts(
    products.filter((p) => matchesSearch(p, query) && matchesFilters(p, filters)),
    sort,
  )
}

export interface ColorFacet {
  key: string
  name: string
  code: string
  count: number
}

/** Every colour in the catalogue, with how many products come in it. */
export function colorFacets(products: Product[]): ColorFacet[] {
  const facets = new Map<string, ColorFacet>()
  for (const p of products) {
    const seen = new Set<string>()
    for (const c of p.colors ?? []) {
      const key = c.name.trim().toLowerCase()
      if (!key || seen.has(key)) continue
      seen.add(key)
      const facet = facets.get(key)
      if (facet) facet.count++
      else facets.set(key, { key, name: c.name.trim(), code: c.code, count: 1 })
    }
  }
  return [...facets.values()].sort((a, b) => b.count - a.count)
}

export function typeCounts(products: Product[]) {
  const counts = { standard: 0, custom: 0 }
  for (const p of products) counts[p.type]++
  return counts
}

export function activeFilterCount(f: CatalogFilters) {
  return (
    (f.type !== 'all' ? 1 : 0) +
    (f.minPrice != null || f.maxPrice != null ? 1 : 0) +
    (f.inStockOnly ? 1 : 0) +
    f.colors.length
  )
}