import { useState } from 'react'
import { CreditCard, Puzzle, BriefcaseBusiness, FileText, Download } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { downloadCsv } from '../api/download'
import { methods, naira, invoices } from '../api/business-preview'
import { Action, Modal, PageHeading, Status, Surface } from '../components/BusinessUI'
import type { BusinessProps } from '../hooks/use-business'

export function Billing({ business: b }: BusinessProps) {
  const { data, stats } = b
  const method = methods[data.payment]
  const [editing, setEditing] = useState(false)
  const [index, setIndex] = useState(data.payment)
  const summary = 'flex items-center gap-2 text-[15px] font-semibold tracking-tight'
  const amount = stats.features.reduce((n, item) => n + item.fee, 0)
  return (
    <div className="mx-auto max-w-[960px] text-[13px]">
      <PageHeading title="Billing & subscription" detail="Manage your plan, add-ons and payment method." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Surface className="flex-wrap items-center justify-between gap-3.5 p-4 sm:flex-row sm:p-5 max-sm:items-start md:col-span-2">
          <div>
            <h2 className={summary}>Current plan</h2>
            <p className="mt-2 flex items-center gap-2 text-base font-semibold tracking-tight">
              <BriefcaseBusiness className="size-[18px] shrink-0 text-amber-600 dark:text-primary" />{' '}
              Business Plan ({data.seats} Staff)
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">Annual billing · Renews Jul 15, 2027</p>
          </div>
          <div className="sm:text-right">
            <p className="text-[24px] font-semibold tracking-tight tabular-nums">{naira(data.annual)}</p>
            <p className="text-[13px] text-muted-foreground">{naira(data.annual / 12)}/month</p>
          </div>
        </Surface>
        <Surface className="p-4 sm:p-5">
          <h2 className={summary}>
            <Puzzle className="size-4 text-muted-foreground" />
            Add-on charges
          </h2>
          <div className="mt-4 grid flex-1 content-center gap-3">
            {stats.features.map((a) => (
              <div key={a.id} className="flex flex-wrap justify-between gap-1 text-[13px]">
                <span>{a.name}</span>
                <span className="font-medium">{naira(a.fee)}/month</span>
              </div>
            ))}
            {!amount && <p className="text-muted-foreground">No add-ons enabled.</p>}
          </div>
        </Surface>
        <Surface className="justify-between gap-3.5 p-4 sm:p-5">
          <h2 className={summary}>
            <CreditCard className="size-4 text-muted-foreground" /> Payment method
          </h2>
          <div className="flex flex-wrap items-center gap-2.5 rounded-xl bg-muted/50 p-3">
            <span className="rounded bg-zinc-900 px-3 py-2 text-xs font-semibold text-white">
              {method.label}
            </span>
            <div className="mr-auto text-[13px]">
              {method.bank} •••• {method.last}
              <p className="mt-1 text-xs text-muted-foreground">Expires {method.expires}</p>
            </div>
            <Button
              variant="outline"
              className="h-11 rounded-full border-black/5 bg-card px-3 text-xs sm:h-8 dark:border-white/10"
              onClick={() => {
                setIndex(data.payment)
                setEditing(true)
              }}
            >
              Update
            </Button>
          </div>
        </Surface>
        <Surface className="overflow-hidden md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-x-3 py-3 pl-5 pr-3">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
              <FileText className="size-4 text-muted-foreground" />
              Invoice history
            </h2>
            <Button
              variant="ghost"
              className="h-11 rounded-full text-xs sm:h-8"
              onClick={() =>
                downloadCsv('preview-invoices', [
                  ['Date', 'Description', 'Amount (NGN)', 'Status'],
                  ...invoices.map((i) => [i.date, i.description, i.amount, i.status]),
                ])
              }
            >
              <Download />
              Download All
            </Button>
          </div>
          <table className="block w-full text-left text-[13px] sm:table">
            <thead className="hidden bg-muted/40 text-xs text-muted-foreground sm:table-header-group">
              <tr>
                {['Date', 'Description', 'Amount', 'Status'].map((text) => (
                  <th key={text} className="px-3 py-2.5 font-medium first:pl-5 last:pr-5 last:text-right">
                    {text}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="block sm:table-row-group">
              {invoices.map((i) => (
                <tr
                  key={i.date}
                  className="grid grid-cols-2 gap-2 px-5 py-4 max-sm:border-t max-sm:border-muted sm:table-row sm:[&>td]:px-3 sm:[&>td]:py-3"
                >
                  <td className="sm:pl-5!">{i.date}</td>
                  <td className="col-span-2 text-muted-foreground">{i.description}</td>
                  <td>{naira(i.amount)}</td>
                  <td className="col-start-2 row-start-1 text-right sm:pr-5!">
                    <Status value={i.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Surface>
      </div>
      {editing && (
        <Modal
          close={() => setEditing(false)}
          title="Payment method"
          description="Choose a sample card. This changes the preview only."
        >
          {methods.map((m, i) => (
            <Button
              key={m.last}
              variant={i === index ? 'default' : 'outline'}
              className="h-11 justify-between rounded-xl px-4 text-[13px]"
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              {m.bank}
              <span>•••• {m.last}</span>
            </Button>
          ))}
          <Action
            onClick={() => {
              b.commit({ payment: index }, 'Preview payment method updated.')
              setEditing(false)
            }}
          >
            Update preview
          </Action>
        </Modal>
      )}
    </div>
  )
}