import { Activity, BriefcaseBusiness, CalendarDays, ClipboardList, UsersRound, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { dateTime, dayLabel, money, useData, type Audit, type CalendarEvent, type Deliverable, type Mission, type Money } from './data'
import { Data, Empty, PageTitle, Panel, Status } from './ui'
import { History } from './MissionsPage'

type Overview = {
  activeProjects: number | null; clients: number | null; pending: number | null; missions: Mission[]; meetings: CalendarEvent[]
  deliverables: (Deliverable & { project: { name: string } })[]; activity: Audit[]; finances: Money[] | null
}

export function Dashboard() {
  const overview = useData<Overview>('/dashboard')
  return <>
    <PageTitle title="Resumen empresarial" description="Misiones, proyectos y próximos compromisos del equipo." />
    <Data source={overview}>{(data) => <>
      <div className="biz-kpis">
        {data.activeProjects !== null && <Link className="biz-kpi" to="proyectos"><BriefcaseBusiness size={20} /><span>Proyectos activos</span><strong>{data.activeProjects}</strong></Link>}
        {data.clients !== null && <Link className="biz-kpi" to="clientes"><UsersRound size={20} /><span>Clientes activos</span><strong>{data.clients}</strong></Link>}
        {data.pending !== null && <Link className="biz-kpi" to="misiones"><ClipboardList size={20} /><span>Misiones pendientes</span><strong>{data.pending}</strong></Link>}
        <div className="biz-kpi"><CalendarDays size={20} /><span>Reuniones próximas</span><strong>{data.meetings.length}</strong></div>
      </div>
      <div className="biz-grid-two">
        <Panel title="Misiones de hoy">
          {data.missions.length ? <ul className="biz-list">{data.missions.map((row) => <li key={row.id}><strong>{row.title}</strong><Status tone={row.completedAt ? 'active' : 'neutral'}>{row.completedAt ? 'Completada' : 'Pendiente'}</Status></li>)}</ul> : <Empty>No tienes misiones para hoy.</Empty>}
        </Panel>
        <Panel title="Próximas reuniones">
          {data.meetings.length ? <ul className="biz-list">{data.meetings.map((row) => <li key={row.id + row.startAt}><strong>{row.title}</strong><small>{dateTime(row.startAt)}</small></li>)}</ul> : <Empty>No hay reuniones en los próximos 14 días.</Empty>}
        </Panel>
        <Panel title="Entregables próximos">
          {data.deliverables.length ? <ul className="biz-list">{data.deliverables.map((row) => <li key={row.id}><div><strong>{row.title}</strong><p>{row.project.name}</p></div><small>{dayLabel(row.dueOn)}</small></li>)}</ul> : <Empty>No hay entregables próximos.</Empty>}
        </Panel>
        {data.finances && <Panel title="Finanzas del mes" actions={<Wallet size={18} />}>{data.finances.length ?
          <ul className="biz-list">{data.finances.map((row) => <li key={row.currency}><div><strong>{money(row.net, row.currency)}</strong><p>Resultado registrado</p></div><small>Por cobrar {money(row.receivable, row.currency)}</small></li>)}</ul> :
          <Empty>El mes aún no tiene movimientos.</Empty>}</Panel>}
      </div>
      <Panel title="Actividad reciente" actions={<Activity size={18} />}><History rows={data.activity} /></Panel>
    </>}</Data>
  </>
}
