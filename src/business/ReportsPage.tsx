import { useState } from 'react'
import { Download } from 'lucide-react'
import { download } from '../api/client'
import { label, labels, limaDay, money, monthStart, query, useData, type Money, type Named } from './data'
import { Bars, Button, Data, ErrorMessage, PageTitle, Panel, Status, Table } from './ui'
import { FinanceCards, Period } from './FinancePage'

type Report = {
  projects: (Named & { progress: number; status: string; _count: { tasks: number }; completedTasks: number })[]
  missions: { total: number; completed: number }; finances: Money[]; profitability: Money[]
  clients: { month: string; count: number }[]; team: (Named & { _count: { missions: number; tasks: number } })[]
}

export function ReportsPage() {
  const [range, setRange] = useState({ from: monthStart(), to: limaDay() })
  const [error, setError] = useState<unknown>(null)
  const report = useData<Report>(query('/reports', range))
  return <>
    <PageTitle title="Reportes" description="Indicadores empresariales del periodo seleccionado." actions={<Button onClick={() => {
      setError(null); void download(query('/reports/export', range), 'reportes-m3.csv').catch(setError)
    }}><Download size={17} />Exportar CSV</Button>} />
    <Period {...range} set={(from, to) => setRange({ from, to })} />
    <ErrorMessage error={error} />
    <Data source={report}>{(data) => <>
      {!!data.finances.length && <FinanceCards results={data.finances} />}
      <div className="biz-grid-two">
        <Panel title="Cumplimiento de misiones"><Bars rows={[
          { label: 'Completadas', value: data.missions.completed },
          { label: 'Pendientes', value: data.missions.total - data.missions.completed },
        ]} /></Panel>
        <Panel title="Clientes nuevos"><Bars rows={data.clients.map(({ month, count }) => ({ label: month, value: count }))} /></Panel>
        <Panel title="Carga de trabajo"><Bars rows={data.team.map(({ name, _count }) => ({
          label: name, value: _count.tasks + _count.missions, display: `${_count.tasks} tareas · ${_count.missions} misiones`,
        }))} /></Panel>
        <Panel title="Rentabilidad por proyecto"><Bars rows={data.profitability.filter((row) => row.projectId).map((row) => ({
          label: `${data.projects.find((project) => project.id === row.projectId)?.name ?? 'Proyecto fuera del cronograma'} · ${row.currency}`,
          value: Number(row.net), display: money(row.net, row.currency),
        }))} /></Panel>
      </div>
      <Panel title="Rendimiento de proyectos"><Table rows={data.projects} columns={[
        { label: 'Proyecto', cell: (row) => row.name }, { label: 'Estado', cell: (row) => <Status>{label(labels.projectStatus, row.status)}</Status> },
        { label: 'Avance', cell: (row) => `${row.progress}%` }, { label: 'Tareas completadas', cell: (row) => `${row.completedTasks} de ${row._count.tasks}` },
      ]} /></Panel>
    </>}</Data>
  </>
}
