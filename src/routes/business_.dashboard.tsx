import { createFileRoute, Navigate } from '@tanstack/react-router'
import { useAuthUser, useIsAuthenticated } from '@/features/auth/store/auth-store'
import { BusinessDashboard } from '@/features/business/dashboard/BusinessDashboard'
import { views, type View } from '@/features/business/api/business-preview'

// The trailing underscore keeps the public business landing page out of this layout.
export const Route = createFileRoute('/business_/dashboard')({
  validateSearch: (search: Record<string, unknown>): { view?: View } => ({
    view: views.find((v) => v === search.view),
  }),
  component: function BusinessRoute() {
    const authenticated = useIsAuthenticated()
    const user = useAuthUser()
    const navigate = Route.useNavigate()
    const { view } = Route.useSearch()
    if (!authenticated || !user) return <Navigate to="/auth/sign-in" />
    return (
      <BusinessDashboard
        key={user.id}
        account={{ id: user.id, name: user.name, avatar: user.profile?.avatarUrl }}
        view={view ?? 'overview'}
        navigate={(next) => void navigate({ search: next === 'overview' ? {} : { view: next } })}
        onExit={() => void navigate({ to: '/dashboard' })}
      />
    )
  },
})