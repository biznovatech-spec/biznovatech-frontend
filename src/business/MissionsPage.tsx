import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { choices, dateTime, dayLabel, isoDay, label, labels, limaDay, options, query, useData, useWrite, type Audit, type Mission, type Named } from './data'
import { Button, Data, Editor, Empty, ErrorMessage, Filter, Modal, PageTitle, Panel, Status, Table, type Field } from './ui'

export function History({ rows }: { rows: Audit[] }) {
  return rows.length ? <ul className="biz-list">{rows.map((row) => <li key={row.id}><div><strong>{label(labels.audit, row.action)}</strong><p>{row.label}{row.changes?.dueOn ? ` · ${dayLabel(row.changes.dueOn)}` : ''}</p></div><small>{row.actor?.name ? `${row.actor.name} · ` : ''}{dateTime(row.createdAt)}</small></li>)}</ul> : <Empty>Sin actividad registrada.</Empty>
}

export function MissionsPage() {
  const user = useAuth().user!
  const assign = user.permissions.includes('missions.assign')
  const canEdit = user.permissions.includes('missions.write')
  const [filters, setFilters] = useState({ status: '', from: '', to: '', assigneeId: '' })
  const [editing, edit] = useState<Mission | 'new' | null>(null)
  const [history, showHistory] = useState<Mission | null>(null)
  const directory = useData<Named[]>(assign ? '/team/directory' : null)
  const records = useData<Mission[]>(query('/missions', filters))
  const events = useData<Audit[]>(history ? `/missions/${history.id}/history` : null)
  const write = useWrite()
  const row = editing && editing !== 'new' ? editing : null
  const missionFields: Field[] = [
    { key: 'title', label: 'Título', required: true, wide: true }, { key: 'description', label: 'Descripción', type: 'textarea', wide: true },
    { key: 'dueOn', label: 'Vencimiento', type: 'date', required: true }, { key: 'priority', label: 'Prioridad', type: 'select', choices: choices(labels.priority), required: true },
    ...(assign ? [{ key: 'assigneeId', label: 'Asignar a', type: 'select' as const, choices: options(directory.data), required: true }] : []),
  ]
  return <>
    <PageTitle title="Misiones" description="Asigna actividades y da seguimiento a su cumplimiento." actions={canEdit && <Button variant="primary" onClick={() => edit('new')}><Plus size={17} />Nueva misión</Button>} />
    <Panel>
      <div className="biz-filters">
        <Filter label="Estado" value={filters.status} onChange={(status) => setFilters({ ...filters, status })} choices={[{ value: '', label: 'Todos' }, { value: 'OPEN', label: 'Pendientes' }, { value: 'DONE', label: 'Completadas' }]} />
        {assign && <Filter label="Responsable" value={filters.assigneeId} onChange={(assigneeId) => setFilters({ ...filters, assigneeId })} choices={[{ value: '', label: 'Todo el equipo' }, ...options(directory.data)]} />}
        <label className="biz-filter">Desde<input type="date" value={filters.from} onChange={(event) => setFilters({ ...filters, from: event.target.value })} /></label>
        <label className="biz-filter">Hasta<input type="date" value={filters.to} onChange={(event) => setFilters({ ...filters, to: event.target.value })} /></label>
      </div>
      <ErrorMessage error={write.error} />
      <Data source={records}>{(records) => <Table rows={records} search={(row) => row.title} columns={[
        { label: 'Misión', cell: (row) => <strong>{row.title}</strong> },
        { label: 'Responsable', cell: (row) => row.assignee?.name },
        { label: 'Vence', cell: (row) => dayLabel(row.dueOn) },
        { label: 'Prioridad', cell: (row) => <Status tone={['URGENT', 'HIGH'].includes(row.priority) ? 'warn' : 'neutral'}>{label(labels.priority, row.priority)}</Status> },
        { label: 'Estado', cell: (row) => <Status tone={row.completedAt ? 'active' : 'neutral'}>{row.completedAt ? 'Completada' : 'Pendiente'}</Status> },
        { label: 'Acciones', cell: (row) => <div className="biz-actions">
          {canEdit && <><Button onClick={() => edit(row)}>Editar</Button><Button disabled={write.isPending} onClick={() => write.mutate({ path: `/missions/${row.id}/completion`, method: 'PATCH', data: { completed: !row.completedAt } })}>{row.completedAt ? 'Reabrir' : 'Completar'}</Button></>}
          <Button variant="quiet" onClick={() => showHistory(row)}>Historial</Button>
        </div> },
      ]} />}</Data>
    </Panel>
    {editing && <Editor key={row?.id ?? 'new'} title={row ? 'Editar misión' : 'Nueva misión'} fields={missionFields}
      defaults={{ title: row?.title ?? '', description: row?.description ?? '', dueOn: isoDay(row?.dueOn) || limaDay(), priority: row?.priority ?? 'NORMAL', assigneeId: row?.assigneeId ?? user.id }}
      onClose={() => edit(null)} onSave={async (data) => { await write.mutateAsync({ path: row ? `/missions/${row.id}` : '/missions', method: row ? 'PUT' : 'POST', data }) }} />}
    {history && <Modal title={`Historial · ${history.title}`} onClose={() => showHistory(null)}><Data source={events}>{(events) => <History rows={events} />}</Data></Modal>}
  </>
}
