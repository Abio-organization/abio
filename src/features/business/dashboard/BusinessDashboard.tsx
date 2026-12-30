import { Button } from '@/shared/components/ui/button'
import type { View } from '../api/business-preview'
import { useBusiness } from '../hooks/use-business'
import { WorkspaceShell, SearchWorkspace } from '../components/WorkspaceShell'
import { Action, Modal } from '../components/BusinessUI'
import { ActivityTable, Overview } from './Overview'
import { StaffPage, MemberDetails } from '../employees/StaffPage'
import { BusinessAppearance } from '../appearance/BusinessAppearance'
import { InviteStaff } from '../onboarding/InviteStaff'
import { CardOrders, OrderForm } from '../cards/CardOrders'
import { AddOns } from '../attendance/AddOns'
import { Billing } from '../settings/Billing'
import { BusinessSettings } from '../settings/BusinessSettings'
import { Reports } from '../analytics/Reports'

interface Props {
  account: { id: string; name: string; avatar?: string | null }
  view: View
  navigate: (view: View) => void
  onExit: () => void
}
export function BusinessDashboard({ account, view, navigate, onExit }: Props) {
  const b = useBusiness(account.id)
  const { panel, setPanel } = b
  const close = () => setPanel(null)
  const go = (next: View) => {
    close()
    navigate(next)
    window.scrollTo(0, 0)
  }
  const pages = {
    overview: <Overview business={b} go={go} />,
    appearance: <BusinessAppearance business={b} />,
    staff: <StaffPage business={b} />,
    cards: <CardOrders business={b} />,
    addons: <AddOns business={b} />,
    billing: <Billing business={b} />,
    settings: <BusinessSettings business={b} onExit={onExit} />,
  }
  return (
    <WorkspaceShell business={b} name={account.name} avatar={account.avatar} view={view} go={go}>
      {pages[view]}
      {panel === 'invite' && <InviteStaff business={b} />}
      {panel === 'search' && <SearchWorkspace business={b} go={go} />}
      {panel === 'order' && <OrderForm business={b} />}
      {panel === 'reports' && <Reports business={b} />}
      {b.member && <MemberDetails business={b} />}
      {(panel === 'notifications' || panel === 'activity') && (
        <Modal
          wide
          close={close}
          title={panel === 'activity' ? 'Recent Activity' : 'Notifications'}
          description="Latest changes in the preview workspace."
        >
          <ActivityTable business={b} all />
        </Modal>
      )}
      {(panel === 'account' || panel === 'workspace') && (
        <Modal
          title={panel === 'account' ? account.name : 'Workspace'}
          description="This business preview uses sample data. Changes stay in this tab. No real emails, payments or orders are sent."
          close={close}
        >
          <div className="rounded-xl bg-accent p-4 [overflow-wrap:anywhere]">
            <p className="font-semibold">
              {b.data.company} {b.data.industry}
            </p>
            <p className="text-muted-foreground">Business Plan · {b.data.seats} seats</p>
          </div>
          <div className="grid gap-2">
            <Action onClick={() => go('settings')}>Business settings</Action>
            <Button variant="outline" className="h-11 rounded-lg" onClick={onExit}>
              Back to My Abio
            </Button>
            <Button variant="ghost" className="h-11 rounded-lg" onClick={() => setPanel('help')}>
              Help
            </Button>
            <Button
              variant="ghost"
              className="h-11 rounded-lg text-destructive"
              onClick={() => setPanel('reset')}
            >
              Reset preview
            </Button>
          </div>
        </Modal>
      )}
      {panel === 'reset' && (
        <Modal
          title="Reset preview?"
          description="All sample staff, orders and settings in this tab will return to their original values."
          close={close}
        >
          <div className="flex justify-end gap-2">
            <Button className="h-11 rounded-lg" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button className="h-11 rounded-lg" variant="destructive" onClick={b.reset}>
              Reset preview
            </Button>
          </div>
        </Modal>
      )}
      {panel === 'help' && (
        <Modal
          title="Business help"
          description="This preview is separate from your personal dashboard."
          close={close}
        >
          <p>
            Use Invite Staff to add a sample invitation. In Staff, open a profile or download the
            directory.
          </p>
          <p>
            Configure a card in Cards, then check its quantity in Overview. Manage add-ons to see the
            monthly amounts change in Billing.
          </p>
          <p>Use the account menu to reset your preview or return to My Abio.</p>
          <Action onClick={close}>Got it</Action>
        </Modal>
      )}
    </WorkspaceShell>
  )
}