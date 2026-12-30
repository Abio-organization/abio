import { useState } from 'react'
import { Info, TriangleAlert } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Action, Field, PageHeading, Surface, Modal } from '../components/BusinessUI'
import { localWorkspace, profileHost } from '../api/staff-links'
import type { BusinessProps } from '../hooks/use-business'

export function BusinessSettings({ business: b, onExit }: BusinessProps & { onExit: () => void }) {
  const [company, setCompany] = useState(b.data.company)
  const [industry, setIndustry] = useState(b.data.industry)
  const [domain, setDomain] = useState(b.data.subdomain)
  const [result, setResult] = useState('')
  const [confirm, setConfirm] = useState(false)
  const eligible = b.data.seats >= 50
  const valid = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(domain)
  return (
    <div className="mx-auto max-w-[880px]">
      <PageHeading title="Business settings" detail={null} />
      <Surface className="p-4 sm:p-5">
        <h2 className="text-[16px] font-semibold tracking-tight">Company information</h2>
        <form
          className="mt-4 grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (company.trim() && industry.trim())
              b.commit(
                { company: company.trim(), industry: industry.trim() },
                'Company information saved in this tab.',
              )
          }}
        >
          <Field
            label="Company name"
            maxLength={64}
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
          <Field
            label="Industry"
            maxLength={48}
            required
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
          />
          <Action
            type="submit"
            disabled={!company.trim() || !industry.trim()}
            className="max-sm:w-full sm:col-span-2 sm:justify-self-end"
          >
            Save Changes
          </Action>
        </form>
      </Surface>
      <Surface className="mt-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[16px] font-semibold tracking-tight">Subdomain</h2>
          <span className="rounded-full bg-primary/25 px-2.5 py-1 text-[11px] font-medium text-primary-foreground dark:text-primary">
            50+ staff
          </span>
        </div>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Configure your custom subdomain for staff access.
        </p>
        <form
          className="mt-4 flex flex-wrap items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!eligible || !valid) {
              setResult('Use letters, numbers and internal hyphens only.')
              return
            }
            b.commit({ subdomain: domain }, 'Subdomain format checked.')
            setResult(
              localWorkspace()
                ? 'Valid format. Open an active profile in Staff to test the address.'
                : 'Valid format. Availability and DNS verification require the business service.',
            )
          }}
        >
          <div className="flex min-w-0 grow basis-60">
            <Input
              aria-label="Subdomain"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={63}
              className="h-11 rounded-l-[9px] rounded-r-none border-black/5 bg-muted/55 px-3 sm:h-9 md:text-[13px] dark:border-white/10"
              value={domain}
              disabled={!eligible}
              onChange={(e) => {
                setDomain(e.target.value.toLowerCase())
                setResult('')
              }}
            />
            <span className="flex shrink-0 items-center rounded-r-[9px] bg-muted px-3 text-[13px] font-medium">
              .{profileHost()}
            </span>
          </div>
          <Action type="submit" disabled={!eligible} className="px-6 max-sm:w-full">
            Verify
          </Action>
        </form>
        <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          <span className="[overflow-wrap:anywhere]">
            Staff profile preview · {valid ? domain : b.data.subdomain}.{profileHost()}/
            {b.data.staff.find((m) => m.status === 'Active')?.handle ?? 'staff-name'}
          </span>
        </p>
        {result && (
          <p role="status" className="mt-2 text-sm">
            {result}
          </p>
        )}
      </Surface>
      <Surface className="mt-4 flex-row flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
            <TriangleAlert className="size-4 text-red-600 dark:text-red-400" />
            Danger zone
          </h2>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Return to My Abio and clear the preview. Your live plan stays the same.
          </p>
        </div>
        <Button
          variant="ghost"
          className="h-11 rounded-full bg-destructive/[0.07] px-4 text-[13px] text-red-700 hover:bg-destructive/15 hover:text-red-800 sm:h-8.5 dark:text-red-300"
          onClick={() => setConfirm(true)}
        >
          Downgrade Account
        </Button>
      </Surface>
      {confirm && (
        <Modal
          title="Leave business preview?"
          description="This clears sample changes in this tab and returns you to My Abio. It won’t change your actual subscription."
          close={() => setConfirm(false)}
        >
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="ghost" className="h-11" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="h-11 rounded-lg px-4"
              onClick={() => {
                b.reset()
                onExit()
              }}
            >
              Reset and leave
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}