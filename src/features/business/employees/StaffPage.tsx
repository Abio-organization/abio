import { Download, Plus } from 'lucide-react'
import { useState } from 'react'
import { Input } from '@/shared/components/ui/input'
import { downloadCsv } from '../api/download'
import type { Member, Workspace } from '../api/business-preview'
import { linksForProfile } from '../api/profile-links'
import { StaffProfileCard } from './StaffProfile'
import { localWorkspace, profileUrl } from '../api/staff-links'
import { departmentColors } from '../departments/departments'
import { Action, PageHeading, Portrait, Status, Surface, Modal } from '../components/BusinessUI'
import type { BusinessProps } from '../hooks/use-business'

function StaffLink({ workspace, person }: { workspace: Workspace; person: Member }) {
  const [open, setOpen] = useState(false)
  const href = profileUrl(workspace.subdomain, person.handle)
  const label = href.replace(/^https?:\/\//, '')
  // Only the local development server has the sample directory.
  if (person.status !== 'Active' || !href) {
    return <span className="text-muted-foreground">Unpublished</span>
  }
  if (!import.meta.env.DEV || !localWorkspace()) {
    return (
      <>
        <button
          type="button"
          title={label}
          className="min-h-11 w-full cursor-pointer truncate text-left text-blue-700 hover:underline focus-visible:outline-ring md:min-h-9 dark:text-blue-300"
          onClick={() => setOpen(true)}
        >
          {label}
        </button>
        {open && (
          <Modal
            title="Staff profile preview"
            description="Only visible links appear here."
            close={() => setOpen(false)}
          >
            <StaffProfileCard
              address={label}
              data={{
                appearance: workspace.appearance,
                company: workspace.company,
                name: person.name,
                department: person.department,
                links: linksForProfile(workspace.profileLinks, person.handle),
              }}
            />
          </Modal>
        )}
      </>
    )
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      className="inline-block max-w-full truncate align-middle text-blue-700 hover:underline focus-visible:outline-ring dark:text-blue-300"
    >
      {label}
    </a>
  )
}

export function StaffPage({ business: b }: BusinessProps) {
  const [filter, setFilter] = useState('')
  const staff = b.data.staff.filter((m) =>
    [m.name, m.email, m.department, m.card, m.status]
      .join(' ')
      .toLowerCase()
      .includes(filter.trim().toLowerCase()),
  )
  function download() {
    downloadCsv('staff', [
      ['Name', 'Email', 'Department', 'Profile', 'Card', 'Status'],
      ...staff.map((m) => [
        m.name,
        m.email,
        m.department,
        m.status === 'Active' ? profileUrl(b.data.subdomain, m.handle) : '',
        m.card,
        m.status,
      ]),
    ])
  }
  return (
    <>
      <PageHeading
        title="Staff management"
        detail={
          <>
            {b.stats.active} of {b.data.seats} seats active
            {b.stats.invited > 0 && ' · ' + b.stats.invited + ' invited'}
          </>
        }
      >
        <Action
          className="border-black/10 bg-card text-zinc-900 shadow-xs hover:opacity-75 dark:border-white/10 dark:bg-muted dark:text-foreground"
          onClick={download}
          disabled={!staff.length}
        >
          <Download />
          Download
        </Action>
        <Action onClick={() => b.setPanel('invite')}>
          <Plus />
          Add Staff
        </Action>
      </PageHeading>
      <Surface className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
          <span className="text-[13px] font-medium" aria-live="polite">
            {staff.length} {staff.length === 1 ? 'person' : 'people'}
          </span>
          <Input
            type="search"
            className="h-11 w-full rounded-[9px] border-black/5 bg-muted/50 px-3 sm:h-8 sm:w-52 md:text-[13px] dark:border-white/10"
            aria-label="Filter staff"
            placeholder="Filter staff"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <table className="block w-full table-fixed text-left text-[13px] md:table">
          <thead className="hidden bg-muted/40 text-xs text-muted-foreground md:table-header-group">
            <tr className="[&>th]:px-2 [&>th]:py-2.5 [&>th]:font-medium">
              <th className="w-[25%] pl-5!">Name</th>
              <th className="w-[24%]">Email</th>
              <th className="w-[16%]">Department</th>
              <th>Profile link</th>
              <th className="w-[118px] pr-5! text-right">Card</th>
            </tr>
          </thead>
          <tbody className="block md:table-row-group">
            {staff.map((m) => (
              <tr
                key={m.email}
                className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0 border-t border-black/[0.05] px-4 py-2.5 hover:bg-muted/30 md:table-row md:[&>td]:px-2 md:[&>td]:py-1.5 dark:border-white/10"
              >
                <td className="min-w-0 md:pl-5!">
                  <button
                    type="button"
                    onClick={() => b.inspect(m)}
                    className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 text-left text-sm font-medium tracking-tight hover:underline focus-visible:outline-ring md:min-h-9 md:text-[13px]"
                  >
                    <Portrait name={m.name} className={departmentColors[m.department]} />
                    <span className="truncate">{m.name}</span>
                  </button>
                </td>
                <td
                  className="col-span-2 row-start-2 -mt-1.5 md:mt-0 truncate text-muted-foreground max-md:pl-[38px]"
                  title={m.email}
                >
                  {m.email}
                </td>
                <td className="col-start-2 row-start-3 text-right md:text-left">
                  <span className="rounded-md bg-muted/60 px-2 py-1 text-xs">{m.department}</span>
                </td>
                <td className="min-w-0 truncate max-md:pl-[38px]">
                  <StaffLink workspace={b.data} person={m} />
                </td>
                <td className="col-start-2 row-start-1 text-right md:pr-5!">
                  <Status dot value={m.status === 'Invited' ? 'Invited' : m.card} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!staff.length && (
          <p className="p-8 text-center text-muted-foreground">No staff match your search.</p>
        )}
      </Surface>
    </>
  )
}

export function MemberDetails({ business: b }: BusinessProps) {
  const m = b.member
  if (!m) return null
  return (
    <Modal
      close={() => b.setMember(null)}
      title="Staff profile"
      description="Sample profile for this business workspace."
    >
      <div className="flex items-center gap-3">
        <Portrait name={m.name} className={departmentColors[m.department] + ' size-11 text-base'} />
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h3 className="text-base font-semibold">{m.name}</h3>
          <p>{m.email}</p>
        </div>
      </div>
      <dl className="divide-y divide-muted">
        {[
          ['Department', m.department],
          ['Profile', m.status],
          ['Physical card', m.card],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-3">
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className="text-right [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
        <div className="flex min-w-0 justify-between gap-4 py-3">
          <dt className="shrink-0 text-muted-foreground">Profile link</dt>
          <dd className="min-w-0 text-right [overflow-wrap:anywhere]">
            <StaffLink workspace={b.data} person={m} />
          </dd>
        </div>
      </dl>
    </Modal>
  )
}