import { useState } from 'react'
import { CalendarClock, LockKeyhole, Cake, UsersRound, ChartNoAxesColumn, Check } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/components/ui/button'
import { Switch } from '@/shared/components/ui/switch'
import { addons, naira, type AddonId } from '../api/business-preview'
import { Modal, PageHeading, Surface } from '../components/BusinessUI'
import { ProfileLinks } from '../components/ProfileLinks'
import type { BusinessProps } from '../hooks/use-business'

const icons = { attendance: CalendarClock, access: LockKeyhole, birthday: Cake }
const tones = {
  attendance: 'from-amber-400 to-orange-500 shadow-orange-500/20',
  access: 'from-blue-400 to-blue-600 shadow-blue-500/20',
  birthday: 'from-pink-400 to-chart-2 shadow-chart-2/20',
}
const filters = ['All', 'Enabled', 'Available'] as const
const upcoming = [
  {
    title: 'Team Directory',
    detail: 'Interactive org charts and detailed employee profiles.',
    Icon: UsersRound,
  },
  {
    title: 'Advanced Analytics',
    detail: 'Explore workplace trends and predictive models.',
    Icon: ChartNoAxesColumn,
  },
]
export function AddOns({ business: b }: BusinessProps) {
  const [filter, setFilter] = useState<(typeof filters)[number]>('All')
  const [selection, setSelection] = useState<AddonId | null>(null)
  const selected = addons.find((a) => a.id === selection)
  const monthly = b.stats.features.reduce((sum, item) => sum + item.fee, 0)
  const shown = addons.filter(
    (item) => filter === 'All' || b.data.enabled.includes(item.id) === (filter === 'Enabled'),
  )
  return (
    <>
      <PageHeading
        title="Add-ons"
        detail={
          <span aria-live="polite">
            {b.stats.features.length} enabled <span className="mx-1 text-muted-foreground/60">·</span>{' '}
            {naira(monthly)} per month
          </span>
        }
      >
        <div
          role="group"
          aria-label="Filter add-ons"
          className="inline-flex shrink-0 rounded-[10px] bg-black/[0.055] p-[3px] dark:bg-white/10"
        >
          {filters.map((choice) => (
            <Button
              key={choice}
              aria-pressed={filter === choice}
              variant="ghost"
              onClick={() => setFilter(choice)}
              className={cn(
                'h-10 rounded-[8px] px-3.5 text-xs font-medium text-muted-foreground hover:bg-transparent sm:h-7',
                filter === choice &&
                  'border-black/5 bg-card text-zinc-900 shadow-sm hover:bg-card dark:text-foreground',
              )}
            >
              {choice}
            </Button>
          ))}
        </div>
      </PageHeading>
      <section aria-label="Available add-ons" className="grid gap-3.5 md:grid-cols-3 lg:gap-4">
        {shown.map((item) => {
          const active = b.data.enabled.includes(item.id)
          const Icon = icons[item.id]
          return (
            <Surface key={item.id} className="px-4 py-3.5 md:p-5">
              <div className="flex items-center justify-between gap-x-2.5 md:flex-wrap">
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-[9px] md:size-10 md:rounded-[11px] bg-linear-to-b text-white shadow-sm ring-1 ring-black/5 ring-inset',
                    tones[item.id],
                  )}
                >
                  <Icon className="size-[18px] md:size-[21px]" strokeWidth={1.85} aria-hidden="true" />
                </span>
                <h2 className="mr-auto text-[14px] leading-5 font-semibold tracking-[-0.025em] md:order-last md:mt-3.5 md:w-full md:text-[16px]">
                  {item.name}
                </h2>
                {active ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-chart-4/10 px-2.5 py-1 text-[11px] leading-[14px] font-medium text-emerald-700 dark:text-emerald-300">
                    <Check size={12} strokeWidth={2.3} />
                    Enabled
                  </span>
                ) : (
                  <span className="rounded-full bg-muted/65 px-2.5 py-1 text-[11px] leading-[14px] font-medium text-muted-foreground">
                    Available
                  </span>
                )}
              </div>
              <p className="mt-2 md:mt-1 flex-1 text-[13px] leading-5 text-muted-foreground">
                {item.detail}
              </p>
              <div className="mt-2.5 md:mt-4 flex items-center justify-between gap-1 border-t border-black/[0.06] pt-2.5 md:pt-3 dark:border-white/10">
                <p className="text-xs text-muted-foreground">
                  <strong className="text-[14px] font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-foreground">
                    {naira(item.fee)}
                  </strong>{' '}
                  / mo
                </p>
                <Button
                  variant="ghost"
                  aria-label={(active ? 'Manage ' : 'Enable ') + item.name}
                  onClick={() => setSelection(item.id)}
                  className={cn(
                    'h-11 rounded-full px-4 text-xs font-semibold sm:h-8',
                    active
                      ? 'bg-muted/65 hover:bg-muted'
                      : 'bg-primary text-primary-foreground hover:bg-primary/85',
                  )}
                >
                  {active ? 'Manage' : 'Enable'}
                </Button>
              </div>
            </Surface>
          )
        })}
        {!shown.length && (
          <Surface className="col-span-full items-center justify-center gap-2 px-4 py-10">
            <p className="text-sm text-muted-foreground">
              {filter === 'Enabled' ? 'No add-ons enabled yet.' : 'Every add-on is enabled.'}
            </p>
            <Button variant="ghost" className="rounded-full text-[13px]" onClick={() => setFilter('All')}>
              Show all add-ons
            </Button>
          </Surface>
        )}
      </section>
      <ProfileLinks business={b} />
      <section className="mt-7 sm:mt-8" aria-label="Coming soon">
        <h2 className="mb-3 flex items-center gap-2 text-[17px] font-semibold tracking-[-0.025em]">
          Coming soon
        </h2>
        <div className="grid gap-3.5 md:grid-cols-2 lg:gap-4">
          {upcoming.map(({ title, detail, Icon }) => (
            <Surface key={title} className="flex-row items-start gap-3.5 p-[18px] sm:p-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-muted/70 text-muted-foreground">
                <Icon size={20} strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <h3 className="text-[14px] font-semibold tracking-[-0.02em]">{title}</h3>
                <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{detail}</p>
              </div>
              <span className="ml-auto hidden rounded-full bg-muted/60 px-2.5 py-1 text-[11px] text-muted-foreground xl:block">
                Planned
              </span>
            </Surface>
          ))}
        </div>
      </section>
      {selected && (
        <Modal
          title={selected.name}
          description="Changes update preview billing only. No subscription will be started."
          close={() => setSelection(null)}
        >
          <label className="flex items-center justify-between gap-2 rounded-xl bg-muted/50 p-4">
            <span>Enable for {naira(selected.fee)}/month</span>
            <Switch
              aria-label={'Enable ' + selected.name}
              className="h-6 w-10 data-[checked]:bg-chart-4"
              checked={b.data.enabled.includes(selected.id)}
              onCheckedChange={(on) => {
                const enabled = on
                  ? [...b.data.enabled, selected.id]
                  : b.data.enabled.filter((id) => id !== selected.id)
                b.commit({ enabled }, selected.name + (on ? ' enabled' : ' disabled'))
                setSelection(null)
              }}
            />
          </label>
          <p className="text-muted-foreground">{selected.detail}</p>
        </Modal>
      )}
    </>
  )
}