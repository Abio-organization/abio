import { useState } from 'react'
import { ListFilter, Plus, Wifi } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'
import { cardTypes, price, type Order } from '../api/business-preview'
import { Action, Choice, Field, Modal, PageHeading, Status, Surface } from '../components/BusinessUI'
import type { BusinessProps } from '../hooks/use-business'

const finishes: Record<string, string> = {
  Black: 'bg-black',
  Navy: 'bg-slate-800',
  White: 'bg-white',
  Gold: 'bg-primary',
  Silver: 'bg-zinc-300',
  Walnut: 'bg-secondary',
}

function ProductArt({ premium }: { premium: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative grid h-[120px] place-items-center overflow-hidden',
        premium
          ? 'bg-linear-to-br from-primary-foreground via-accent to-secondary'
          : 'bg-linear-to-br from-black via-zinc-800 to-black',
      )}
    >
      {premium ? (
        <div className="relative aspect-[1.6] w-[140px] -rotate-6 rounded-[7%] border border-primary/60 bg-linear-to-br from-primary-foreground via-primary to-primary-foreground shadow-xl">
          <Wifi className="absolute top-[12%] left-[7%] size-[18%] rotate-90 text-primary-foreground/70" />
          <span className="absolute right-[8%] bottom-[10%] border border-primary-foreground/50 px-1 text-xs font-medium text-primary-foreground/80">
            A
          </span>
        </div>
      ) : (
        <img
          alt=""
          src="/images/Apcard 5 white 1.png"
          className="absolute w-56 rotate-12 -skew-x-12 scale-y-[0.7] brightness-85 drop-shadow-xl"
        />
      )}
    </div>
  )
}
export function CardOrders({ business: b }: BusinessProps) {
  const [filters, setFilters] = useState(false)
  const [status, setStatus] = useState('All')
  const [selected, setSelected] = useState<Order | null>(null)
  const orders = b.data.orders.filter((o) => status === 'All' || o.status === status)
  return (
    <>
      <PageHeading title="Card orders" detail="Track deliveries and order cards for your team.">
        <Action onClick={() => b.startOrder()}>
          <Plus />
          New Order
        </Action>
      </PageHeading>
      <Surface className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 py-2 pl-5 pr-3 sm:py-2.5">
          <h2 className="text-[16px] font-semibold tracking-tight">Order history</h2>
          <Button
            aria-label="Filter orders"
            aria-expanded={filters}
            variant="ghost"
            className="size-11 rounded-full sm:size-8"
            onClick={() => setFilters(!filters)}
          >
            {status !== 'All' && status}
            <ListFilter className="size-5" />
          </Button>
        </div>
        {filters && (
          <div className="flex flex-wrap gap-2 px-5 pb-4 sm:px-7">
            {['All', 'Delivered', 'In Transit', 'Pending'].map((s) => (
              <Button
                key={s}
                variant={s === status ? 'default' : 'outline'}
                aria-pressed={s === status}
                className="h-11 rounded-full px-3 sm:h-8 text-xs"
                onClick={() => setStatus(s)}
              >
                {s}
              </Button>
            ))}
          </div>
        )}
        <table className="block w-full text-left text-[12px] min-[75rem]:text-[13px] md:table">
          <thead className="hidden bg-muted/40 text-xs text-muted-foreground md:table-header-group">
            <tr>
              {['Order ID', 'Card type', 'Quantity', 'Unit price', 'Total', 'Status', 'Ordered'].map(
                (label) => (
                  <th key={label} className="px-2 py-2.5 font-medium first:pl-5 last:pr-5">
                    {label}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="block divide-y divide-muted md:table-row-group">
            {orders.map((o) => {
              const card = cardTypes[o.type]
              return (
                <tr
                  key={o.id}
                  className="grid grid-cols-2 items-center gap-x-3 gap-y-2 px-4 py-3 max-md:border-t max-md:border-muted md:table-row md:[&>td]:px-2 md:[&>td]:py-2"
                >
                  <td className="md:pl-5!">
                    <button
                      onClick={() => setSelected(o)}
                      className="min-h-11 cursor-pointer text-left text-blue-700 md:min-h-9 hover:underline focus-visible:outline-ring dark:text-blue-300"
                    >
                      #{o.id}
                    </button>
                  </td>
                  <td className="col-span-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'h-4 w-6 shrink-0 rounded border border-muted/40',
                          finishes[o.finish],
                        )}
                      />
                      <span>
                        {card.name} {o.type === 0 ? 'Custom' : o.finish === 'Walnut' ? 'Wood' : 'Metal'}{' '}
                        <span className="text-muted-foreground">{o.finish}</span>
                      </span>
                    </div>
                  </td>
                  <td>
                    {o.quantity} {o.quantity === 1 ? 'unit' : 'units'}
                  </td>
                  <td className="max-md:text-right">
                    {price(card.price)}
                    <span className="md:hidden"> each</span>
                  </td>
                  <td className="text-right font-semibold max-md:col-start-2 max-md:row-start-4 md:text-left">
                    {price(card.price * o.quantity)}
                  </td>
                  <td className="col-start-2 row-start-1 max-md:text-right">
                    <Status value={o.status} dot />
                  </td>
                  <td className="text-muted-foreground md:pr-5!">{o.date}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {orders.length === 0 && (
          <p className="p-8 text-center text-muted-foreground">No orders match this filter.</p>
        )}
      </Surface>
      <h2 className="mt-5 mb-3 text-[16px] font-semibold tracking-tight">Available cards</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {cardTypes.map((card, i) => (
          <Surface className="overflow-hidden rounded-2xl" key={card.name}>
            <ProductArt premium={i === 1} />
            <div className="flex flex-1 flex-col p-4 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex flex-wrap items-center gap-2 text-[15px] font-semibold tracking-tight">
                  {card.name}
                  {i === 0 ? (
                    ' (Plastic)'
                  ) : (
                    <span className="rounded-full bg-primary/15 px-2 py-1 text-[11px] font-semibold tracking-normal text-amber-800 uppercase dark:text-primary">
                      {card.material}
                    </span>
                  )}
                </h3>
                <span className="text-xs text-muted-foreground">${card.price} / unit</span>
              </div>
              <p className="mt-1.5 mb-3 flex-1 text-[13px] leading-5 text-muted-foreground">
                {card.description}
              </p>
              <Button
                variant="outline"
                className="h-11 self-start rounded-full border-transparent bg-muted/70 px-4 text-xs font-semibold sm:h-8 dark:bg-muted"
                onClick={() => b.startOrder(i === 0 ? 0 : 1)}
              >
                Configure &amp; Order
              </Button>
            </div>
          </Surface>
        ))}
      </div>
      {selected && (
        <Modal
          title={'#' + selected.id}
          close={() => setSelected(null)}
          description={'Preview order · ' + selected.date}
        >
          <Status value={selected.status} dot />
          <div className="text-base">
            {cardTypes[selected.type].name} · {selected.finish}
          </div>
          <p>
            {selected.quantity} × {price(cardTypes[selected.type].price)}
          </p>
          <p className="border-t pt-4 text-lg font-semibold">
            Total {price(cardTypes[selected.type].price * selected.quantity)}
          </p>
        </Modal>
      )}
    </>
  )
}

export function OrderForm({ business: b }: BusinessProps) {
  const [type, setType] = useState(b.product)
  const card = cardTypes[type]
  const [finish, setFinish] = useState<string>(card.finishes[0])
  const [quantity, setQuantity] = useState('1')
  const count = Number(quantity)
  const valid = Number.isInteger(count) && count >= 1 && count <= 999
  return (
    <Modal
      title="New Order"
      close={() => b.setPanel(null)}
      description="Preview a card order. No charge or delivery will be made."
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          const now = new Date()
          const prefix = 'ORD-' + now.getFullYear() + '-'
          const last = b.data.orders.reduce(
            (max, order) =>
              order.id.startsWith(prefix) ? Math.max(max, Number(order.id.slice(prefix.length))) : max,
            0,
          )
          b.order({
            type,
            finish,
            quantity: count,
            id: prefix + String(last + 1).padStart(4, '0'),
            status: 'Pending',
            date: now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
          })
        }}
      >
        <Choice
          label="Card type"
          items={cardTypes.map((c) => c.name)}
          value={card.name}
          onChange={(v) => {
            const next = v === cardTypes[0].name ? 0 : 1
            setType(next)
            setFinish(cardTypes[next].finishes[0])
          }}
        />
        <Choice label="Finish" items={card.finishes} value={finish} onChange={setFinish} />
        <Field
          label="Quantity"
          type="number"
          min={1}
          max={999}
          required
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
        <p className="flex justify-between rounded-xl bg-muted/60 p-4">
          Total <strong>{valid ? price(card.price * count) : '—'}</strong>
        </p>
        <Action type="submit" disabled={!valid}>
          Save preview order
        </Action>
      </form>
    </Modal>
  )
}