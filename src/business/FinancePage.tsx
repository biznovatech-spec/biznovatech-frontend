import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { choices, dayLabel, isoDay, limaDay, money, monthStart, options, query, useData, useWrite, type Category, type Entry, type Finance, type Money } from './data'
import { Button, Data, Editor, Empty, Filter, PageTitle, Panel, Status, Table, type Field } from './ui'

export function Period({ from, to, set }: { from: string; to: string; set: (from: string, to: string) => void }) {
  return <div className="biz-filters">
    <label className="biz-filter">Desde<input aria-label="Desde" type="date" value={from} max={to} onChange={(event) => { if (event.target.value) set(event.target.value, to) }} /></label>
    <label className="biz-filter">Hasta<input aria-label="Hasta" type="date" value={to} min={from} onChange={(event) => { if (event.target.value) set(from, event.target.value) }} /></label>
  </div>
}

export function FinanceCards({ results }: { results: Money[] }) {
  return results.length ? <div className="biz-kpis">{results.flatMap((row) => [
    ['Ingresos', row.income], ['Egresos', row.expense], ['Resultado', row.net], ['Cuentas por cobrar', row.receivable], ['Cuentas por pagar', row.payable],
  ].map(([label, amount]) => <div className="biz-kpi" key={label + row.currency}><span>{label}</span><strong>{money(amount, row.currency)}</strong></div>))}</div> : <Empty>No hay movimientos en este periodo.</Empty>
}

export function FinancePage() {
  const canEdit = useAuth().user!.permissions.includes('finances.write')
  const [range, setRange] = useState({ from: monthStart(), to: limaDay() })
  const [kind, setKind] = useState<'INCOME' | 'EXPENSE'>('INCOME')
  const [status, setStatus] = useState('')
  const [editing, edit] = useState<Entry | 'new' | null>(null)
  const [category, addCategory] = useState(false)
  const source = useData<Finance>(query('/finances', range))
  const categories = useData<Category[]>('/finances/categories')
  const write = useWrite()
  const row = editing && editing !== 'new' ? editing : null
  const fields: Field[] = [
    { key: 'description', label: 'Concepto', required: true, wide: true },
    { key: 'categoryId', label: 'Categoría', type: 'select', required: true, choices: options(categories.data?.filter((item) => item.kind === kind)) },
    { key: 'projectId', label: 'Proyecto asociado', type: 'select', choices: options(source.data?.projects) },
    { key: 'amount', label: 'Importe', type: 'number', min: 0.01, step: '0.01', required: true },
    { key: 'currency', label: 'Moneda (ISO 4217)', required: true },
    { key: 'bookedOn', label: 'Fecha de registro', type: 'date', required: true },
    { key: 'dueOn', label: 'Vencimiento', type: 'date', required: true },
    { key: 'settledOn', label: kind === 'INCOME' ? 'Fecha de cobro' : 'Fecha de pago', type: 'date', hint: 'Deja en blanco mientras esté pendiente.' },
  ]
  return <>
    <PageTitle title="Finanzas" description="Movimientos internos, cuentas pendientes y rentabilidad por proyecto." actions={canEdit && <>
      <Button onClick={() => addCategory(true)}>Nueva categoría</Button><Button variant="primary" onClick={() => edit('new')}><Plus size={17} />Nuevo movimiento</Button>
    </>} />
    <Period {...range} set={(from, to) => setRange({ from, to })} />
    <Data source={source}>{(data) => <>
      <FinanceCards results={data.totals} />
      <Panel title="Movimientos">
        <div className="biz-filters">
          <Filter label="Tipo" value={kind} onChange={(value) => setKind(value as typeof kind)} choices={choices({ INCOME: 'Ingresos', EXPENSE: 'Egresos' })} />
          <Filter label="Liquidación" value={status} onChange={setStatus} choices={[{ value: '', label: 'Todas' }, { value: 'open', label: 'Pendientes' }, { value: 'settled', label: 'Liquidadas' }]} />
        </div>
        <Table rows={(kind === 'INCOME' ? data.income : data.expenses).filter((entry) => !status || Boolean(entry.settledOn) === (status === 'settled'))}
          search={(row) => `${row.description} ${row.category.name} ${row.project?.name ?? ''}`} columns={[
            { label: 'Concepto', cell: (row) => <strong>{row.description}</strong> }, { label: 'Categoría', cell: (row) => row.category.name },
            { label: 'Proyecto', cell: (row) => row.project?.name ?? '—' }, { label: 'Importe', cell: (row) => money(row.amount, row.currency) },
            { label: 'Vence', cell: (row) => dayLabel(row.dueOn) },
            { label: 'Estado', cell: (row) => <Status tone={row.settledOn ? 'active' : 'warn'}>{row.settledOn ? dayLabel(row.settledOn) : 'Pendiente'}</Status> },
            ...(canEdit ? [{ label: 'Acción', cell: (row: Entry) => <Button onClick={() => edit(row)}>Editar</Button> }] : []),
          ]} />
      </Panel>
      <Panel title="Presupuesto y rentabilidad por proyecto">
        <Table rows={data.projects} columns={[
          { label: 'Proyecto', cell: (row) => row.name }, { label: 'Presupuesto', cell: (row) => money(row.budget, row.currency) },
          { label: 'Ingresos', cell: (row) => money(data.byProject.find((entry) => entry.projectId === row.id && entry.currency === row.currency)?.income ?? 0, row.currency) },
          { label: 'Egresos', cell: (row) => money(data.byProject.find((entry) => entry.projectId === row.id && entry.currency === row.currency)?.expense ?? 0, row.currency) },
          { label: 'Resultado', cell: (row) => money(data.byProject.find((entry) => entry.projectId === row.id && entry.currency === row.currency)?.net ?? 0, row.currency) },
        ]} />
      </Panel>
    </>}</Data>
    {editing && <Editor title={row ? 'Editar movimiento' : kind === 'INCOME' ? 'Registrar ingreso' : 'Registrar egreso'} fields={fields}
      defaults={{ description: row?.description ?? '', categoryId: row?.categoryId ?? '', projectId: row?.projectId ?? '', amount: row?.amount ?? '',
        currency: row?.currency ?? 'PEN', bookedOn: isoDay(row?.bookedOn) || limaDay(), dueOn: isoDay(row?.dueOn) || limaDay(), settledOn: isoDay(row?.settledOn) }}
      onClose={() => edit(null)} onSave={async (values) => { await write.mutateAsync({ path: `/finances/${kind}${row ? `/${row.id}` : ''}`, method: row ? 'PUT' : 'POST',
        data: { ...values, projectId: values.projectId || null, settledOn: values.settledOn || null, currency: String(values.currency).toUpperCase() } }) }} />}
    {category && <Editor title="Nueva categoría financiera" fields={[
      { key: 'name', label: 'Nombre', required: true }, { key: 'kind', label: 'Tipo', type: 'select', choices: choices({ INCOME: 'Ingreso', EXPENSE: 'Egreso' }), required: true },
    ]} defaults={{ name: '', kind }} onClose={() => addCategory(false)} onSave={async (data) => { await write.mutateAsync({ path: '/finances/categories', method: 'POST', data }) }} />}
  </>
}
