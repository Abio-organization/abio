import { createFileRoute } from '@tanstack/react-router'
import { PublicProfilePage } from '@/features/public-profile/components/PublicProfilePage'
import { StaffProfile } from '@/features/business/employees/StaffProfile'

export const Route = createFileRoute('/$username')({
  component: function PublicProfileRoute() {
    const { username } = Route.useParams()
    if (window.location.hostname.endsWith('.localhost')) {
      return <StaffProfile handle={username} />
    }
    return <PublicProfilePage username={username} />
  },
})