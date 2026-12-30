import { useEffect, useState, type ReactNode } from 'react'
import {
  Bell,
  Building2,
  ChevronRight,
  ChevronsUpDown,
  CircleHelp,
  CreditCard,
  LayoutGrid,
  Menu,
  PanelLeft,
  Palette,
  Plus,
  Puzzle,
  ReceiptText,
  Search,
  Settings,
  UsersRound,
} from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/shared/components/ui/sheet'
import { Input } from '@/shared/components/ui/input'
import { cn } from '@/shared/lib/utils'
import { Modal, Portrait } from './BusinessUI'
import type { BusinessProps } from '../hooks/use-business'
import type { View } from '../api/business-preview'

const menu = [
  { id: 'overview', label: 'Overview', Icon: LayoutGrid },
  { id: 'staff', label: 'Staff', Icon: UsersRound },
  { id: 'appearance', label: 'Appearance', Icon: Palette },
  { id: 'cards', label: 'Cards', Icon: CreditCard },
  { id: 'addons', label: 'Add-ons', Icon: Puzzle },
  { id: 'billing', label: 'Billing', Icon: ReceiptText },
  { id: 'settings', label: 'Settings', Icon: Settings },
] as const

type NavProps = BusinessProps & { view: View; go: (view: View) => void }
type ShellProps = NavProps & { name: string; avatar?: string | null; children: ReactNode }

function Sidebar({ business: b, view, go, onWorkspace }: NavProps & { onWorkspace: () => void }) {
  const { data, stats } = b
  return (
    <div className="flex h-full flex-col overflow-y-auto px-3 pb-5 text-zinc-900 dark:text-foreground">
      <div className="flex h-14 shrink-0 items-center gap-2.5 px-2.5">
        <img alt="Abio" className="size-[26px] object-contain" src="/Abio-logo.png" />
        <span className="text-[16px] font-semibold tracking-[-0.04em]">Aorbyte</span>
        <span className="text-xs text-muted-foreground">Business</span>
      </div>
      <Button
        onClick={onWorkspace}
        aria-haspopup="dialog"
        aria-label={'Workspace · Preview ' + data.company + ' ' + data.industry}
        variant="ghost"
        className="mt-3 flex h-14 w-full justify-start gap-2.5 rounded-xl border-black/[0.07] bg-card px-2.5 text-left shadow-xs shadow-black/[0.025] hover:bg-muted/60 dark:border-white/10"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-primary/30 text-primary-foreground dark:bg-primary">
          <Building2 className="size-4.5" strokeWidth={1.75} />
        </span>
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="truncate text-[13px] leading-4 font-semibold tracking-tight">
            {data.company} {data.industry}
          </span>
          <span className="text-[11px] leading-4 font-normal text-muted-foreground">Workspace</span>
        </span>
        <ChevronsUpDown className="size-3.5 text-muted-foreground" />
      </Button>
      <nav aria-label="Business" className="mt-6 grid gap-0.5">
        {menu.map(({ id, label, Icon }, index) => (
          <div key={id}>
            {(index === 0 || id === 'billing') && (
              <p
                className={cn(
                  'mb-1.5 px-3 text-[11px] font-medium text-muted-foreground',
                  id === 'billing' && 'mt-5',
                )}
              >
                {index === 0 ? 'Manage' : 'Account'}
              </p>
            )}
            <Button
              variant="ghost"
              onClick={() => go(id)}
              aria-current={view === id ? 'page' : undefined}
              className={cn(
                'h-11 w-full justify-start gap-3 rounded-[9px] px-3 text-[13px] font-medium tracking-[-0.01em] text-zinc-600 hover:bg-black/[0.04] motion-reduce:transition-none lg:h-9 dark:text-zinc-300 dark:hover:bg-white/10',
                view === id &&
                  'bg-primary/30 font-semibold text-primary-foreground hover:bg-primary/40 hover:text-primary-foreground dark:bg-primary/15 dark:text-primary dark:hover:bg-primary/20 dark:hover:text-primary',
              )}
            >
              <Icon className="size-[16px]" strokeWidth={view === id ? 2 : 1.7} />
              {label}
            </Button>
          </div>
        ))}
      </nav>
      <div className="mt-auto px-2.5 pt-10">
        <div className="border-t border-black/[0.07] pt-4 dark:border-white/10">
          <p className="flex items-center justify-between text-[12px] font-medium">
            Business plan
            <span className="font-normal text-muted-foreground tabular-nums">
              {stats.active} / {data.seats}
            </span>
          </p>
          <progress
            aria-label="Active seats"
            value={stats.active}
            max={data.seats}
            className="mt-2.5 block h-[4px] w-full appearance-none overflow-hidden rounded-full border-none bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
          />
          <p className="mt-2 text-[11px] text-muted-foreground">
            {data.seats - stats.active - stats.invited} seats available
          </p>
        </div>
      </div>
    </div>
  )
}

export function WorkspaceShell({ business: b, view, go, name, avatar, children }: ShellProps) {
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [workspaceAfterClose, setWorkspaceAfterClose] = useState(false)
  const { setPanel } = b
  const search = () => setPanel('search')
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' || event.altKey) return
      if (document.querySelector('[role="dialog"]')) return
      event.preventDefault()
      setPanel('search')
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [setPanel])
  const nav = {
    business: b,
    view,
    go: (next: View) => {
      setOpen(false)
      go(next)
    },
  }
  const circle =
    'size-11 rounded-full p-0 text-zinc-700 hover:bg-black/5 sm:size-8.5 dark:text-foreground dark:hover:bg-white/10'
  return (
    <div className="min-h-dvh bg-card font-sans text-[13px] text-zinc-900 dark:bg-background dark:text-foreground">
      <div className="flex min-h-dvh bg-muted/45 dark:bg-transparent">
        {!collapsed && (
          <aside className="sticky top-0 hidden h-dvh w-[214px] shrink-0 border-r border-black/[0.065] bg-sidebar/90 lg:block dark:border-white/10">
            <Sidebar {...nav} onWorkspace={() => setPanel('workspace')} />
          </aside>
        )}
        <Sheet
          open={open}
          onOpenChange={setOpen}
          onOpenChangeComplete={(visible) => {
            if (!visible && workspaceAfterClose) {
              setWorkspaceAfterClose(false)
              setPanel('workspace')
            }
          }}
        >
          <SheetContent
            side="left"
            className="max-w-[270px] gap-0 rounded-r-[22px] border-none bg-sidebar p-0 data-[side=left]:w-[83%] motion-reduce:transition-none"
          >
            <SheetTitle className="sr-only">Business navigation</SheetTitle>
            <Sidebar
              {...nav}
              onWorkspace={() => {
                setWorkspaceAfterClose(true)
                setOpen(false)
              }}
            />
          </SheetContent>
        </Sheet>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-0.5 border-b border-black/[0.06] bg-card/85 px-2 backdrop-blur-xl sm:gap-1 sm:px-5 lg:px-6 dark:border-white/10">
            <Button
              aria-label="Open navigation"
              aria-expanded={open}
              variant="ghost"
              className={cn(circle, 'lg:hidden')}
              onClick={() => setOpen(true)}
            >
              <Menu className="size-[18px]" />
            </Button>
            <Button
              aria-label={collapsed ? 'Show sidebar' : 'Hide sidebar'}
              aria-expanded={!collapsed}
              variant="ghost"
              className={cn(circle, 'hidden lg:inline-flex')}
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeft className="size-[17px]" strokeWidth={1.7} />
            </Button>
            <div className="mr-auto flex min-w-0 items-center gap-2 text-[13px]">
              <button
                type="button"
                onClick={() => go('overview')}
                className="ml-2 hidden h-9 cursor-pointer text-muted-foreground hover:text-current focus-visible:outline-ring sm:block"
              >
                Dashboard
              </button>
              <ChevronRight className="hidden size-3 text-muted-foreground/60 sm:block" />
              <span className="hidden font-medium sm:inline">
                {menu.find((item) => item.id === view)?.label}
              </span>
              <span className="truncate font-semibold sm:hidden">{b.data.company}</span>
              <span className="rounded-md bg-muted/80 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:ml-1">
                Preview
              </span>
            </div>
            <Button
              aria-label="Search workspace"
              aria-keyshortcuts="Control+K Meta+K"
              variant="ghost"
              onClick={search}
              className={cn(
                circle,
                'md:mr-2 md:h-8 md:w-[clamp(180px,17vw,270px)] md:justify-start md:gap-2 md:rounded-[9px] md:bg-muted/60 md:px-2.5 md:text-[12px] md:font-normal md:text-muted-foreground',
              )}
            >
              <Search className="size-[17px] md:size-3.5" />
              <span className="hidden md:inline">Search</span>
              <kbd className="ml-auto hidden font-sans text-[11px] tracking-wide md:inline">
                {/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}
              </kbd>
            </Button>
            <Button
              variant="ghost"
              aria-label="Notifications"
              className={circle}
              onClick={() => setPanel('notifications')}
            >
              <Bell className="size-[17px]" strokeWidth={1.75} />
            </Button>
            <Button
              variant="ghost"
              aria-label="Help"
              className={cn(circle, 'hidden sm:inline-flex')}
              onClick={() => setPanel('help')}
            >
              <CircleHelp className="size-[17px]" strokeWidth={1.75} />
            </Button>
            <Button
              aria-label="Invite Staff"
              onClick={() => setPanel('invite')}
              className="mx-0.5 h-11 gap-1 rounded-full bg-transparent p-0 text-[12px] font-semibold tracking-[-0.01em] sm:mx-2.5 sm:h-8 sm:bg-primary sm:px-3.5 sm:hover:brightness-95"
            >
              <span className="grid size-8 place-items-center rounded-full bg-primary sm:size-auto">
                <Plus className="size-4" />
              </span>
              <span className="hidden sm:inline">Invite staff</span>
            </Button>
            <Button
              aria-label="Account menu"
              variant="ghost"
              className="size-11 rounded-full p-0 sm:size-8"
              onClick={() => setPanel('account')}
            >
              <Portrait name={name} src={avatar} className="size-[30px]" />
            </Button>
          </header>
          <main
            key={view}
            className="mx-auto min-w-0 max-w-[1264px] px-4 pt-5 pb-6 sm:px-6 sm:pt-7 xl:px-9"
          >
            {children}
          </main>
        </div>
      </div>
      {b.notice && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-6 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-full bg-zinc-900 px-5 py-3 text-center text-[13px] font-medium text-white shadow-md"
        >
          {b.notice}
        </div>
      )}
    </div>
  )
}
export function SearchWorkspace({ business: b, go }: Pick<NavProps, 'business' | 'go'>) {
  const [term, setTerm] = useState('')
  const matches = (s: string) => s.toLowerCase().includes(term.trim().toLowerCase())
  const pages = menu.filter((item) => matches(item.label))
  const members = b.data.staff.filter((m) =>
    matches([m.name, m.email, m.department, m.status].join(' ')),
  )
  return (
    <Modal
      title="Search workspace"
      description="Search by name, email, department or page."
      close={() => b.setPanel(null)}
    >
      <Input
        type="search"
        aria-label="Search staff and pages"
        placeholder="Find staff or pages"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        className="h-11 rounded-xl sm:h-9"
      />
      <div className="max-h-[45dvh] space-y-1 overflow-auto">
        {pages.map(({ id, label, Icon }) => (
          <Button
            key={id}
            variant="ghost"
            className="flex h-11 w-full justify-start sm:h-9 gap-3 rounded-lg"
            onClick={() => go(id)}
          >
            <Icon />
            {label}
          </Button>
        ))}
        {members.map((m) => (
          <Button
            key={m.email}
            onClick={() => b.inspect(m)}
            variant="ghost"
            className="flex h-12 w-full justify-start gap-3 rounded-lg text-left"
          >
            <Portrait name={m.name} />
            <span className="min-w-0">
              <span className="block truncate">{m.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{m.email}</span>
            </span>
          </Button>
        ))}
        {!members.length && !pages.length && (
          <p className="text-muted-foreground">No results. Try another name or page.</p>
        )}
      </div>
    </Modal>
  )
}