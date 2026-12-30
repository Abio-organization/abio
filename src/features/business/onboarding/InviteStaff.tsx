import { useState } from 'react'
import { departments } from '../departments/departments'
import { Action, Field, Choice, Modal } from '../components/BusinessUI'
import type { BusinessProps } from '../hooks/use-business'

export function InviteStaff({ business: b }: BusinessProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [team, setTeam] = useState<string>(departments[0])
  const address = email.trim().toLowerCase()
  const taken = b.data.staff.some((m) => m.email.toLowerCase() === address)
  const full = b.stats.active + b.stats.invited >= b.data.seats
  const valid = name.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) && !taken && !full
  return (
    <Modal
      title="Invite staff"
      description="Use test details. This preview saves the invitation in this tab and sends no email."
      close={() => b.setPanel(null)}
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          const base =
            name
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '') || 'member'
          let handle = base
          for (let n = 2; b.data.staff.some((person) => person.handle === handle); n++)
            handle = base + '-' + n
          b.invite({
            name: name.trim(),
            email: address,
            department: departments.find((d) => d === team) ?? 'Sales',
            status: 'Invited',
            card: 'N/A',
            handle,
          })
        }}
      >
        <Field
          autoComplete="off"
          label="Full name"
          placeholder="Staff member’s name"
          maxLength={64}
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Field
          autoComplete="off"
          label="Work email"
          type="email"
          required
          maxLength={120}
          placeholder="name@company.example"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Choice label="Department" items={departments} value={team} onChange={setTeam} />
        {(taken || full) && (
          <p role="alert" className="text-destructive">
            {taken ? 'This address is already in Staff.' : 'All seats are active or reserved.'}
          </p>
        )}
        <Action type="submit" disabled={!valid}>
          Save invitation
        </Action>
      </form>
    </Modal>
  )
}