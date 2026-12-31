import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { choices, dateTime, isoDay, label, labels, LIMA, limaDay, options, query, useData, useWrite, type CalendarData, type CalendarEvent, type Named } from './data'
import { Button, Data, Editor, Empty, ErrorMessage, Modal, PageTitle, Panel, type Field } from './ui'

type View = 'day' | 'week' | 'month'
const modes: Record<View, string> = { day: 'Día', week: 'Semana', month: 'Mes' }
const short = new Intl.DateTimeFormat('es-PE', { weekday: 'short', timeZone: 'UTC' })
const monthLabel = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const clock = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: LIMA })

const utc = (value: string) => new Date(value + 'T12:00:00Z')
const add = (value: string, days: number) => isoDay(new Date(+utc(value) + days * 86400000).toISOString())
const monday = (value: string) => add(value, -((utc(value).getUTCDay() + 6) % 7))
function month(value: string, offset: number) {
  const date = utc(value)
  return isoDay(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1)).toISOString())
}
function inputTime(value: string) {
  const date = new Date(value)
  return limaDay(date) + 'T' + clock.format(date)
}

export function CalendarPage() {
  const user = useAuth().user!
  const canEdit = user.permissions.includes('calendar.write')
  const [view, setView] = useState<View>('month')
  const [day, setDay] = useState(limaDay)
  const [editing, edit] = useState<CalendarEvent | string | null>(null)
  const [selected, select] = useState<CalendarEvent | null>(null)
  const first = view === 'day' ? day : view === 'week' ? monday(day) : monday(month(day, 0))
  const count = view === 'day' ? 1 : view === 'week' ? 7 : 42
  const days = Array.from({ length: count }, (_, index) => add(first, index))
  const source = useData<CalendarData>(query('/calendar', { from: first, to: days.at(-1)! }))
  const directory = useData<Named[]>(canEdit ? '/team/directory' : null)
  const write = useWrite()
  const row = typeof editing === 'object' ? editing : null
  const plannedDay = typeof editing === 'string' ? editing : day
  const fields: Field[] = [
    { key: 'title', label: 'Título', required: true, wide: true }, { key: 'description', label: 'Detalles', type: 'textarea', wide: true },
    { key: 'startAt', label: 'Inicio', type: 'datetime-local', required: true }, { key: 'endAt', label: 'Fin', type: 'datetime-local', required: true },
    { key: 'type', label: 'Tipo', type: 'select', choices: choices(labels.event), required: true },
    { key: 'recurrence', label: 'Repetición', type: 'select', choices: choices(labels.recurrence), required: true },
    { key: 'repeatsUntil', label: 'Repetir hasta', type: 'date', hint: 'Requerido si el evento es recurrente.' },
    { key: 'participantIds', label: 'Participantes', type: 'multi', choices: options(directory.data), hint: 'Usa Ctrl o Cmd para seleccionar varios.' },
    { key: 'shared', label: 'Visible para todo el equipo', type: 'check', wide: true },
  ]
  const jump = (direction: number) => setDay(view === 'month' ? month(day, direction) : add(day, direction * count))
  return <>
    <PageTitle title="Calendario" description="America/Lima · Reuniones, misiones y fechas de entrega." actions={canEdit && <Button variant="primary" onClick={() => edit(day)}><Plus size={17} />Nuevo evento</Button>} />
    <Panel>
      <div className="biz-calendar-tools">
        <div className="biz-actions"><Button aria-label="Periodo anterior" onClick={() => jump(-1)}><ChevronLeft size={17} /></Button><Button aria-label="Periodo siguiente" onClick={() => jump(1)}><ChevronRight size={17} /></Button><Button onClick={() => setDay(limaDay())}>Hoy</Button></div>
        <h2>{view === 'day' ? day : monthLabel.format(utc(day))}</h2>
        <div className="biz-actions" role="group" aria-label="Vista del calendario">{Object.entries(modes).map(([key, name]) => <Button key={key} variant={view === key ? 'primary' : 'secondary'} aria-pressed={view === key} onClick={() => setView(key as View)}>{name}</Button>)}</div>
      </div>
      <Data source={source}>{(data) => <div className="biz-calendar-scroll"><div className={`biz-calendar biz-calendar-${view}`}>
        {days.map((date, index) => {
          const events = data.events.filter((event) => limaDay(new Date(event.startAt)) <= date && limaDay(new Date(+new Date(event.endAt) - 1)) >= date)
          const missions = data.missions.filter((mission) => isoDay(mission.dueOn) === date)
          const deliveries = data.deliverables.filter((item) => isoDay(item.dueOn) === date)
          return <section key={date} className={`biz-calendar-day${date === limaDay() ? ' biz-calendar-today' : ''}${view === 'month' && date.slice(0, 7) !== day.slice(0, 7) ? ' biz-calendar-out' : ''}`} aria-label={date}>
            <header><span>{index < 7 && <small>{short.format(utc(date))} </small>}{Number(date.slice(8))}</span>{canEdit && <Button variant="quiet" aria-label={`Crear evento el ${date}`} onClick={() => edit(date)}><Plus size={13} /></Button>}</header>
            {events.map((item) => <button type="button" key={item.id + item.startAt} className={`biz-event biz-event-${item.type.toLowerCase()}`} onClick={() => select(item)}><small>{clock.format(new Date(item.startAt))}</small> {item.title}</button>)}
            {missions.map((mission) => <Link key={mission.id} to="../misiones" className="biz-event biz-event-mission">{mission.title}</Link>)}
            {deliveries.map((item) => <Link key={item.id} to={`../proyectos/${item.projectId}`} className="biz-event biz-event-delivery">{item.title}</Link>)}
            {view === 'day' && !events.length && !missions.length && !deliveries.length && <Empty>No hay actividades programadas.</Empty>}
          </section>
        })}
      </div></div>}</Data>
    </Panel>
    {editing && <Editor key={row?.id ?? plannedDay} title={row ? 'Editar serie o evento' : 'Nuevo evento'} fields={fields}
      defaults={{ title: row?.title ?? '', description: row?.description ?? '',
        startAt: row ? inputTime(row.seriesStartAt) : plannedDay + 'T09:00', endAt: row ? inputTime(row.seriesEndAt) : plannedDay + 'T10:00',
        type: row?.type ?? 'MEETING', recurrence: row?.recurrence ?? 'NONE', shared: row?.shared ?? false, repeatsUntil: isoDay(row?.repeatsUntil),
        participantIds: row?.participants.map((item) => item.userId) ?? [] }}
      onClose={() => edit(null)} onSave={async (values) => {
        const data = { ...values, startAt: new Date(values.startAt + '-05:00').toISOString(), endAt: new Date(values.endAt + '-05:00').toISOString(), repeatsUntil: values.repeatsUntil || null }
        await write.mutateAsync({ path: row ? `/calendar/events/${row.id}` : '/calendar/events', method: row ? 'PUT' : 'POST', data })
      }} />}
    {selected && <Modal title={selected.title} onClose={() => select(null)}>
      <p>{dateTime(selected.startAt)} a {dateTime(selected.endAt)}</p><p>{label(labels.event, selected.type)} · {label(labels.recurrence, selected.recurrence)}</p>
      {selected.description && <p>{selected.description}</p>}
      {!!selected.participants.length && <p>Participantes: {selected.participants.map((item) => item.user.name).join(', ')}</p>}
      <ErrorMessage error={write.error} />
      {canEdit && selected.ownerId === user.id && <div className="biz-actions">
        <Button onClick={() => { edit(selected); select(null) }}>Editar</Button>
        <Button variant="danger" disabled={write.isPending} onClick={() => {
          if (window.confirm('¿Eliminar este evento y todas sus repeticiones?')) write.mutate({ path: `/calendar/events/${selected.id}`, method: 'DELETE' }, { onSuccess: () => select(null) })
        }}>Eliminar</Button>
      </div>}
    </Modal>}
  </>
}
