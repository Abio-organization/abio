import { Download } from 'lucide-react'
import { departments } from '../departments/departments'
import { downloadCsv } from '../api/download'
import { Action, Modal } from '../components/BusinessUI'
import type { BusinessProps } from '../hooks/use-business'

export function Reports({ business: b }: BusinessProps) {
  const rows = departments.map((dept) => {
    const people = b.data.staff.filter((m) => m.department === dept)
    return [
      dept,
      people.filter((m) => m.status === 'Active').length,
      people.filter((m) => m.card === 'Delivered').length,
      people.filter((m) => m.card === 'Pending').length,
      people.filter((m) => m.card === 'N/A').length,
    ]
  })
  const titles = ['Department', 'Active', 'Delivered', 'Pending', 'No card']
  return (
    <Modal
      wide
      title="Staff distribution"
      close={() => b.setPanel(null)}
      description="Active staff and physical card status by department."
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr>
              {titles.map((t) => (
                <th key={t} className="px-2 py-3 font-medium">
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]} className="border-t border-muted">
                {row.map((value, i) => (
                  <td key={titles[i]} className="px-2 py-4">
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Action onClick={() => downloadCsv('staff-distribution', [titles, ...rows])}>
        <Download />
        Download report
      </Action>
    </Modal>
  )
}