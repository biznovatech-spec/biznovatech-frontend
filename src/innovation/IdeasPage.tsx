import { useState } from 'react'
import { ArrowLeft, Plus, SlidersHorizontal } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { choices, dateTime, dayLabel, label, limaDay, options, useData, useWrite, type Named } from '../business/data'
import { Button, Data, Editor, Empty, ErrorMessage, Filter, PageTitle, Panel, RepeatFields, Status, Table, type Values } from '../business/ui'
import { apiRoot, multiline, root, vocabulary as v, type Criterion, type Idea } from './data'
import { Comments, Facts, line, multiple, number, Resources, select, Wizard, type Step } from './shared'

const path = apiRoot + '/ideas'
const editable = ['DRAFT', 'CHANGES', 'POSTPONED', 'REJECTED']
const grouped: Step[] = [
  { title: 'Alcance', fields: [
    line('functions', 'Funcionalidades principales', 'textarea'), line('mvp', 'Alcance del MVP', 'textarea'),
    line('future', 'Funcionalidades futuras', 'textarea'), line('platforms', 'Plataformas objetivo (separa con comas)'),
  ] },
  { title: 'Negocio', fields: [
    line('revenue', 'Fuentes de ingresos', 'textarea'), line('monetization', 'Modelos de monetización (separa con comas)'),
    number('price', 'Precio estimado (PEN)', 0, undefined, '0.01', false), line('market', 'Mercado objetivo', 'textarea'),
    line('acquisition', 'Estrategia de captación', 'textarea'), line('scale', 'Potencial de escalabilidad', 'textarea'),
  ] },
  { title: 'Proyecciones', fields: [
    ...[['investment', 'Inversión inicial'], ['development', 'Desarrollo'], ['infrastructure', 'Infraestructura'], ['marketing', 'Marketing'],
      ['maintenance', 'Mantenimiento'], ['expectedRevenue', 'Ingresos previstos']].map(([key, name]) => number(key, name + ' estimados (PEN)', 0, undefined, '0.01', false)),
    ...[['optimistic', 'Escenario optimista'], ['moderate', 'Escenario moderado'], ['conservative', 'Escenario conservador'],
      ['breakEven', 'Punto de equilibrio'], ['recovery', 'Recuperación de la inversión']].map(([key, name]) => line(key, name, 'textarea')),
  ] },
  { title: 'Viabilidad', fields: [
    line('technologies', 'Tecnologías (separa con comas)'), line('complexity', 'Complejidad'), line('people', 'Recursos humanos'),
    line('time', 'Tiempo estimado'), line('dependencies', 'Dependencias externas', 'textarea'), line('risks', 'Riesgos técnicos y comerciales', 'textarea'),
  ] },
]
const overview = [
  line('problem', 'Problema que resuelve', 'textarea'), line('audience', 'Público objetivo', 'textarea'),
  line('value', 'Propuesta de valor', 'textarea'), line('differentiation', 'Diferenciación frente a competidores', 'textarea'),
]
const briefFields = [...overview, ...grouped.flatMap((step) => step.fields)]
const arrayKeys = ['platforms', 'monetization', 'technologies']

function IdeaEditor({ row, onClose }: { row?: Idea; onClose: () => void }) {
  const people = useData<Named[]>('/team/directory')
  const write = useWrite()
  const navigate = useNavigate()
  const first: Step = { title: 'Propuesta', fields: [line('name', 'Nombre', 'text', true), line('category', 'Categoría', 'text', true),
    line('description', 'Descripción', 'textarea', true), multiple('authorIds', 'Coautores', options(people.data)), ...overview] }
  const existing = Object.fromEntries(briefFields.map(({ key }) => {
    const value = row?.brief[key]
    return [key, Array.isArray(value) ? value.join(', ') : value ?? '']
  }))
  return <Wizard title={row ? 'Editar idea' : 'Registrar idea'} steps={[first, ...grouped]} defaults={{
    ...existing, name: row?.name ?? '', category: row?.category ?? '', description: row?.description ?? '',
    authorIds: row?.authors.map((part) => part.userId) ?? [],
  }} onClose={onClose} onSave={async ({ name, category, description, authorIds, ...rest }) => {
    const data = { name, category, description, authorIds, brief: Object.fromEntries(briefFields.map(({ key }) => [key, arrayKeys.includes(key) ? multiline(rest[key]) : rest[key] ?? ''])) }
    const saved = await write.mutateAsync({ path: row ? `${path}/${row.id}` : path, method: row ? 'PUT' : 'POST', data }) as Idea
    if (!row) navigate(`${root}/ideas/${saved.id}`)
  }} />
}

function SettingsEditor({ onClose }: { onClose: () => void }) {
  const source = useData<{ criteria: Criterion[]; approvals: number | null }>(path + '/settings')
  return <Data source={source}>{(settings) => <SettingsForm {...settings} onClose={onClose} />}</Data>
}

function SettingsForm({ criteria, approvals, onClose }: { criteria: Criterion[]; approvals: number | null; onClose: () => void }) {
  const [rows, setRows] = useState<Values[]>(criteria.map(({ key, label, weight }) => ({ key, label, weight: String(weight) })))
  const write = useWrite()
  return <Editor title="Evaluación y regla de aprobación" fields={[number('approvals', 'Votos requeridos (vacío para mayoría)', 1, 100, '1', false)]}
    defaults={{ approvals: approvals === null ? '' : String(approvals) }} onClose={onClose} onSave={async (data) => {
      await write.mutateAsync({ path: path + '/settings', method: 'PUT', data: { approvals: data.approvals ? Number(data.approvals) : null,
        criteria: rows.map((row, index) => ({ key: row.key || `criterion-${index}-${Date.now()}`, label: row.label, weight: Number(row.weight) })) } })
    }}>
    <p className="biz-muted">La configuración se aplica al iniciar nuevas rondas.</p>
    <RepeatFields label="Criterios" rows={rows} onChange={setRows} fields={[line('label', 'Nombre', 'text', true), number('weight', 'Peso', 1, 100)]} initial={{ label: '', weight: '1' }} min={1} max={20} />
  </Editor>
}

export function IdeasPage() {
  const user = useAuth().user!
  const source = useData<Idea[]>(path)
  const [newIdea, create] = useState(false)
  const [settings, configure] = useState(false)
  const [status, setStatus] = useState('')
  return <>
    <PageTitle title="Banco de ideas" description="Propuestas de productos, evaluaciones y decisiones de los socios." actions={<>
      {user.permissions.includes('innovation.approve') && <Button onClick={() => configure(true)}><SlidersHorizontal size={16} />Configurar evaluación</Button>}
      {user.permissions.includes('innovation.ideas') && <Button variant="primary" onClick={() => create(true)}><Plus size={16} />Nueva idea</Button>}
    </>} />
    <Panel><div className="biz-filters"><Filter label="Estado" value={status} onChange={setStatus} choices={[{ value: '', label: 'Todos' }, ...choices(v.idea)]} /></div>
      <Data source={source}>{(rows) => <Table rows={rows.filter((row) => !status || row.status === status)} search={(row) => `${row.name} ${row.category}`} columns={[
        { label: 'Idea', cell: (row) => <Link className="biz-link" to={`${root}/ideas/${row.id}`}>{row.name}</Link> },
        { label: 'Categoría', cell: (row) => row.category }, { label: 'Autores', cell: (row) => row.authors.map(({ user }) => user.name).join(', ') },
        { label: 'Estado', cell: (row) => <Status tone={['APPROVED', 'CONVERTED'].includes(row.status) ? 'active' : 'neutral'}>{label(v.idea, row.status)}</Status> },
        { label: 'Actualización', cell: (row) => dayLabel(row.updatedAt) },
      ]} />}</Data>
    </Panel>
    {newIdea && <IdeaEditor onClose={() => create(false)} />}
    {settings && <SettingsEditor onClose={() => configure(false)} />}
  </>
}

function IdeaContents({ row }: { row: Idea }) {
  const user = useAuth().user!
  const write = useWrite()
  const navigate = useNavigate()
  const url = `${path}/${row.id}`
  const own = editable.includes(row.status) && user.permissions.includes('innovation.ideas') && row.authors.some((item) => item.userId === user.id)
  const deliberating = ['PROPOSED', 'EVALUATION'].includes(row.status)
  const canVote = deliberating && user.roleKey === 'PARTNER' && user.permissions.includes('innovation.vote')
  const [screen, open] = useState<'edit' | 'score' | 'vote' | 'convert' | null>(null)
  const currentEvaluation = row.evaluations.find((item) => item.round === row.round && item.user.id === user.id)
  const currentVote = row.votes.find((item) => item.round === row.round && item.user.id === user.id)
  const close = () => open(null)
  return <>
    <Link className="biz-back" to={root + '/ideas'}><ArrowLeft size={16} />Banco de ideas</Link>
    <PageTitle title={row.name} description={row.description} actions={<>
      {own && <><Button onClick={() => open('edit')}>Editar idea</Button><Button variant="primary" disabled={write.isPending} onClick={() => write.mutate({ path: url + '/submit', method: 'POST' })}>Enviar a evaluación</Button></>}
      {canVote && <><Button onClick={() => open('score')}>Evaluar</Button><Button variant="primary" onClick={() => open('vote')}>Votar</Button></>}
      {row.status === 'APPROVED' && user.permissions.includes('innovation.approve') && <Button variant="primary" onClick={() => open('convert')}>Convertir en proyecto</Button>}
      {row.product && <Link className="biz-button" to={`${root}/desarrollo/${row.product.id}`}>Ver proyecto</Link>}
    </>} />
    <ErrorMessage error={write.error} />
    <Panel><Facts rows={[
      ['Estado', <Status>{label(v.idea, row.status)}</Status>], ['Categoría', row.category],
      ['Autores', row.authors.map(({ user }) => user.name).join(', ')], ['Ronda', row.round ? String(row.round) : 'Sin iniciar'],
      ['Puntaje consolidado', row.score == null ? 'Sin evaluaciones' : `${row.score} de 5`], ['Votos requeridos', row.approvals ? String(row.approvals) : '—'],
    ]} /></Panel>
    <div className="biz-grid-two">
      {[{ title: 'Propuesta de valor', fields: overview }, ...grouped].map((step) => <Panel key={step.title} title={step.title}>
        {step.title === 'Proyecciones' && <p className="biz-muted">Estimaciones de planificación en soles.</p>}
        <dl className="innovation-brief">{step.fields.filter(({ key }) => row.brief[key]?.length).map(({ key, label }) => <div key={key}><dt>{label.split(' (separa')[0]}</dt><dd>{Array.isArray(row.brief[key]) ? (row.brief[key] as string[]).join(', ') : row.brief[key]}</dd></div>)}</dl>
        {!step.fields.some(({ key }) => row.brief[key]?.length) && <Empty>Sin información registrada.</Empty>}
      </Panel>)}
    </div>
    <div className="biz-grid-two">
      <Panel title="Evaluaciones individuales"><Table rows={row.evaluations} columns={[
        { label: 'Socio', cell: (item) => item.user.name }, { label: 'Ronda', cell: (item) => item.round },
        { label: 'Puntaje', cell: (item) => `${item.weightedScore} / 5` }, { label: 'Detalle', cell: (item) => <details><summary>Ver criterios</summary>{Object.entries(item.scores).map(([key, score]) => <p key={key}>{row.criteria?.find((criterion) => criterion.key === key)?.label ?? key} · {score}</p>)}<p>{item.comment}</p></details> },
      ]} /></Panel>
      <Panel title="Decisiones"><Table rows={row.votes} columns={[
        { label: 'Socio', cell: (item) => item.user.name }, { label: 'Ronda', cell: (item) => item.round },
        { label: 'Decisión', cell: (item) => label(v.decision, item.decision) }, { label: 'Fecha', cell: (item) => dateTime(item.updatedAt) },
        { label: 'Observación', cell: (item) => item.comment || '—' },
      ]} /></Panel>
    </div>
    <Resources target="idea" id={row.id} editable={own} />
    <Panel title="Comentarios"><Comments rows={row.comments} path={url + '/comments'} /></Panel>
    {screen === 'edit' && <IdeaEditor row={row} onClose={close} />}
    {screen === 'score' && <Editor title="Evaluación individual" fields={[...(row.criteria ?? []).map((item) => number(item.key, `${item.label} · peso ${item.weight}`, 1, 5)), line('comment', 'Comentario', 'textarea')]}
      defaults={{ ...Object.fromEntries((row.criteria ?? []).map(({ key }) => [key, String(currentEvaluation?.scores[key] ?? '')])), comment: currentEvaluation?.comment ?? '' }} onClose={close}
      onSave={async ({ comment, ...scores }) => { await write.mutateAsync({ path: url + '/evaluation', method: 'PUT', data: { comment, scores: Object.fromEntries(Object.entries(scores).map(([key, score]) => [key, Number(score)])) } }) }} />}
    {screen === 'vote' && <Editor title="Registrar decisión" fields={[select('decision', 'Decisión', choices(v.decision)), line('comment', 'Observaciones', 'textarea')]}
      defaults={{ decision: currentVote?.decision ?? '', comment: currentVote?.comment ?? '' }} onClose={close}
      onSave={async (data) => { await write.mutateAsync({ path: url + '/vote', method: 'PUT', data }) }} />}
    {screen === 'convert' && <Editor title="Crear proyecto desde la idea" fields={[select('type', 'Clasificación', choices(v.type)), line('startOn', 'Inicio', 'date', true), line('launchOn', 'Lanzamiento estimado', 'date', true)]}
      defaults={{ type: 'COMMERCIAL', startOn: limaDay(), launchOn: limaDay() }} onClose={close} onSave={async (data) => {
        const product = await write.mutateAsync({ path: url + '/product', method: 'POST', data }) as Named
        navigate(`${root}/desarrollo/${product.id}`)
      }} />}
  </>
}

export function IdeaDetail() {
  const { idea } = useParams()
  const source = useData<Idea>(idea ? `${path}/${idea}` : null)
  return <Data source={source}>{(row) => <IdeaContents key={row.id} row={row} />}</Data>
}
