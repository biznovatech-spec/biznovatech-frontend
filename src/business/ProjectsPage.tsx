import { useState } from 'react'
import { ArrowLeft, Download, Plus } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { download } from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import { choices, dayLabel, isoDay, label, labels, limaDay, money, options, useData, useWrite, type Client, type Deliverable, type Named, type Project, type Task } from './data'
import { Button, Data, Editor, Empty, ErrorMessage, Filter, PageTitle, Panel, Status, Table, type Field } from './ui'

function ProjectEditor({ row, onClose }: { row?: Project; onClose: () => void }) {
  const clients = useData<Client[]>('/clients?state=all')
  const people = useData<Named[]>('/team/directory')
  const write = useWrite()
  const fields: Field[] = [
    { key: 'name', label: 'Nombre del proyecto', required: true, wide: true },
    { key: 'clientId', label: 'Cliente', type: 'select', choices: options(clients.data?.filter((client) => !client.archivedAt || row?.clientId === client.id)), required: true },
    { key: 'type', label: 'Modalidad', type: 'select', choices: choices(labels.project), required: true },
    { key: 'description', label: 'Descripción', type: 'textarea', wide: true }, { key: 'scope', label: 'Alcance', type: 'textarea', wide: true },
    { key: 'leadId', label: 'Responsable principal', type: 'select', choices: options(people.data) },
    { key: 'memberIds', label: 'Equipo', type: 'multi', choices: options([...(people.data ?? []), ...(row?.members.map(({ user }) => user).filter((user) => !people.data?.some((person) => person.id === user.id)) ?? [])]), hint: 'Usa Ctrl o Cmd para seleccionar varios.' },
    { key: 'startOn', label: 'Inicio', type: 'date', required: true }, { key: 'endOn', label: 'Fin', type: 'date', required: true },
    { key: 'budget', label: 'Presupuesto', type: 'number', min: 0, step: '0.01', required: true },
    { key: 'currency', label: 'Moneda (ISO 4217)', required: true },
    { key: 'status', label: 'Estado', type: 'select', choices: choices(labels.projectStatus), required: true },
    { key: 'progress', label: 'Avance (%)', type: 'number', min: 0, max: 100, required: true },
  ]
  return <Editor title={row ? 'Editar proyecto' : 'Nuevo proyecto comercial'} onClose={onClose} fields={fields}
    defaults={{ name: row?.name ?? '', clientId: row?.clientId ?? '', type: row?.type ?? 'INTERNAL', description: row?.description ?? '',
      scope: row?.scope ?? '', leadId: row?.members.find((member) => member.lead)?.userId ?? '', memberIds: row?.members.map((member) => member.userId) ?? [],
      startOn: isoDay(row?.startOn) || limaDay(), endOn: isoDay(row?.endOn) || limaDay(), budget: row?.budget ?? '0', currency: row?.currency ?? 'PEN',
      status: row?.status ?? 'PLANNED', progress: String(row?.progress ?? 0) }}
    onSave={async (data) => { await write.mutateAsync({ path: row ? `/projects/${row.id}` : '/projects', method: row ? 'PUT' : 'POST',
      data: { ...data, leadId: data.leadId || null, currency: String(data.currency).toUpperCase(), progress: Number(data.progress) } }) }} />
}

export function ProjectsPage() {
  const projects = useData<Project[]>('/projects')
  const canEdit = useAuth().user!.permissions.includes('projects.write')
  const [editing, edit] = useState(false)
  const [type, setType] = useState('')
  const [state, setState] = useState('')
  return <>
    <PageTitle title="Proyectos comerciales" description="Cronogramas, presupuestos y ejecución de proyectos internos y colaborativos." actions={canEdit && <Button variant="primary" onClick={() => edit(true)}><Plus size={17} />Nuevo proyecto</Button>} />
    <Panel>
      <div className="biz-filters">
        <Filter label="Modalidad" value={type} onChange={setType} choices={[{ value: '', label: 'Todas' }, ...choices(labels.project)]} />
        <Filter label="Estado" value={state} onChange={setState} choices={[{ value: '', label: 'Todos' }, ...choices(labels.projectStatus)]} />
      </div>
      <Data source={projects}>{(rows) => <Table rows={rows.filter((row) => (!type || row.type === type) && (!state || row.status === state))} search={(row) => `${row.name} ${row.client.name}`} columns={[
        { label: 'Proyecto', cell: (row) => <Link className="biz-link" to={row.id}>{row.name}</Link> },
        { label: 'Cliente', cell: (row) => row.client.name }, { label: 'Modalidad', cell: (row) => label(labels.project, row.type) },
        { label: 'Estado', cell: (row) => <Status tone={['ACTIVE', 'COMPLETED'].includes(row.status) ? 'active' : 'neutral'}>{label(labels.projectStatus, row.status)}</Status> },
        { label: 'Presupuesto', cell: (row) => money(row.budget, row.currency) },
        { label: 'Avance', cell: (row) => <span>{row.progress}%</span> },
        { label: 'Fin', cell: (row) => dayLabel(row.endOn) },
      ]} />}</Data>
    </Panel>
    {editing && <ProjectEditor onClose={() => edit(false)} />}
  </>
}

function ProjectContents({ row }: { row: Project }) {
  const canEdit = useAuth().user!.permissions.includes('projects.write')
  const [edit, setEdit] = useState(false)
  const [task, setTask] = useState<Task | 'new' | null>(null)
  const [delivery, setDelivery] = useState<Deliverable | 'new' | null>(null)
  const [filesError, setFilesError] = useState<unknown>(null)
  const write = useWrite()
  const activeTask = task && task !== 'new' ? task : null
  const activeDelivery = delivery && delivery !== 'new' ? delivery : null
  const path = `/projects/${row.id}`
  const statuses = choices(labels.task)
  function move(taskId: string, status: string) {
    const task = row.tasks.find((item) => item.id === taskId)
    if (task && task.status !== status) write.mutate({ path: `${path}/tasks/${taskId}/status`, method: 'PATCH', data: { status } })
  }
  const taskFields: Field[] = [
    { key: 'title', label: 'Tarea', required: true, wide: true }, { key: 'description', label: 'Descripción', type: 'textarea', wide: true },
    { key: 'assigneeId', label: 'Responsable', type: 'select', choices: options(row.members.map((member) => member.user)) },
    { key: 'dueOn', label: 'Vencimiento', type: 'date' }, { key: 'status', label: 'Estado', type: 'select', choices: statuses, required: true },
  ]
  const deliveryFields: Field[] = [
    { key: 'title', label: 'Entregable', required: true, wide: true },
    { key: 'description', label: 'Descripción', type: 'textarea', wide: true },
    { key: 'dueOn', label: 'Fecha de entrega', type: 'date', required: true }, { key: 'delivered', label: 'Entregado', type: 'check' },
  ]
  return <>
    <Link className="biz-back" to="../proyectos"><ArrowLeft size={16} />Proyectos comerciales</Link>
    <PageTitle title={row.name} description={row.description} actions={canEdit && <Button onClick={() => setEdit(true)}>Editar proyecto</Button>} />
    <Panel>
      <dl className="biz-facts">
        <div><dt>Cliente</dt><dd>{row.client.name}</dd></div><div><dt>Modalidad</dt><dd>{label(labels.project, row.type)}</dd></div>
        <div><dt>Estado</dt><dd><Status>{label(labels.projectStatus, row.status)}</Status></dd></div>
        <div><dt>Presupuesto</dt><dd>{money(row.budget, row.currency)}</dd></div>
        <div><dt>Cronograma</dt><dd>{dayLabel(row.startOn)} a {dayLabel(row.endOn)}</dd></div>
        <div><dt>Avance</dt><dd>{row.progress}% <progress max="100" value={row.progress} aria-label="Avance" /></dd></div>
      </dl>
      {row.scope && <div className="biz-scope"><strong>Alcance</strong><p>{row.scope}</p></div>}
      <div className="biz-team-inline">{row.members.map(({ user, lead }) => <Status key={user.id} tone={lead ? 'active' : 'neutral'}>{user.name}{lead ? ' · Responsable' : ''}</Status>)}</div>
    </Panel>
    <Panel title="Tablero Kanban" actions={canEdit && <Button onClick={() => setTask('new')}><Plus size={16} />Nueva tarea</Button>}>
      <ErrorMessage error={write.error} />
      <div className="biz-kanban">{statuses.map(({ label, value }, index) => {
        const tasks = row.tasks.filter((task) => task.status === value)
        return <section key={value} onDragOver={canEdit ? (event) => event.preventDefault() : undefined}
          onDrop={canEdit ? (event) => { event.preventDefault(); move(event.dataTransfer.getData('text/plain'), value) } : undefined}>
          <h3>{label} <span>{tasks.length}</span></h3>
          {tasks.map((item) => <article key={item.id} draggable={canEdit} onDragStart={(event) => event.dataTransfer.setData('text/plain', item.id)}>
            <strong>{item.title}</strong>{item.description && <p>{item.description}</p>}
            <small>{item.assignee?.name ?? 'Sin asignar'} · {dayLabel(item.dueOn)}</small>
            {canEdit && <div className="biz-actions">
              <Button variant="quiet" onClick={() => setTask(item)}>Editar</Button>
              {index > 0 && <Button aria-label={`Mover a ${statuses[index - 1].label}`} disabled={write.isPending} onClick={() => move(item.id, statuses[index - 1].value)}>←</Button>}
              {index < statuses.length - 1 && <Button aria-label={`Mover a ${statuses[index + 1].label}`} disabled={write.isPending} onClick={() => move(item.id, statuses[index + 1].value)}>→</Button>}
            </div>}
          </article>)}
          {!tasks.length && <Empty>Sin tareas.</Empty>}
        </section>
      })}</div>
    </Panel>
    <Panel title="Entregables" actions={canEdit && <Button onClick={() => setDelivery('new')}><Plus size={16} />Nuevo entregable</Button>}>
      <Table rows={row.deliverables} columns={[
        { label: 'Entregable', cell: (row) => <strong>{row.title}</strong> },
        { label: 'Fecha', cell: (row) => dayLabel(row.dueOn) },
        { label: 'Estado', cell: (row) => <Status tone={row.deliveredAt ? 'active' : 'neutral'}>{row.deliveredAt ? 'Entregado' : 'Pendiente'}</Status> },
        ...(canEdit ? [{ label: 'Acción', cell: (row: Deliverable) => <Button onClick={() => setDelivery(row)}>Editar</Button> }] : []),
      ]} />
    </Panel>
    {row.documents && <Panel title="Documentación" actions={<Link to="../documentacion">Abrir documentación</Link>}>
      <ErrorMessage error={filesError} />
      {row.documents.length ? <ul className="biz-list">{row.documents.map((item) => <li key={item.id}><strong>{item.title}</strong>
        <Button onClick={() => { setFilesError(null); void download(`/documents/${item.id}/download`, item.filename).catch(setFilesError) }}><Download size={15} />Descargar</Button></li>)}</ul> : <Empty>Sin documentos asociados.</Empty>}
    </Panel>}
    {edit && <ProjectEditor row={row} onClose={() => setEdit(false)} />}
    {task && <Editor title={activeTask ? 'Editar tarea' : 'Nueva tarea'} fields={taskFields}
      defaults={{ title: activeTask?.title ?? '', description: activeTask?.description ?? '', assigneeId: activeTask?.assigneeId ?? '', dueOn: isoDay(activeTask?.dueOn), status: activeTask?.status ?? 'TODO' }}
      onClose={() => setTask(null)} onSave={async (data) => { await write.mutateAsync({ path: `${path}/tasks${activeTask ? `/${activeTask.id}` : ''}`,
        method: activeTask ? 'PUT' : 'POST', data: { ...data, assigneeId: data.assigneeId || null, dueOn: data.dueOn || null } }) }} />}
    {delivery && <Editor title={activeDelivery ? 'Editar entregable' : 'Nuevo entregable'} fields={deliveryFields}
      defaults={{ title: activeDelivery?.title ?? '', description: activeDelivery?.description ?? '', dueOn: isoDay(activeDelivery?.dueOn) || limaDay(), delivered: Boolean(activeDelivery?.deliveredAt) }}
      onClose={() => setDelivery(null)} onSave={async (data) => { await write.mutateAsync({ path: `${path}/deliverables${activeDelivery ? `/${activeDelivery.id}` : ''}`, method: activeDelivery ? 'PUT' : 'POST', data }) }} />}
  </>
}

export function ProjectDetail() {
  const { project } = useParams()
  const data = useData<Project>(project ? `/projects/${project}` : null)
  return <Data source={data}>{(row) => <ProjectContents key={row.id} row={row} />}</Data>
}
