import { useState } from 'react'
import { ArrowLeft, Plus } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { choices, dayLabel, isoDay, label, limaDay, options, useData, useWrite, type Named } from '../business/data'
import { Button, Data, Editor, ErrorMessage, Filter, PageTitle, Panel, Status, Table } from '../business/ui'
import { apiRoot, multiline, root, vocabulary as v, type Product } from './data'
import { Comments, Facts, line, Logo, multiple, Resources, select, Wizard } from './shared'
import { RoadmapPanel, ScrumPanel, SprintsPanel } from './Planning'
import { BudgetPanel, QualityPanel, ReleasesPanel } from './Operations'

const path = apiRoot + '/products'
const models = ['Suscripciones', 'Comisiones por transacción', 'Publicidad', 'Licencias', 'Freemium', 'Pago único', 'Servicios adicionales']

function ProductEditor({ row, close }: { row?: Product; close: () => void }) {
  const { user } = useAuth()
  const people = useData<Named[]>('/team/directory')
  const write = useWrite()
  const navigate = useNavigate()
  return <Wizard title={row ? 'Editar proyecto' : 'Nuevo proyecto tecnológico'} onClose={close}
    steps={[
      { title: 'Información', fields: [line('name', 'Nombre', 'text', true), line('logoUrl', 'URL del logo', 'url'), line('description', 'Descripción', 'textarea', true),
        select('type', 'Clasificación', choices(v.type)), line('internalUse', 'También disponible para uso interno', 'check')] },
      { title: 'Planificación', fields: [line('objectives', 'Objetivos', 'textarea'), line('scope', 'Alcance', 'textarea'), line('audience', 'Público objetivo', 'textarea'),
        select('ownerId', 'Responsable del producto', options(people.data)), multiple('memberIds', 'Equipo de desarrollo', options(people.data)),
        line('startOn', 'Inicio', 'date', true), line('launchOn', 'Lanzamiento estimado', 'date', true)] },
      { title: 'Tecnología y negocio', fields: [line('technology', 'Tecnologías (separa con comas)'), line('repositories', 'URLs de repositorios (una por línea)', 'textarea'),
        multiple('standardModels', 'Modelos de monetización', models.map((value) => ({ value, label: value }))), line('models', 'Otros modelos separados por comas')] },
    ]} defaults={{
      name: row?.name ?? '', logoUrl: row?.logoUrl ?? '', description: row?.description ?? '', type: row?.type ?? 'COMMERCIAL', internalUse: row?.internalUse ?? false,
      objectives: row?.objectives ?? '', scope: row?.scope ?? '', audience: row?.audience ?? '', ownerId: row?.ownerId ?? user!.id,
      memberIds: row?.members.map((item) => item.userId) ?? [], startOn: isoDay(row?.startOn) || limaDay(), launchOn: isoDay(row?.launchOn) || limaDay(),
      technology: row?.technology.join(', ') ?? '', repositories: row?.repositories.join('\n') ?? '',
      standardModels: row?.businessModels.map((item) => item.name).filter((name) => models.includes(name)) ?? [],
      models: row?.businessModels.map((item) => item.name).filter((name) => !models.includes(name)).join(', ') ?? '',
    }} onSave={async ({ standardModels, models, technology, repositories, ...data }) => {
      const product = await write.mutateAsync({ path: row ? `${path}/${row.id}` : path, method: row ? 'PUT' : 'POST',
        data: { ...data, logoUrl: data.logoUrl || null, technology: multiline(technology), repositories: multiline(repositories), models: [...(standardModels as string[]), ...multiline(models)] } }) as Product
      if (!row) navigate(`${root}/desarrollo/${product.id}`)
    }} />
}

export function ProductsPage() {
  const canEdit = useAuth().user!.permissions.includes('innovation.develop')
  const source = useData<Product[]>(path)
  const [editing, edit] = useState(false)
  const [type, setType] = useState('')
  return <>
    <PageTitle title="Desarrollo" description="Planificación, Scrum, calidad y operación de productos propios." actions={canEdit && <Button variant="primary" onClick={() => edit(true)}><Plus size={16} />Nuevo proyecto</Button>} />
    <Panel><div className="biz-filters"><Filter label="Clasificación" value={type} onChange={setType} choices={[{ value: '', label: 'Todas' }, ...choices(v.type)]} /></div>
      <Data source={source}>{(rows) => <Table rows={rows.filter((row) => !type || row.type === type)} search={(row) => row.name} columns={[
        { label: 'Producto', cell: (row) => <Link className="biz-link" to={`${root}/desarrollo/${row.id}`}>{row.name}</Link> },
        { label: 'Clasificación', cell: (row) => label(v.type, row.type) }, { label: 'Responsable', cell: (row) => row.owner.name },
        { label: 'Estado', cell: (row) => <Status>{label(v.product, row.status)}</Status> }, { label: 'Lanzamiento', cell: (row) => dayLabel(row.launchOn) },
      ]} />}</Data>
    </Panel>
    {editing && <ProductEditor close={() => edit(false)} />}
  </>
}

function ProductContents({ row }: { row: Product }) {
  const user = useAuth().user!
  const canEdit = user.permissions.includes('innovation.develop')
  const budget = user.permissions.some((permission) => ['innovation.budget', 'innovation.finance'].includes(permission))
  const write = useWrite()
  const [edit, setEdit] = useState<'details' | 'status' | null>(null)
  const [tab, setTab] = useState('roadmap')
  const url = `${path}/${row.id}`
  const views = { roadmap: 'Roadmap', board: 'Backlog y Kanban', sprints: 'Sprints', quality: 'Calidad y operación', releases: 'Versiones y despliegues', docs: 'Documentación', ...(budget ? { budget: 'Presupuesto' } : {}) }
  return <>
    <Link className="biz-back" to={root + '/desarrollo'}><ArrowLeft size={16} />Desarrollo</Link>
    <PageTitle title={row.name} description={row.description} actions={canEdit && <>
      <Button onClick={() => setEdit('details')}>Editar proyecto</Button><Button onClick={() => setEdit('status')}>Cambiar estado</Button>
    </>} />
    <Panel><div className="innovation-identity"><Logo url={row.logoUrl} title={row.name} /><Facts rows={[
      ['Clasificación', label(v.type, row.type)], ['Estado operativo', <Status>{label(v.product, row.status)}</Status>], ['Responsable', row.owner.name],
      ['Equipo', row.members.map(({ user }) => user.name).join(', ')], ['Inicio', dayLabel(row.startOn)], ['Lanzamiento estimado', dayLabel(row.launchOn)],
      ['Idea original', row.idea ? <Link to={`${root}/ideas/${row.idea.id}`}>{row.idea.name}</Link> : 'Proyecto directo'],
      ['Monetización', row.businessModels.map((item) => item.name).join(', ')], ['Público objetivo', row.audience], ['Tecnologías', row.technology.join(', ')],
    ]} /></div>
      {(row.objectives || row.scope) && <dl className="innovation-brief"><div><dt>Objetivos</dt><dd>{row.objectives || '—'}</dd></div><div><dt>Alcance</dt><dd>{row.scope || '—'}</dd></div></dl>}
      {!!row.repositories.length && <div className="biz-team-inline">{row.repositories.map((url, index) => <a key={url + index} href={url} target="_blank" rel="noreferrer">Repositorio {index + 1}</a>)}</div>}
    </Panel>
    <div className="innovation-tabs" role="group" aria-label="Secciones del proyecto">{Object.entries(views).map(([key, name]) => <Button key={key} variant={tab === key ? 'primary' : 'secondary'} aria-pressed={tab === key} onClick={() => setTab(key)}>{name}</Button>)}</div>
    {tab === 'roadmap' && <RoadmapPanel product={row} path={url} editable={canEdit} />}
    {tab === 'board' && <ScrumPanel product={row} path={url} editable={canEdit} />}
    {tab === 'sprints' && <SprintsPanel product={row} path={url} editable={user.permissions.includes('innovation.sprints')} />}
    {tab === 'quality' && <QualityPanel product={row} path={url} editable={canEdit} />}
    {tab === 'releases' && <ReleasesPanel product={row} path={url} editable={user.permissions.includes('innovation.deploy')} />}
    {tab === 'docs' && <Resources target="product" id={row.id} editable={canEdit} />}
    {tab === 'budget' && budget && <BudgetPanel product={row} path={url} editable={user.permissions.includes('innovation.budget')} />}
    <ErrorMessage error={write.error} />
    <Panel title="Actividad del equipo"><Comments rows={row.comments} path={url + '/comments'} /></Panel>
    {edit === 'details' && <ProductEditor row={row} close={() => setEdit(null)} />}
    {edit === 'status' && <Editor title="Estado del producto" fields={[select('status', 'Estado', choices(v.product))]} defaults={{ status: row.status }} onClose={() => setEdit(null)}
      onSave={async (data) => { await write.mutateAsync({ path: url + '/status', method: 'PATCH', data }) }} />}
  </>
}

export function ProductDetail() {
  const { product } = useParams()
  const source = useData<Product>(product ? `${path}/${product}` : null)
  return <Data source={source}>{(row) => <ProductContents key={row.id} row={row} />}</Data>
}
