import { useState } from 'react'
import { Plus } from 'lucide-react'
import { choices, dayLabel, isoDay, label, labels, limaDay, money, options } from '../business/data'
import { Button, Empty, Filter, Panel, Status, Table } from '../business/ui'
import { vocabulary as v, type Budget, type Deployment, type Product, type Quality, type Release } from './data'
import { line, number, RecordEditor, select } from './shared'

type Props = { product: Product; path: string; editable: boolean }
const team = (product: Product) => options(product.members.map((member) => member.user))

export function QualityPanel({ product, path, editable }: Props) {
  const [kind, setKind] = useState('')
  const [selected, edit] = useState<Quality | 'new' | null>(null)
  const row = selected && selected !== 'new' ? selected : undefined
  return <Panel title="Control de calidad y mantenimiento" actions={editable && <Button onClick={() => edit('new')}><Plus size={15} />Nuevo registro</Button>}>
    <div className="biz-filters"><Filter label="Tipo" value={kind} onChange={setKind} choices={[{ value: '', label: 'Todos' }, ...choices(v.quality)]} /></div>
    <Table rows={product.quality.filter((item) => !kind || item.kind === kind)} search={(row) => row.title} columns={[
      { label: 'Registro', cell: (row) => <details><summary>{row.title}</summary><p>{row.description}</p>{row.evidence && <p className="innovation-copy">{row.evidence}</p>}</details> },
      { label: 'Tipo', cell: (row) => label(v.quality, row.kind) }, { label: 'Severidad', cell: (row) => label(labels.priority, row.severity) },
      { label: 'Responsable', cell: (row) => row.assignee?.name ?? '—' }, { label: 'Vence', cell: (row) => dayLabel(row.dueOn) },
      { label: 'Estado', cell: (row) => <Status tone={['PASSED', 'RESOLVED'].includes(row.status) ? 'active' : row.status === 'FAILED' ? 'danger' : 'neutral'}>{label(v.resolution, row.status)}</Status> },
      ...(editable ? [{ label: 'Acción', cell: (row: Quality) => <Button onClick={() => edit(row)}>Editar</Button> }] : []),
    ]} />
    {selected && <RecordEditor title={row ? 'Editar registro' : 'Nuevo registro'} path={path + '/quality'} id={row?.id} close={() => edit(null)}
      fields={[line('title', 'Título', 'text', true), select('kind', 'Tipo', choices(v.quality)), select('status', 'Estado', choices(v.resolution)),
        select('severity', 'Severidad', choices(labels.priority)), select('assigneeId', 'Responsable', team(product), false),
        line('dueOn', 'Vencimiento', 'date'), line('description', 'Pasos, resultado esperado o descripción', 'textarea'), line('evidence', 'Resultado observado o enlaces de evidencia', 'textarea')]}
      defaults={{ title: row?.title ?? '', kind: row?.kind ?? (kind || 'TEST'), status: row?.status ?? 'OPEN', severity: row?.severity ?? 'NORMAL',
        assigneeId: row?.assigneeId ?? '', dueOn: isoDay(row?.dueOn), description: row?.description ?? '', evidence: row?.evidence ?? '' }}
      convert={(data) => ({ ...data, dueOn: data.dueOn || null, assigneeId: data.assigneeId || null })} />}
  </Panel>
}

export function BudgetPanel({ product, path, editable }: Props) {
  const [selected, edit] = useState<Budget | 'new' | null>(null)
  const row = selected && selected !== 'new' ? selected : undefined
  return <Panel title="Presupuesto y costos de operación" actions={editable && <Button onClick={() => edit('new')}><Plus size={15} />Registrar importe</Button>}>
    <Table rows={product.budgets ?? []} columns={[
      { label: 'Categoría', cell: (row) => row.category }, { label: 'Tipo', cell: (row) => row.actual ? 'Costo registrado' : 'Presupuestado' },
      { label: 'Importe', cell: (row) => money(row.amount, row.currency) }, { label: 'Fecha', cell: (row) => dayLabel(row.recordedOn) },
      { label: 'Notas', cell: (row) => row.notes || '—' },
      ...(editable ? [{ label: 'Acción', cell: (row: Budget) => <Button onClick={() => edit(row)}>Editar</Button> }] : []),
    ]} />
    {selected && <RecordEditor title={row ? 'Editar importe' : 'Nuevo importe'} path={path + '/budgets'} id={row?.id} close={() => edit(null)}
      fields={[line('category', 'Categoría', 'text', true), number('amount', 'Importe', 0, undefined, '0.01'),
        line('currency', 'Moneda ISO 4217', 'text', true), line('recordedOn', 'Fecha', 'date', true), line('actual', 'Costo ejecutado', 'check'), line('notes', 'Notas', 'textarea')]}
      defaults={{ category: row?.category ?? '', amount: row?.amount ?? '', currency: row?.currency ?? 'PEN', recordedOn: isoDay(row?.recordedOn) || limaDay(), actual: row?.actual ?? false, notes: row?.notes ?? '' }}
      convert={(data) => ({ ...data, currency: String(data.currency).toUpperCase() })} />}
  </Panel>
}

export function ReleasesPanel({ product, path, editable }: Props) {
  const [selected, selectRelease] = useState<Release | 'new' | null>(null)
  const [deployment, deploy] = useState<{ release: Release; row?: Deployment } | null>(null)
  const row = selected && selected !== 'new' ? selected : undefined
  const item = deployment?.row
  return <>
    <Panel title="Versiones y despliegues" actions={editable && <Button variant="primary" onClick={() => selectRelease('new')}><Plus size={15} />Nueva versión</Button>}>
      {!product.releases.length && <Empty>Aún no hay versiones registradas.</Empty>}
      <div className="innovation-stack">{product.releases.map((release) => <section className="biz-panel" key={release.id}>
        <header><h2>v{release.version} · {dayLabel(release.releaseOn)}</h2>{editable && <div className="biz-actions">
          <Button onClick={() => selectRelease(release)}>Editar versión</Button><Button onClick={() => deploy({ release })}>Registrar despliegue</Button></div>}</header>
        <p className="innovation-copy">{release.changes}</p>
        <Table rows={release.deployments} columns={[
          { label: 'Ambiente', cell: (row) => label(v.env, row.environment) },
          { label: 'Estado', cell: (row) => <Status tone={row.status === 'SUCCESS' ? 'active' : row.status === 'FAILED' ? 'danger' : 'neutral'}>{label(v.deploy, row.status)}</Status> },
          { label: 'Fecha', cell: (row) => dayLabel(row.deployedOn) }, { label: 'Responsable', cell: (row) => row.owner.name },
          { label: 'Enlaces', cell: (row) => <div className="biz-actions">
            {row.productionUrl && <a href={row.productionUrl} target="_blank" rel="noreferrer">Producción</a>}{row.testUrl && <a href={row.testUrl} target="_blank" rel="noreferrer">Pruebas</a>}
            {row.notes && <details><summary>Notas</summary>{row.notes}</details>}
          </div> },
          ...(editable ? [{ label: 'Acción', cell: (row: Deployment) => <Button onClick={() => deploy({ release, row })}>Editar</Button> }] : []),
        ]} />
      </section>)}</div>
    </Panel>
    {selected && <RecordEditor title={row ? 'Editar versión' : 'Nueva versión'} path={path + '/releases'} id={row?.id} close={() => selectRelease(null)}
      fields={[line('version', 'Versión semántica', 'text', true), line('releaseOn', 'Fecha de lanzamiento', 'date', true), line('changes', 'Cambios de la versión', 'textarea', true)]}
      defaults={{ version: row?.version ?? '1.0.0', releaseOn: isoDay(row?.releaseOn) || limaDay(), changes: row?.changes ?? '' }} />}
    {deployment && <RecordEditor title={item ? 'Editar despliegue' : 'Registrar despliegue'} path={`${path}/releases/${deployment.release.id}/deployments`} id={item?.id} close={() => deploy(null)}
      fields={[select('environment', 'Ambiente', choices(v.env)), select('status', 'Estado', choices(v.deploy)), select('ownerId', 'Responsable', team(product)),
        line('deployedOn', 'Fecha', 'date', true), line('productionUrl', 'URL de producción', 'url'), line('testUrl', 'URL de pruebas', 'url'), line('notes', 'Notas', 'textarea')]}
      defaults={{ environment: item?.environment ?? 'TEST', status: item?.status ?? 'PLANNED', ownerId: item?.ownerId ?? product.ownerId,
        deployedOn: isoDay(item?.deployedOn) || limaDay(), productionUrl: item?.productionUrl ?? '', testUrl: item?.testUrl ?? '', notes: item?.notes ?? '' }}
      convert={(data) => ({ ...data, productionUrl: data.productionUrl || null, testUrl: data.testUrl || null })} />}
  </>
}
