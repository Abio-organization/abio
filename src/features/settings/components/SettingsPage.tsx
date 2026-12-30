import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, Check, Loader2, X } from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'

import { useCurrentUser } from '@/features/auth/hooks/use-auth'
import type { User } from '@/features/auth/types'
import { toast } from '@/shared/lib/toast'
import { useNotificationSettings, usePrivacySettings } from '../hooks/use-account-settings'
import { useBadgeStatus } from '../hooks/use-badges'
import { useMyBusinessInquiry } from '../hooks/use-business-inquiry'
import { BioEditor, UsernameEditor } from './AccountSection'
import { ChangeEmailDialog } from './ChangeEmailDialog'
import { NotificationsSection } from './NotificationsSection'
import { PrivacySection } from './PrivacySection'
import { VerificationDialog, VerificationStamp, type StampState } from './VerificationDialog'
import { BusinessInquiryDialog } from './BusinessInquiryDialog'
import { focus, helper, sentence, SettingsDialog, Word, type Editor } from './SettingsUI'

type Tab = 'account' | 'privacy' | 'notifications'

function Section({
  id,
  index,
  label,
  children,
}: {
  id: Tab
  index: string
  label: string
  children: ReactNode
}) {
  return (
    <section
      id={'settings-' + id}
      aria-labelledby={'section-' + id}
      className="grid scroll-mt-8 grid-cols-1 gap-[18px] border-t border-[#EFE9E3] py-8 md:grid-cols-[120px_minmax(0,1fr)] md:gap-x-10 md:py-11"
    >
      <h2
        id={'section-' + id}
        className="flex items-baseline gap-2.5 md:sticky md:top-8 md:flex-col md:self-start md:gap-1 md:pt-1.5"
      >
        <span className="text-[13px] font-bold text-[#7A6253]">{index}</span>
        <span className="text-[15px] font-semibold">{label}</span>
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

function LoadState({ failed, retry }: { failed: boolean; retry: () => void }) {
  return failed ? (
    <div className="flex flex-wrap items-center gap-3 text-[#7A6253]">
      <span role="alert">Couldn’t load this setting.</span>
      <button
        type="button"
        className={`min-h-11 font-semibold text-[#331400] underline ${focus}`}
        onClick={retry}
      >
        Retry
      </button>
    </div>
  ) : (
    <div className="flex min-h-11 items-center gap-2 text-sm text-[#7A6253]" role="status">
      <Loader2 aria-hidden="true" size={18} className="motion-safe:animate-spin" /> Loading…
    </div>
  )
}

function BusinessAccess({ user }: { user: User }) {
  const [open, setOpen] = useState(false)
  const inquiry = useMyBusinessInquiry()
  if (inquiry.isPending || inquiry.isError)
    return <LoadState failed={inquiry.isError} retry={() => void inquiry.refetch()} />
  if (inquiry.data)
    return (
      <p className={helper}>
        Business enquiry sent{' '}
        {new Date(inquiry.data.createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}
        . Our team will be in touch.
      </p>
    )
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`mt-1 inline-flex min-h-11 items-center gap-1 text-[15px] font-medium text-[#7A6253] hover:text-[#331400] ${focus}`}
      >
        Switch to business <ArrowUpRight size={16} aria-hidden="true" />
      </button>
      <BusinessInquiryDialog user={user} open={open} onOpenChange={setOpen} />
    </>
  )
}

function Preferences({ user, initialSection }: { user: User; initialSection: Tab }) {
  const navigate = useNavigate()
  const privacy = usePrivacySettings()
  const alerts = useNotificationSettings()
  const badge = useBadgeStatus()
  const [open, setOpen] = useState<Editor | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const page = useRef<HTMLDivElement>(null)
  const username = user.profile?.username || ''
  const bio = user.profile?.bio || ''
  const shortEmail = user.email.length > 20 ? user.email.slice(0, 19) + '…' : user.email
  const visibility = privacy.data?.visibility
  const enabled = alerts.data?.emailOnLinkTap
  const state: StampState = badge.isPending
    ? 'loading'
    : badge.isError
      ? 'error'
      : badge.data.hasActiveBadge
        ? 'verified'
        : badge.data.latestRequest?.status === 'pending'
          ? 'pending'
          : badge.data.latestRequest?.status === 'rejected'
            ? 'rejected'
            : 'available'

  // Old settings links still point to the matching section, without recreating the tabs.
  useEffect(() => {
    const anchor = page.current?.querySelector('#settings-' + initialSection)
    if (initialSection !== 'account') anchor?.scrollIntoView({ block: 'start' })
    else page.current?.closest('main')?.scrollTo({ top: 0 })
  }, [initialSection])

  function edit(editor: Editor) {
    setOpen(editor)
  }
  const close = () => setOpen(null)
  const saved = (message: string) => {
    close()
    toast.success(message)
  }
  const actions = { close, saved }
  return (
    <div
      ref={page}
      onClickCapture={(event) => {
        const trigger =
          event.target instanceof Element
            ? event.target.closest<HTMLElement>('button[aria-haspopup="dialog"]')
            : null
        if (trigger && page.current?.contains(trigger)) opener.current = trigger
      }}
      className="relative w-full px-4 pt-8 pb-36 md:px-8 md:pt-14 md:pb-24"
    >
      <button
        type="button"
        aria-label="Cancel"
        title="Cancel"
        onClick={() => {
          if (window.history.length > 1) window.history.back()
          else void navigate({ to: '/dashboard' })
        }}
        className={`absolute top-2 right-2 z-50 inline-flex size-11 items-center justify-center border border-[#331400]/20 text-[#331400] hover:bg-[#331400]/5 ${focus}`}
      >
        <X size={20} aria-hidden="true" />
      </button>
      <header className="relative min-h-[166px] pr-[120px] md:min-h-[216px] md:pr-[190px]">
        <h1 className="text-[13px] font-bold tracking-[0.22em] uppercase">Settings</h1>
        <p className="mt-3 pb-5 text-base text-[#7A6253]">
          Tap anything{' '}
          <span className="border-b-2 border-dashed border-[#331400] text-[#331400]">underlined</span> to
          change it.
        </p>
        <VerificationStamp state={state} onClick={() => edit('badge')} />
      </header>

      <Section id="account" index="01" label="You">
        <div className="grid min-w-0 gap-3 md:gap-3.5">
          <p className={sentence}>
            Hi, I'm{' '}
            <span className="inline-flex max-w-full items-baseline">
              <Word
                label={username ? 'Username @' + username + ', change' : 'Set username'}
                onClick={() => edit('username')}
              >
                {username ? '@' + username : 'your username'}
              </Word>
              .
            </span>
          </p>
          <p className={sentence}>
            Reach me at{' '}
            <span className="inline-flex max-w-full items-baseline">
              <Word label={'Email ' + user.email + ', change'} onClick={() => edit('email')}>
                {shortEmail}
              </Word>
              {user.isEmailVerified && (
                <>
                  <Check
                    aria-hidden="true"
                    strokeWidth={3}
                    className="ml-1.5 size-[0.62em] shrink-0 text-[#331400]"
                  />
                  <span className="sr-only">Verified email</span>
                </>
              )}
            </span>
          </p>
          <p className={sentence}>
            My bio says{' '}
            <span className="inline-flex max-w-full items-baseline">
              “
              <Word label="Bio, change" onClick={() => edit('bio')}>
                {bio || 'nothing yet'}
              </Word>
              <span className="self-end">”</span>
            </span>
          </p>
          <p className={sentence}>
            I'm growing on <span className="inline-block text-[#331400]">Grow with Abio</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5">
          <BusinessAccess user={user} />
          <Link to="/business/dashboard" className={`inline-flex min-h-11 items-center gap-1 text-[15px] font-medium text-foreground hover:underline ${focus}`}>
            Preview business dashboard <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </Section>

      <Section id="privacy" index="02" label="Privacy">
        {visibility ? (
          <>
            <p className={sentence}>
              My page is{' '}
              <Word label={'Profile visibility ' + visibility + ', change'} onClick={() => edit('privacy')}>
                {visibility}
              </Word>
              {visibility === 'public' ? ' for everyone.' : ', just for me.'}
            </p>
            <p className={helper}>
              {visibility === 'public'
                ? 'Anyone with your link can see your page.'
                : 'Visitors see a lock instead of your links.'}
            </p>
          </>
        ) : (
          <LoadState failed={privacy.isError} retry={() => void privacy.refetch()} />
        )}
      </Section>

      <Section id="notifications" index="03" label="Alerts">
        {enabled !== undefined ? (
          <>
            <p className={sentence}>
              <Word
                label={'Link tap emails ' + (enabled ? 'on' : 'off') + ', change'}
                onClick={() => edit('alerts')}
              >
                {enabled ? 'Email me' : 'Don’t email me'}
              </Word>{' '}
              when someone taps my link.
            </p>
            <p className={helper}>
              {enabled ? 'Sent to ' + user.email + '.' : 'Your analytics still count every tap.'}
            </p>
          </>
        ) : (
          <LoadState failed={alerts.isError} retry={() => void alerts.refetch()} />
        )}
      </Section>

      <SettingsDialog editor={open} close={close} opener={opener}>
        {open === 'username' && <UsernameEditor user={user} {...actions} />}
        {open === 'email' && <ChangeEmailDialog user={user} {...actions} />}
        {open === 'bio' && <BioEditor user={user} {...actions} />}
        {open === 'privacy' && visibility && <PrivacySection current={visibility} {...actions} />}
        {open === 'alerts' && enabled !== undefined && (
          <NotificationsSection current={enabled} email={user.email} {...actions} />
        )}
        {open === 'badge' && (
          <VerificationDialog
            state={state}
            username={username || user.name}
            retry={() => void badge.refetch()}
            {...actions}
          />
        )}
      </SettingsDialog>
    </div>
  )
}

export function SettingsPage({ initialSection = 'account' }: { initialSection?: Tab }) {
  const account = useCurrentUser()
  // Offset only the existing dashboard gutters. Keep the navigation and scroll owner intact.
  return (
    <div className="ab-settings -mx-4 -mt-4 -mb-[calc(104px+env(safe-area-inset-bottom,0px))] min-h-dvh bg-white text-[#331400] [color-scheme:light] md:-m-8">
      {account.data ? (
        <Preferences user={account.data} initialSection={initialSection} />
      ) : (
        <div className="flex justify-center py-20">
          <LoadState failed={account.isError} retry={() => void account.refetch()} />
        </div>
      )}
    </div>
  )
}