import { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Eye,
  Link2,
  Trash2,
  UsersRound,
  UserRound,
} from 'lucide-react'
import { AddLinkDialog } from '@/features/profile/components/AddLinkDialog'
import { getPlatformIcon } from '@/shared/components/PlatformIcon'
import { Button } from '@/shared/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { Switch } from '@/shared/components/ui/switch'
import { toast } from '@/shared/lib/toast'
import { linksForProfile, type ProfileLink } from '../api/profile-links'
import { localWorkspace, profileUrl } from '../api/staff-links'
import type { Member } from '../api/business-preview'
import type { BusinessProps } from '../hooks/use-business'
import { StaffProfileCard } from '../employees/StaffProfile'
import { Action, Modal, Surface } from './BusinessUI'

export function AudienceSelect({
  people,
  value,
  onSelect,
  preview = false,
}: {
  people: Member[]
  value: string | null
  onSelect: (handle: string | null) => void
  preview?: boolean
}) {
  const current = people.find((m) => m.handle === value)
  return (
    <Select
      value={value ?? '*'}
      onValueChange={(key) => {
        if (key) onSelect(key === '*' ? null : key)
      }}
    >
      <SelectTrigger
        aria-label={preview ? 'Preview staff member' : 'Show links on'}
        className="min-h-11 w-full min-w-0 rounded-[10px] border-black/10 px-3 text-[13px] font-medium sm:min-h-8.5 dark:border-white/15"
      >
        <SelectValue className="min-w-0">
          {current ? <UserRound /> : <UsersRound />}
          <span className="truncate">{current?.name ?? 'All staff'}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        align="start"
        alignItemWithTrigger={false}
        className="max-h-[min(320px,50dvh)] min-w-52 rounded-xl"
      >
        {!preview && (
          <SelectItem value="*" className="min-h-10 text-[13px]">
            All staff
          </SelectItem>
        )}
        {people.map((m) => (
          <SelectItem value={m.handle} key={m.handle} className="min-h-10 text-[13px]">
            {m.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function ProfileLinks({ business: b }: BusinessProps) {
  const { data, savingLinks, saveProfileLinks } = b
  const [target, setTarget] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [remove, setRemove] = useState<ProfileLink | null>(null)
  const active = data.staff.filter((person) => person.status === 'Active')
  const member = active.find((m) => m.handle === target)
  const person = active.find((m) => m.handle === preview)
  const audience = member ? member.name + '’s profile' : 'all active staff profiles'
  const scoped = data.profileLinks.filter((link) => link.handle === target)
  const shared = data.profileLinks.filter((l) => l.handle === null && l.isVisible).length
  const visible = scoped.filter((l) => l.isVisible).length
  const profile = person ? profileUrl(data.subdomain, person.handle) : ''
  const dialog = { audience, disabled: savingLinks || !active.length || (!!target && !member) }

  async function change(next: ProfileLink[]) {
    try {
      await saveProfileLinks(next)
      return true
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update staff links.')
      return false
    }
  }
  function move(index: number, by: number) {
    const sorted = [...data.profileLinks]
    const from = sorted.indexOf(scoped[index])
    const to = sorted.indexOf(scoped[index + by])
    if (from < 0 || to < 0) return
    sorted[from] = scoped[index + by]
    sorted[to] = scoped[index]
    void change(sorted)
  }
  return (
    <section aria-labelledby="staff-links-heading" className="mt-5">
      <Surface className="px-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden size-10 shrink-0 place-items-center rounded-[11px] bg-primary/30 text-primary-foreground sm:grid dark:bg-primary">
              <Link2 className="size-5 -rotate-45" />
            </span>
            <div>
              <h2 id="staff-links-heading" className="text-[16px] font-semibold tracking-tight">
                Staff profile links
              </h2>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {scoped.length
                  ? visible + ' of ' + scoped.length + ' visible on ' + audience + '.'
                  : 'Add links to ' + audience + '.'}
                {member && shared > 0 && (
                  <span className="block text-xs">
                    Also showing {shared} shared {shared === 1 ? 'link' : 'links'}.
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 md:w-auto">
            <div className="w-full min-w-0 sm:w-44">
              <AudienceSelect people={active} value={target} onSelect={setTarget} />
            </div>
            <Button
              variant="ghost"
              disabled={!active.length}
              aria-label="Preview profile"
              className="h-11 grow gap-1.5 rounded-full bg-muted/65 px-3 text-[13px] sm:h-8.5 sm:grow-0"
              onClick={() => setPreview(member?.handle ?? active[0]?.handle ?? null)}
            >
              <Eye className="size-4" />
              Preview
            </Button>
            <AddLinkDialog
              staff={{
                ...dialog,
                save: (draft) =>
                  saveProfileLinks([
                    ...data.profileLinks,
                    { ...draft, id: crypto.randomUUID(), handle: target },
                  ]),
              }}
            />
          </div>
        </div>
        {!!scoped.length && (
          <ul
            aria-label="Saved staff links"
            className="divide-y divide-black/5 border-t border-black/5 dark:divide-white/10 dark:border-white/10"
          >
            {scoped.map((item, index) => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <div className="flex min-w-0 flex-1 basis-48 items-center gap-3 max-sm:basis-full">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted/60 text-lg">
                    {getPlatformIcon(item.platform)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium">{item.title}</p>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={item.url}
                      className="block truncate text-xs text-muted-foreground hover:underline"
                    >
                      {item.url}
                    </a>
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-0.5">
                  {scoped.length > 1 && (
                    <>
                      <Button
                        variant="ghost"
                        className="size-10 rounded-full text-muted-foreground sm:size-8"
                        aria-label={'Move ' + item.title + ' up'}
                        disabled={!index || savingLinks}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        variant="ghost"
                        className="size-10 rounded-full text-muted-foreground sm:size-8"
                        aria-label={'Move ' + item.title + ' down'}
                        disabled={index === scoped.length - 1 || savingLinks}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown />
                      </Button>
                    </>
                  )}
                  <label className="mx-1 flex min-h-11 cursor-pointer items-center gap-2 px-1 text-xs text-muted-foreground">
                    {item.isVisible ? 'Visible' : 'Hidden'}
                    <Switch
                      aria-label={'Show ' + item.title}
                      checked={item.isVisible}
                      disabled={savingLinks}
                      onCheckedChange={(isVisible) =>
                        void change(
                          data.profileLinks.map((l) => (l.id === item.id ? { ...l, isVisible } : l)),
                        )
                      }
                    />
                  </label>
                  <AddLinkDialog
                    staff={{
                      ...dialog,
                      initial: item,
                      save: (draft) =>
                        saveProfileLinks(
                          data.profileLinks.map((l) => (l.id === item.id ? { ...l, ...draft } : l)),
                        ),
                    }}
                  />
                  <Button
                    variant="ghost"
                    disabled={savingLinks}
                    aria-label={'Delete ' + item.title}
                    className="size-11 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:size-8"
                    onClick={() => setRemove(item)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Surface>
      {person && (
        <Modal
          title="Staff profile preview"
          description="Select an active staff member to see their shared and individual links."
          close={() => setPreview(null)}
        >
          <AudienceSelect preview people={active} value={person.handle} onSelect={setPreview} />
          <StaffProfileCard
            address={profile.replace(/^https?:\/\//, '')}
            data={{
              appearance: data.appearance,
              company: data.company,
              name: person.name,
              department: person.department,
              links: linksForProfile(data.profileLinks, person.handle),
            }}
          />
          {import.meta.env.DEV && localWorkspace() && (
            <a
              href={profile}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-10 items-center justify-center gap-1 font-medium hover:underline"
            >
              Open profile <ArrowUpRight className="size-4" />
            </a>
          )}
        </Modal>
      )}
      {remove && (
        <Modal
          title="Delete link?"
          description={'Remove “' + remove.title + '” from ' + audience + '?'}
          close={() => setRemove(null)}
        >
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              className="h-11 rounded-full text-[13px] sm:h-8.5"
              onClick={() => setRemove(null)}
            >
              Cancel
            </Button>
            <Action
              className="bg-destructive text-white dark:bg-destructive dark:text-white"
              disabled={savingLinks}
              onClick={async () => {
                if (await change(data.profileLinks.filter((l) => l.id !== remove.id))) setRemove(null)
              }}
            >
              Delete link
            </Action>
          </div>
        </Modal>
      )}
    </section>
  )
}