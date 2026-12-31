import { useState } from 'react'
import { GripVertical, Plus } from 'lucide-react'
import { choices, dayLabel, isoDay, label, labels, limaDay, LIMA, options, useData, useWrite } from '../business/data'
import { Bars, Button, Data, Editor, Empty, ErrorMessage, Filter, Modal, Panel, RepeatFields, Status, Table, type Values } from '../business/ui'
import { multiline, vocabulary as v, type Comment, type Product, type Roadmap, type Sprint, type Work } from './data'
import { Comments, Facts, line, multiple, number, RecordEditor, select } from './shared'

type Props = { product: Product; path: string; editable: boolean }
const team = (product: Product) => options(product.members.map((row) => row.user))
const choice = <T extends { id: string; title: string }>(rows: T[]) => rows.map(({ id, title }) => ({ value: id, label: title }))

export function RoadmapPanel({ product, path, editable }: Props) {
  const [editing, setEditing] = useState<Roadmap | 'new' | null>(null)
  const row = editing && editing !== 'new' ? editing : undefined
  return <Panel title="Roadmap" actions={editable && <Button onClick={() => setEditing('new')}><Plus size={16} />Agregar etapa</Button>}>
    <ol className="innovation-timeline">{product.roadmap.map((item) => <li key={item.id}>
      <div><strong>{item.title}</strong><div className="biz-muted">{item.startOn || item.endOn ? `${dayLabel(item.startOn)} → ${dayLabel(item.endOn)}` : 'Sin fechas'}{item.assignee && ` · ${item.assignee.name}`}</div>
        {item.milestone && <p className="innovation-copy">{item.milestone}</p>}</div>
      <div className="biz-actions"><Status tone={item.done ? 'active' : 'neutral'}>{item.done ? 'Completada' : 'Pendiente'}</Status>{editable && <Button onClick={() => setEditing(item)}>Editar</Button>}</div>
    </li>)}</ol>
    {editing && <RecordEditor title={row ? 'Editar etapa' : 'Nueva etapa'} path={path + '/roadmap'} id={row?.id} close={() => setEditing(null)}
      fields={[line('title', 'Etapa', 'text', true), number('position', 'Orden', 0, 999), line('milestone', 'Hito', 'textarea'),
        line('startOn', 'Inicio', 'date'), line('endOn', 'Fin', 'date'), select('assigneeId', 'Responsable', team(product), false), line('done', 'Etapa completada', 'check')]}
      defaults={{ title: row?.title ?? '', position: String(row?.position ?? product.roadmap.length), milestone: row?.milestone ?? '', startOn: isoDay(row?.startOn),
        endOn: isoDay(row?.endOn), assigneeId: row?.assigneeId ?? '', done: row?.done ?? false }}
      convert={(data) => ({ ...data, position: Number(data.position), startOn: data.startOn || null, endOn: data.endOn || null, assigneeId: data.assigneeId || null })} />}
  </Panel>
}

function WorkEditor({ product, path, item, close }: { product: Product; path: string; item?: Work; close: () => void }) {
  return <RecordEditor title={item ? 'Editar elemento' : 'Nuevo elemento de backlog'} path={path + '/work'} id={item?.id} close={close} fields={[
    line('title', 'Título', 'text', true), select('kind', 'Tipo', choices(v.work)), select('priority', 'Prioridad', choices(labels.priority)),
    line('description', 'Descripción', 'textarea'), line('acceptance', 'Criterios de aceptación', 'textarea'),
    select('columnId', 'Columna', choice(product.columns)), select('sprintId', 'Sprint', options(product.sprints), false),
    select('assigneeId', 'Responsable', team(product), false), select('parentId', 'Épica', choice(product.tasks.filter((task) => task.kind === 'EPIC' && task.id !== item?.id)), false),
    number('points', 'Story points', 0, 1000), number('progress', 'Avance (%)', 0, 100),
    line('dueOn', 'Vencimiento', 'date'), line('tags', 'Etiquetas (separa con comas)'),
    multiple('dependencies', 'Dependencias', choice(product.tasks.filter((task) => task.id !== item?.id))),
  ]} defaults={{
    title: item?.title ?? '', description: item?.description ?? '', acceptance: item?.acceptance ?? '', kind: item?.kind ?? 'STORY',
    priority: item?.priority ?? 'NORMAL', columnId: item?.columnId ?? product.columns[0]?.id ?? '', sprintId: item?.sprintId ?? '',
    assigneeId: item?.assigneeId ?? '', parentId: item?.parentId ?? '', points: String(item?.points ?? 0), progress: String(item?.progress ?? 0),
    dueOn: isoDay(item?.dueOn), tags: item?.tags.join(', ') ?? '', dependencies: item?.dependencies ?? [],
  }} convert={(data) => ({
    ...data, points: Number(data.points), progress: Number(data.progress), tags: multiline(data.tags), sprintId: data.sprintId || null,
    assigneeId: data.assigneeId || null, parentId: data.parentId || null, dueOn: data.dueOn || null,
  })} />
}

function ColumnsEditor({ product, path, close }: { product: Product; path: string; close: () => void }) {
  const [rows, setRows] = useState<Values[]>(product.columns.map(({ id, title, terminal, position }) => ({ id, title, terminal, position: String(position) })))
  const write = useWrite()
  return <Editor title="Configurar columnas" defaults={{}} fields={[]} onClose={close} onSave={async () => {
    const columns = [...rows].sort((a, b) => Number(a.position) - Number(b.position)).map(({ id, title, terminal }) => ({ id: id || null, title, terminal }))
    await write.mutateAsync({ path: path + '/columns', method: 'PUT', data: { columns } })
  }}>
    <RepeatFields label="Columnas" fields={[line('title', 'Nombre', 'text', true), number('position', 'Orden', 0, 99), line('terminal', 'Columna de cierre', 'check')]}
      rows={rows} onChange={setRows} initial={{ title: '', position: String(rows.length), terminal: false }} min={2} max={20} />
  </Editor>
}

function WorkDetails({ item, path, close }: { item: Work; path: string; close: () => void }) {
  const comments = useData<Comment[]>(`${path}/work/${item.id}/comments`)
  return <Modal title={item.title} onClose={close}>
    <Facts rows={[[ 'Responsable', item.assignee?.name ], ['Vence', dayLabel(item.dueOn)], ['Prioridad', label(labels.priority, item.priority)], ['Avance', `${item.progress}%`]]} />
    {!!item.description && <p className="innovation-copy">{item.description}</p>}
    {!!item.acceptance && <Panel title="Criterios de aceptación"><p className="innovation-copy">{item.acceptance}</p></Panel>}
    <Data source={comments}>{(rows) => <Comments rows={rows} path={path + '/comments'} taskId={item.id} />}</Data>
  </Modal>
}

export function ScrumPanel({ product, path, editable }: Props) {
  const [mode, setMode] = useState<'board' | 'backlog'>('board')
  const [sprint, setSprint] = useState('')
  const [editing, edit] = useState<Work | 'new' | null>(null)
  const [details, detail] = useState<Work | null>(null)
  const [columns, setColumns] = useState(false)
  const write = useWrite()
  const items = product.tasks.filter((item) => !sprint || (sprint === 'none' ? !item.sprintId : item.sprintId === sprint))
  function move(id: string, columnId: string) {
    if (!write.isPending && product.tasks.some((item) => item.id === id && item.columnId !== columnId)) {
      write.mutate({ path: `${path}/work/${id}/column`, method: 'PATCH', data: { columnId } })
    }
  }
  return <Panel title="Backlog y Kanban" actions={editable && <div className="biz-actions">
    <Button onClick={() => setColumns(true)}>Configurar columnas</Button><Button variant="primary" onClick={() => edit('new')}><Plus size={16} />Nuevo elemento</Button>
  </div>}>
    <div className="biz-filters"><Button variant={mode === 'board' ? 'primary' : 'secondary'} onClick={() => setMode('board')}>Tablero</Button>
      <Button variant={mode === 'backlog' ? 'primary' : 'secondary'} onClick={() => setMode('backlog')}>Lista</Button>
      <Filter label="Sprint" value={sprint} onChange={setSprint} choices={[{ value: '', label: 'Todos' }, { value: 'none', label: 'Sin sprint' }, ...options(product.sprints)]} /></div>
    <ErrorMessage error={write.error} />
    {mode === 'backlog' ? <Table rows={items} search={(item) => `${item.title} ${item.tags.join(' ')}`} columns={[
      { label: 'Elemento', cell: (item) => <button className="biz-link" type="button" onClick={() => detail(item)}>{item.title}</button> },
      { label: 'Tipo', cell: (item) => label(v.work, item.kind) }, { label: 'Story points', cell: (item) => item.points },
      { label: 'Prioridad', cell: (item) => label(labels.priority, item.priority) }, { label: 'Vencimiento', cell: (item) => dayLabel(item.dueOn) },
      ...(editable ? [{ label: 'Acción', cell: (item: Work) => <Button onClick={() => edit(item)}>Editar</Button> }] : []),
    ]} /> : <div className="biz-kanban innovation-board">{product.columns.map((column) => {
      const cards = items.filter((item) => item.columnId === column.id)
      return <section key={column.id} onDragOver={(event) => { if (editable) event.preventDefault() }} onDrop={(event) => {
        event.preventDefault()
        if (editable) move(event.dataTransfer.getData('text/plain'), column.id)
      }}><h3>{column.title}<span>{cards.length}</span></h3>
        {cards.length ? cards.map((item) => <article key={item.id} draggable={editable} onDragStart={(event) => event.dataTransfer.setData('text/plain', item.id)}>
          <div className="biz-actions">{editable && <GripVertical size={15} aria-hidden="true" />}<button className="biz-link" type="button" onClick={() => detail(item)}>{item.title}</button></div>
          <small>{label(v.work, item.kind)} · {item.points} pts · {item._count.comments} comentarios</small>
          <Status tone={['HIGH', 'URGENT'].includes(item.priority) ? 'warn' : 'neutral'}>{label(labels.priority, item.priority)}</Status>
          <small>{item.assignee?.name ?? 'Sin responsable'} · {dayLabel(item.dueOn)}</small>
          {!!item.tags.length && <small>{item.tags.join(' · ')}</small>}
          <progress value={item.progress} max={100} aria-label={`Avance ${item.progress}%`} />
          {editable && <><Button onClick={() => edit(item)}>Editar</Button><label className="biz-field">Mover a<select value={column.id} disabled={write.isPending} onChange={(event) => move(item.id, event.target.value)}>
            {product.columns.map((target) => <option key={target.id} value={target.id}>{target.title}</option>)}
          </select></label></>}
        </article>) : <Empty>Sin elementos.</Empty>}
      </section>
    })}</div>}
    {editing && <WorkEditor product={product} path={path} item={editing === 'new' ? undefined : editing} close={() => edit(null)} />}
    {details && <WorkDetails item={details} path={path} close={() => detail(null)} />}
    {columns && <ColumnsEditor product={product} path={path} close={() => setColumns(false)} />}
  </Panel>
}

const clock = new Intl.DateTimeFormat('es-PE', { timeZone: LIMA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
function limaInput(value?: string) { return value ? limaDay(new Date(value)) + 'T' + clock.format(new Date(value)) : '' }

export function SprintsPanel({ product, path, editable }: Props) {
  const [editing, edit] = useState<Sprint | 'new' | null>(null)
  const [current, selectSprint] = useState('')
  const selected = product.sprints.find((row) => row.id === current) ?? product.sprints[0]
  const row = editing && editing !== 'new' ? editing : undefined
  const velocity = product.sprints.filter((row) => row.completedPoints !== null)
  const tasks = product.tasks.filter((item) => item.sprintId === selected?.id)
  return <>
    <Panel title="Sprints" actions={editable && <Button onClick={() => edit('new')}><Plus size={16} />Nuevo sprint</Button>}>
      <Table rows={product.sprints} columns={[
        { label: 'Sprint', cell: (row) => <button className="biz-link" onClick={() => selectSprint(row.id)}>{row.name}</button> },
        { label: 'Periodo', cell: (row) => `${dayLabel(row.startOn)} → ${dayLabel(row.endOn)}` }, { label: 'Capacidad', cell: (row) => `${row.capacity} pts` },
        { label: 'Estado', cell: (row) => <Status>{label(v.sprint, row.status)}</Status> },
        ...(editable ? [{ label: 'Acción', cell: (row: Sprint) => <Button onClick={() => edit(row)}>Editar</Button> }] : []),
      ]} />
    </Panel>
    {selected && <>
      <Panel title={selected.name}><Facts rows={[
        ['Objetivo', selected.goal], ['Tareas', String(tasks.length)], ['Completadas', String(tasks.filter((item) => item.completedAt).length)],
        ['Sprint Review', selected.review], ['Retrospectiva', selected.retrospective],
        ['Reunión de revisión', selected.event ? limaInput(selected.event.startAt).replace('T', ' ') + ' · Lima' : 'Sin programar'],
      ]} /><ul className="biz-list">{tasks.map((item) => <li key={item.id}><strong>{item.title}</strong><small>{item.assignee?.name ?? 'Sin asignar'} · {item.points} pts</small></li>)}</ul></Panel>
      <div className="biz-grid-two">
        <Panel title="Burndown · puntos restantes">{selected.snapshots.length >= 2 ? <Bars rows={selected.snapshots.map((item) => ({ label: dayLabel(item.day), value: item.remaining, display: `${item.remaining} de ${item.total}` }))} /> : <Empty>Se necesitan datos de dos días del sprint.</Empty>}</Panel>
        <Panel title="Velocidad del equipo">{velocity.length >= 2 ? <Bars rows={velocity.map((item) => ({ label: `${item.name} · ${dayLabel(item.endOn)}`, value: item.completedPoints! }))} /> : <Empty>Se necesitan al menos dos sprints cerrados.</Empty>}</Panel>
      </div>
    </>}
    {editing && <RecordEditor title={row ? 'Editar sprint' : 'Nuevo sprint'} path={path + '/sprints'} id={row?.id} close={() => edit(null)}
      fields={[line('name', 'Nombre', 'text', true), line('goal', 'Objetivo', 'textarea', true), line('startOn', 'Inicio', 'date', true), line('endOn', 'Fin', 'date', true),
        number('capacity', 'Capacidad en puntos', 0, 10000), select('status', 'Estado', choices(v.sprint)), line('reviewAt', 'Reunión de revisión (Lima)', 'datetime-local'),
        line('review', 'Sprint Review', 'textarea'), line('retrospective', 'Retrospectiva', 'textarea')]}
      defaults={{ name: row?.name ?? '', goal: row?.goal ?? '', startOn: isoDay(row?.startOn) || limaDay(), endOn: isoDay(row?.endOn) || limaDay(),
        capacity: String(row?.capacity ?? 0), status: row?.status ?? 'PLANNED', review: row?.review ?? '', retrospective: row?.retrospective ?? '', reviewAt: limaInput(row?.event?.startAt) }}
      convert={(data) => ({ ...data, capacity: Number(data.capacity), reviewAt: data.reviewAt ? new Date(String(data.reviewAt) + '-05:00').toISOString() : null })} />}
  </>
}
