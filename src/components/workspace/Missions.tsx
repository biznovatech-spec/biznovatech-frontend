import { CalendarDays, Check, ListChecks } from 'lucide-react'
import type { User } from '../../api/client'
import { LIMA, useData, useWrite, type Mission } from '../../business/data'

const dateLabel = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short', timeZone: LIMA })

export function Missions({ user, date }: { user: User; date: Date }) {
  const canRead = user.permissions.includes('missions.read')
  const canWrite = user.permissions.includes('missions.write')
  const list = useData<Mission[]>(canRead ? '/missions/today' : null)
  const write = useWrite()
  if (!canRead) return null
  const records = list.data ?? []
  const pending = records.filter((mission) => !mission.completedAt).length

  return (
    <section className="missions" aria-labelledby="missions-heading">
      <div className="missions-header">
        <h2 id="missions-heading"><ListChecks size={20} aria-hidden="true" />Misiones de hoy</h2>
        {list.isSuccess && <span className="mission-count">{pending} {pending === 1 ? 'pendiente' : 'pendientes'}</span>}
      </div>
      <ul className="mission-list">
        {list.isPending && <li role="status">Cargando misiones…</li>}
        {(list.error || write.error) && <li role="alert">{(list.error || write.error)?.message}</li>}
        {list.isSuccess && !records.length && <li>No tienes misiones para hoy.</li>}
        {records.map((mission) => {
          const completed = Boolean(mission.completedAt)
          return (
            <li key={mission.id}>
              <button type="button" className="mission-row" aria-pressed={completed} disabled={!canWrite || write.isPending}
                onClick={() => write.mutate({ path: `/missions/${mission.id}/completion`, method: 'PATCH', data: { completed: !completed } })}>
                <span className="mission-check" aria-hidden="true">{completed && <Check size={13} strokeWidth={3} />}</span>
                <span>{mission.title}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <span className="mission-date"><CalendarDays size={18} aria-hidden="true" />{dateLabel.format(date)}</span>
    </section>
  )
}
