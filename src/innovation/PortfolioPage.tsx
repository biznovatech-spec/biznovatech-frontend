import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, Box, ChartNoAxesCombined, Plus, UsersRound } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { dateTime, label, limaDay, money, query, useData, useWrite } from '../business/data'
import { Bars, Button, Data, Editor, Empty, PageTitle, Panel, RepeatFields, Status, Table, type Values } from '../business/ui'
import { apiRoot, month, numeric, root, vocabulary as v, type Metric, type Product } from './data'
import { Facts, line, Logo, number } from './shared'

type Money = { currency: string; revenue: string | null; expense: string | null; recurring: string | null; profit: string | null }
type ProductCard = Product & { metric: Metric | null }
type Portfolio = {
  deployed: number; operational: number; registered: number | null; active: number | null; comparedRegistered: number | null; comparedActive: number | null;
  coverage: { current: number; compare: number }; current: Money[] | null; compare: Money[] | null; annual: Money[] | null;
  growth: { currency: string; change: string | null }[] | null; products: ProductCard[];
}
const path = apiRoot + '/portfolio'
const price = (value: string | number | null | undefined, currency?: string) => value == null ? 'Sin datos' : money(value, currency)
const currentMonth = () => month(limaDay())
function previousMonth() {
  const day = new Date(currentMonth() + '-01T00:00:00Z')
  day.setUTCMonth(day.getUTCMonth() - 1)
  return month(day.toISOString())
}
const net = (row: Metric | null) => row?.revenue != null && row.expense != null ? Number(row.revenue) - Number(row.expense) : null

export function PortfolioPage() {
  const canFinance = useAuth().user!.permissions.includes('innovation.finance')
  const [selected, setSelected] = useState(currentMonth)
  const [compare, setCompare] = useState(previousMonth)
  const [search, setSearch] = useState('')
  const source = useData<Portfolio>(query(path, { month: selected, compare }))
  return <>
    <PageTitle title="Portafolio" description="Productos propios desplegados e indicadores por periodo." />
    <div className="biz-filters">
      <label className="biz-filter">Periodo<input type="month" value={selected} onChange={(event) => { if (event.target.value) setSelected(event.target.value) }} /></label>
      <label className="biz-filter">Comparar con<input type="month" value={compare} onChange={(event) => { if (event.target.value) setCompare(event.target.value) }} /></label>
    </div>
    <Data source={source}>{(data) => <>
      <div className="biz-kpis">
        <div className="biz-kpi"><Box size={19} /><span>Productos desplegados</span><strong>{data.deployed}</strong></div>
        <div className="biz-kpi"><ChartNoAxesCombined size={19} /><span>Productos activos</span><strong>{data.operational}</strong></div>
        <div className="biz-kpi"><UsersRound size={19} /><span>Usuarios registrados</span><strong>{numeric(data.registered)}</strong><small>Comparación · {numeric(data.comparedRegistered)}</small></div>
        <div className="biz-kpi"><UsersRound size={19} /><span>Usuarios activos</span><strong>{numeric(data.active)}</strong><small>Comparación · {numeric(data.comparedActive)}</small></div>
      </div>
      {canFinance && <Panel title="Resultados por periodo">
        <p className="biz-muted">Con datos de {data.coverage.current} de {data.deployed} productos · comparación con {data.coverage.compare} productos.</p>
        {!data.current?.length && !data.annual?.length && !data.compare?.length && <Empty>Sin métricas financieras registradas.</Empty>}
        {[...new Set([...(data.current ?? []), ...(data.compare ?? []), ...(data.annual ?? [])].map((row) => row.currency))].map((currency) => {
          const now = data.current?.find((row) => row.currency === currency)
          const before = data.compare?.find((row) => row.currency === currency)
          const year = data.annual?.find((row) => row.currency === currency)
          const growth = data.growth?.find((row) => row.currency === currency)?.change
          return <div className="innovation-finance" key={currency}><h3>{currency}</h3><Facts rows={[
            ['Ingresos del periodo', price(now?.revenue, currency)], ['Ingresos del periodo comparado', price(before?.revenue, currency)],
            [`Ingresos de ${selected.slice(0, 4)}`, price(year?.revenue, currency)], ['Gastos operativos', price(now?.expense, currency)],
            ['Utilidad neta', price(now?.profit, currency)], ['Ingresos recurrentes', price(now?.recurring, currency)],
            ['Variación de ingresos', growth == null ? 'Sin base de comparación' : `${growth}%`],
          ]} /><Bars rows={[
            { label: selected, value: now?.revenue }, { label: compare, value: before?.revenue },
          ].filter((row) => row.value != null).map(({ label, value }, index) => ({ label: `${index ? 'Comparación' : 'Periodo'} · ${label}`, value: Number(value), display: price(value, currency) }))} /></div>
        })}
      </Panel>}
      <Panel title="Productos comerciales" actions={<label className="biz-filter"><span>Buscar productos</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>}>
        <div className="innovation-cards">{data.products.filter((row) => row.name.toLowerCase().includes(search.trim().toLowerCase())).map((row) => <article key={row.id} className="innovation-card">
          <div className="innovation-identity"><Logo title={row.name} url={row.logoUrl} /><div><h3><Link to={`${root}/portafolio/${row.id}`}>{row.name}</Link></h3><Status>{label(v.product, row.status)}</Status></div></div>
          <p>{row.description}</p>
          <Facts rows={[
            ['Usuarios activos', numeric(row.metric?.active)],
            ...(canFinance ? [['Ingresos', price(row.metric?.revenue, row.metric?.currency)], ['Gastos', price(row.metric?.expense, row.metric?.currency)], ['Rentabilidad', price(net(row.metric), row.metric?.currency)]] as [string, string][] : []),
          ]} />
          <small>{row.metric ? `${row.metric.source === 'MANUAL' ? 'Registro manual' : 'Integración'} · ${dateTime(row.metric.updatedAt)}` : 'Sin métricas del periodo'} · Producto actualizado {dateTime(row.updatedAt)}</small>
          <div className="biz-actions"><Link className="biz-button" to={`${root}/portafolio/${row.id}`}>Ver indicadores</Link>
            {row.url && <a href={row.url} target="_blank" rel="noreferrer">Abrir producto <ArrowUpRight size={13} /></a>}</div>
        </article>)}</div>
        {!data.products.length && <Empty>Los productos comerciales aparecerán después de un despliegue exitoso.</Empty>}
        {!!data.products.length && !data.products.some((row) => row.name.toLowerCase().includes(search.trim().toLowerCase())) && <Empty>No hay coincidencias.</Empty>}
      </Panel>
    </>}</Data>
  </>
}

function MetricEditor({ id, row, close }: { id: string; row?: Metric; close: () => void }) {
  const [custom, setCustom] = useState<Values[]>(row?.custom.map((item) => ({ ...item, value: String(item.value) })) ?? [])
  const write = useWrite()
  return <Editor title="Registrar métricas manuales" onClose={close} fields={[
    line('month', 'Periodo (AAAA-MM)', 'text', true), line('currency', 'Moneda ISO 4217', 'text', true),
    number('registered', 'Usuarios registrados', 0, 2147483647, '1', false), number('active', 'Usuarios activos', 0, 2147483647, '1', false),
    number('revenue', 'Ingresos', 0, undefined, '0.01', false), number('expense', 'Gastos operativos', 0, undefined, '0.01', false),
    number('recurring', 'Ingresos recurrentes', 0, undefined, '0.01', false), line('note', 'Fuente y notas de captura', 'textarea'),
  ]} defaults={{ month: row ? month(row.month) : currentMonth(), currency: row?.currency ?? 'PEN', registered: String(row?.registered ?? ''), active: String(row?.active ?? ''),
    revenue: row?.revenue ?? '', expense: row?.expense ?? '', recurring: row?.recurring ?? '', note: row?.note ?? '' }} onSave={async (data) => {
    await write.mutateAsync({ path: `${path}/${id}/metrics`, method: 'PUT', data: {
      ...data, currency: String(data.currency).toUpperCase(), active: data.active === '' ? null : Number(data.active), registered: data.registered === '' ? null : Number(data.registered),
      revenue: data.revenue || null, expense: data.expense || null, recurring: data.recurring || null, custom: custom.map((item) => ({ ...item, value: Number(item.value) })),
    } })
  }}><RepeatFields label="Indicadores propios" fields={[line('name', 'Indicador', 'text', true), number('value', 'Valor', -1e12, 1e12, 'any'), line('unit', 'Unidad')]}
    rows={custom} onChange={setCustom} initial={{ name: '', value: '', unit: '' }} max={40} /></Editor>
}

export function PortfolioDetail() {
  const { product } = useParams()
  const finance = useAuth().user!.permissions.includes('innovation.finance')
  const source = useData<Product & { metrics: Metric[] }>(product ? `${path}/${product}` : null)
  const [editing, edit] = useState<Metric | 'new' | null>(null)
  return <Data source={source}>{(row) => <>
    <Link className="biz-back" to={root}><ArrowLeft size={16} />Portafolio</Link>
    <PageTitle title={row.name} description={row.description} actions={finance && <Button variant="primary" onClick={() => edit('new')}><Plus size={17} />Registrar métricas</Button>} />
    <Panel><div className="innovation-identity"><Logo title={row.name} url={row.logoUrl} /><Facts rows={[
      ['Estado', label(v.product, row.status)], ['Monetización', row.businessModels.map((item) => item.name).join(', ')],
      ['Producto', row.url ? <a href={row.url} target="_blank" rel="noreferrer">Abrir producto</a> : 'Sin enlace'],
    ]} /></div></Panel>
    <Panel title="Historial de métricas"><Table rows={row.metrics} columns={[
      { label: 'Periodo', cell: (metric) => month(metric.month) }, { label: 'Fuente', cell: (metric) => <Status>{metric.source === 'MANUAL' ? 'Manual' : 'Integración'}</Status> },
      { label: 'Usuarios registrados', cell: (metric) => numeric(metric.registered) }, { label: 'Usuarios activos', cell: (metric) => numeric(metric.active) },
      ...(finance ? [
        { label: 'Ingreso', cell: (metric: Metric) => price(metric.revenue, metric.currency) },
        { label: 'Egreso', cell: (metric: Metric) => price(metric.expense, metric.currency) },
        { label: 'Utilidad neta', cell: (metric: Metric) => price(net(metric), metric.currency) },
        { label: 'Recurrente', cell: (metric: Metric) => price(metric.recurring, metric.currency) },
        { label: 'Indicadores propios', cell: (metric: Metric) => metric.custom.map((item) => `${item.name}: ${item.value} ${item.unit}`).join(' · ') || '—' },
        { label: 'Acción', cell: (metric: Metric) => metric.source === 'MANUAL' && <Button onClick={() => edit(metric)}>Editar</Button> },
      ] : []),
    ]} /></Panel>
    {row.metrics.some((item) => item.active != null) && <Panel title="Usuarios activos por mes"><Bars rows={[...row.metrics].reverse().filter((item) => item.active != null).map((item) => ({ label: month(item.month), value: item.active! }))} /></Panel>}
    {editing && <MetricEditor id={row.id} row={editing === 'new' ? undefined : editing} close={() => edit(null)} />}
  </>}</Data>
}
