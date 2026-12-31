import { useState } from 'react'
import { Download, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { download } from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import { choices, dayLabel, isoDay, label, labels, limaDay, money, options, useData, useWrite, type Client, type Quotation } from './data'
import { Button, Data, Editor, ErrorMessage, Filter, Modal, PageTitle, Panel, RepeatFields, Status, Table, type Field, type Values } from './ui'

const lineFields: Field[] = [
  { key: 'description', label: 'Servicio', required: true, wide: true },
  { key: 'quantity', label: 'Cantidad', type: 'number', min: 0.01, step: '0.01', required: true },
  { key: 'unitPrice', label: 'Precio unitario', type: 'number', min: 0, step: '0.01', required: true },
]

function QuoteEditor({ row, onClose }: { row?: Quotation; onClose: () => void }) {
  const clients = useData<Client[]>('/clients?state=all')
  const [items, setItems] = useState<Values[]>(row?.items.map(({ description, quantity, unitPrice }) => ({ description, quantity, unitPrice })) ?? [{ description: '', quantity: '1', unitPrice: '' }])
  const write = useWrite()
  const fields: Field[] = [
    { key: 'title', label: 'Título', required: true, wide: true },
    { key: 'clientId', label: 'Cliente', type: 'select', choices: options(clients.data?.filter((client) => !client.archivedAt || row?.clientId === client.id)), required: true },
    { key: 'status', label: 'Estado', type: 'select', choices: choices(labels.quote), required: true },
    { key: 'validUntil', label: 'Válida hasta', type: 'date', required: true },
    { key: 'currency', label: 'Moneda (ISO 4217)', required: true },
    { key: 'discountPct', label: 'Descuento (%)', type: 'number', min: 0, max: 100, step: '0.01', required: true },
    { key: 'taxPct', label: 'Impuesto (%)', type: 'number', min: 0, max: 100, step: '0.01', required: true },
    { key: 'notes', label: 'Condiciones', type: 'textarea', wide: true },
  ]
  return <Editor title={row ? 'Editar cotización' : 'Nueva cotización'} fields={fields}
    defaults={{ title: row?.title ?? '', clientId: row?.clientId ?? '', status: row?.status ?? 'DRAFT', validUntil: isoDay(row?.validUntil) || limaDay(),
      currency: row?.currency ?? 'PEN', discountPct: row?.discountPct ?? '0', taxPct: row?.taxPct ?? '0', notes: row?.notes ?? '' }}
    onClose={onClose} onSave={async (values) => {
      await write.mutateAsync({ path: row ? `/quotations/${row.id}` : '/quotations', method: row ? 'PUT' : 'POST',
        data: { ...values, currency: String(values.currency).toUpperCase(), items } })
    }}>
    <RepeatFields label="Servicios" fields={lineFields} rows={items} onChange={setItems} initial={{ description: '', quantity: '1', unitPrice: '' }} min={1} max={50} />
  </Editor>
}

export function QuotationsPage() {
  const user = useAuth().user!
  const canEdit = user.permissions.includes('quotations.write')
  const convert = canEdit && user.permissions.includes('projects.write')
  const rows = useData<Quotation[]>('/quotations')
  const [editing, edit] = useState<Quotation | 'new' | null>(null)
  const [selected, select] = useState<Quotation | null>(null)
  const [converting, setConverting] = useState<Quotation | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState<unknown>(null)
  const write = useWrite()
  const navigate = useNavigate()
  const pdf = (row: Quotation) => { setError(null); void download(`/quotations/${row.id}/pdf`, `cotizacion-${row.id.slice(0, 8)}.pdf`).catch(setError) }
  return <>
    <PageTitle title="Cotizaciones" description="Servicios, condiciones comerciales y conversión a proyectos." actions={canEdit && <Button variant="primary" onClick={() => edit('new')}><Plus size={17} />Nueva cotización</Button>} />
    <Panel>
      <div className="biz-filters"><Filter label="Estado" value={status} onChange={setStatus} choices={[{ value: '', label: 'Todos' }, ...choices(labels.quote)]} /></div>
      <ErrorMessage error={error} />
      <Data source={rows}>{(rows) => <Table rows={rows.filter((row) => !status || row.status === status)} search={(row) => `${row.title} ${row.client.name}`} columns={[
        { label: 'Cotización', cell: (row) => <button type="button" className="biz-link" onClick={() => select(row)}>{row.title}</button> },
        { label: 'Cliente', cell: (row) => row.client.name }, { label: 'Total', cell: (row) => money(row.totals.total, row.currency) },
        { label: 'Vigencia', cell: (row) => dayLabel(row.validUntil) },
        { label: 'Estado', cell: (row) => <Status tone={row.status === 'APPROVED' ? 'active' : 'neutral'}>{label(labels.quote, row.status)}</Status> },
        { label: 'Acciones', cell: (row) => <div className="biz-actions">
          <Button onClick={() => pdf(row)}><Download size={15} />PDF</Button>
          {canEdit && !row.projectId && <Button onClick={() => edit(row)}>Editar</Button>}
          {row.projectId && user.permissions.includes('projects.read') && <Link to={`../proyectos/${row.projectId}`}>Ver proyecto</Link>}
          {convert && !row.projectId && row.status === 'APPROVED' && <Button variant="primary" onClick={() => setConverting(row)}>Convertir</Button>}
        </div> },
      ]} />}</Data>
    </Panel>
    {editing && <QuoteEditor row={editing === 'new' ? undefined : editing} onClose={() => edit(null)} />}
    {selected && <Modal title={selected.title} onClose={() => select(null)}>
      <p>{selected.client.name} · Válida hasta el {dayLabel(selected.validUntil)}</p>
      <ul className="biz-list">{selected.items.map((line, index) => <li key={index}><strong>{line.description}</strong><span>{line.quantity} × {money(line.unitPrice, selected.currency)}</span></li>)}</ul>
      <dl className="biz-facts">{Object.entries({ Subtotal: selected.totals.subtotal, Descuento: selected.totals.discount, Impuesto: selected.totals.tax, Total: selected.totals.total }).map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{money(value, selected.currency)}</dd></div>)}</dl>
      {selected.notes && <p>{selected.notes}</p>}<Button onClick={() => pdf(selected)}><Download size={16} />Descargar PDF</Button>
    </Modal>}
    {converting && <Editor title={`Convertir · ${converting.title}`} submit="Crear proyecto" fields={[
      { key: 'type', label: 'Modalidad', type: 'select', choices: choices(labels.project), required: true },
      { key: 'startOn', label: 'Inicio', type: 'date', required: true }, { key: 'endOn', label: 'Fin', type: 'date', required: true },
    ]} defaults={{ type: 'INTERNAL', startOn: limaDay(), endOn: limaDay() }} onClose={() => setConverting(null)} onSave={async (data) => {
      const project = await write.mutateAsync({ path: `/quotations/${converting.id}/project`, method: 'POST', data }) as { id: string }
      navigate(`../proyectos/${project.id}`)
    }} />}
  </>
}
