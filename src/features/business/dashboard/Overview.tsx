import {
  ChartColumn,
  ChevronRight,
  ClipboardClock,
  CreditCard,
  ArrowUpRight,
  Puzzle,
  Users,
  WalletCards,
  Wifi,
} from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'
import { PageHeading, Portrait, Status, Surface } from '../components/BusinessUI'
import type { BusinessProps } from '../hooks/use-business'
import { addons, type View } from '../api/business-preview'

export function ActivityTable({ business: b, all = false }: BusinessProps & { all?: boolean }) {
  const rows = all ? b.data.activity : b.data.activity.slice(0, 5)
  return (
    <table className="block w-full table-fixed text-left text-[13px] sm:table">
      <thead className="hidden bg-muted/40 text-xs text-muted-foreground sm:table-header-group">
        <tr className="[&>th]:px-2 [&>th]:py-2.5 [&>th]:font-medium">
          <th className="w-[32%] pl-5!">Staff member</th>
          <th className="w-[28%]">Action</th>
          <th>Time</th>
          <th className="w-[21%] pr-5! text-right">Status</th>
        </tr>
      </thead>
      <tbody className="block divide-y divide-black/[0.055] sm:table-row-group dark:divide-white/10">
        {rows.map((a, i) => (
          <tr
            key={a.name + i}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1.5 px-4 py-3 max-sm:first:border-t max-sm:first:border-muted sm:table-row sm:[&>td]:px-2 sm:[&>td]:py-3.5"
          >
            <td className="min-w-0 sm:pl-5!">
              <div className="flex items-center gap-2.5 font-medium">
                <Portrait name={a.name} src={a.avatar} />
                <span className="min-w-0 [overflow-wrap:anywhere]">{a.name}</span>
              </div>
            </td>
            <td className="max-sm:pl-[38px] max-sm:text-xs max-sm:text-muted-foreground">{a.action}</td>
            <td className="text-muted-foreground max-sm:text-right max-sm:text-xs">{a.date}</td>
            <td className="col-start-2 row-start-1 text-right sm:pr-5!">
              <Status dot value={a.status} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function DistributionTile({ business: b }: BusinessProps) {
  const delivered = b.data.staff.filter((member) => member.card === 'Delivered').length
  return (
    <button
      type="button"
      onClick={() => b.setPanel('reports')}
      className="group relative isolate flex min-h-32 cursor-pointer flex-col items-start justify-center overflow-hidden rounded-2xl bg-linear-to-br from-zinc-700 to-black p-5 text-left text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span className="text-[15px] font-semibold tracking-tight">Staff distribution</span>
      <span className="mt-1 text-xs text-white/75">{delivered} staff with cards</span>
      <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-primary">
        View report <ArrowUpRight size={14} />
      </span>
      <span
        aria-hidden="true"
        className="absolute top-1/2 -right-[5%] -z-10 aspect-[1.6] w-[40%] max-w-40 -translate-y-1/2 motion-safe:transition-transform motion-safe:group-hover:-translate-x-2"
      >
        <span className="absolute inset-0 -translate-y-[22%] -rotate-[22deg] rounded-[10%] border border-white/40 bg-linear-to-br from-primary to-amber-600 shadow-md" />
        <span className="absolute inset-0 -rotate-[7deg] rounded-[10%] border border-white/25 bg-linear-to-br from-zinc-500 via-zinc-800 to-black shadow-lg">
          <Wifi className="absolute top-[12%] left-[8%] size-[19%] rotate-90" />
          <span className="absolute right-[20%] bottom-[10%] border border-white/60 px-1 text-[10px] leading-tight">
            A
          </span>
        </span>
      </span>
    </button>
  )
}

export function Overview({ business: b, go }: BusinessProps & { go: (view: View) => void }) {
  const { active, ordered, pending, features } = b.stats
  const { seats } = b.data
  const metrics = [
    {
      label: 'Active staff',
      value: active,
      detail: 'of ' + seats + ' seats',
      Icon: Users,
      tone: 'text-amber-500',
      ratio: active / seats,
    },
    {
      label: 'Cards ordered',
      value: ordered,
      detail: ordered - pending + ' delivered',
      Icon: CreditCard,
      tone: 'text-emerald-500',
      ratio: ordered ? (ordered - pending) / ordered : 0,
    },
    {
      label: 'Cards pending',
      value: pending,
      detail: pending ? 'Awaiting delivery' : 'None pending',
      Icon: ClipboardClock,
      tone: 'text-orange-500',
      ratio: ordered ? pending / ordered : 0,
    },
    {
      label: 'Add-ons enabled',
      value: features.length,
      detail: 'of ' + addons.length + ' add-ons',
      Icon: Puzzle,
      tone: 'text-chart-2',
      ratio: features.length / addons.length,
    },
  ]
  const actions = [
    { name: 'Order Cards', Icon: CreditCard, click: () => b.startOrder() },
    { name: 'View Reports', Icon: ChartColumn, click: () => b.setPanel('reports') },
    { name: 'Manage Billing', Icon: WalletCards, click: () => go('billing') },
  ]
  return (
    <>
      <PageHeading
        title="Overview"
        detail={<span className="block [overflow-wrap:anywhere]">{b.data.company} · Business plan</span>}
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:gap-4">
        {metrics.map(({ label, value, detail, Icon, tone, ratio }) => (
          <Surface key={label} className="p-3.5 sm:p-4 xl:p-5">
            <h2 className="text-[13px] font-medium tracking-tight text-muted-foreground">{label}</h2>
            <div className="mt-2 flex items-center justify-between gap-1">
              <p className="text-[27px] leading-tight font-semibold tracking-[-0.04em] tabular-nums xl:text-[31px]">
                {value}
              </p>
              <span
                aria-hidden="true"
                className={cn('relative grid size-8 shrink-0 place-items-center xl:size-10', tone)}
              >
                <svg
                  viewBox="0 0 40 40"
                  className="absolute inset-0 size-full -rotate-90 fill-none stroke-current"
                  strokeWidth="3.5"
                >
                  <circle cx="20" cy="20" r="18" className="opacity-15" />
                  {ratio > 0 && (
                    <circle
                      cx="20"
                      cy="20"
                      r="18"
                      pathLength="100"
                      strokeDasharray="100"
                      strokeDashoffset={100 - ratio * 100}
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                <Icon className="size-3.5 xl:size-4" />
              </span>
            </div>
            <span className="mt-1 text-xs text-muted-foreground">{detail}</span>
          </Surface>
        ))}
      </div>
      <div className="mt-4 grid gap-4 min-[72rem]:grid-cols-[minmax(0,2.1fr)_minmax(285px,1fr)]">
        <Surface className="overflow-hidden">
          <div className="flex items-center justify-between gap-2 py-3 pr-3 pl-4 sm:pl-5">
            <h2 className="text-[16px] font-semibold tracking-tight">Recent activity</h2>
            <Button
              variant="ghost"
              className="gap-1 rounded-full px-2.5 text-xs font-medium text-muted-foreground sm:h-8"
              onClick={() => b.setPanel('activity')}
            >
              View All <ChevronRight className="size-3.5" />
            </Button>
          </div>
          <ActivityTable business={b} />
        </Surface>
        <div className="grid min-w-0 gap-4 md:grid-cols-2 min-[72rem]:grid-cols-1">
          <Surface className="px-2.5 pt-4 pb-2.5">
            <h2 className="mb-2 px-2.5 text-[16px] font-semibold tracking-tight">Quick actions</h2>
            {actions.map(({ name, Icon, click }) => (
              <Button
                key={name}
                variant="ghost"
                className="min-h-12 w-full flex-1 justify-start gap-3 rounded-[10px] px-2.5 text-[13px] font-medium hover:bg-muted/60"
                onClick={click}
              >
                <span className="grid size-7 place-items-center rounded-lg bg-muted/65">
                  <Icon className="size-4" strokeWidth={1.7} />
                </span>
                {name}
                <ChevronRight className="ml-auto size-4 text-muted-foreground/70" />
              </Button>
            ))}
          </Surface>
          <DistributionTile business={b} />
        </div>
      </div>
    </>
  )
}