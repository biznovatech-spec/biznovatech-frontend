import { useState } from 'react'
import { Plus, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { options, useData, useWrite, type Audit, type Member, type Roles } from './data'
import { Button, Data, Editor, Modal, PageTitle, Panel, Status, Table, type Field } from './ui'
import { History } from './MissionsPage'

const permissionLabels: Record<string, string> = {
  workspace: 'Acceso a la ciudad', 'dashboard.read': 'Ver resumen',
  'missions.read': 'Consultar misiones', 'missions.write': 'Editar misiones propias', 'missions.assign': 'Asignar misiones al equipo',
  'calendar.read': 'Consultar calendario', 'calendar.write': 'Editar eventos', 'clients.read': 'Consultar clientes',
  'clients.write': 'Gestionar clientes', 'projects.read': 'Consultar proyectos', 'projects.write': 'Gestionar proyectos',
  'finances.read': 'Consultar finanzas', 'finances.write': 'Registrar movimientos', 'quotations.read': 'Consultar cotizaciones',
  'quotations.write': 'Gestionar cotizaciones', 'documents.read': 'Consultar documentos', 'documents.write': 'Subir y editar documentos',
  'team.read': 'Consultar equipo', 'team.write': 'Gestionar integrantes', 'roles.write': 'Gestionar permisos',
  'reports.read': 'Consultar reportes', 'external.write': 'Configurar Practicantes',
  'innovation.read': 'Consultar Proyectos Innovadores', 'innovation.ideas': 'Crear y presentar ideas',
  'innovation.vote': 'Evaluar y votar ideas', 'innovation.approve': 'Configurar decisiones y convertir ideas',
  'innovation.develop': 'Gestionar desarrollo', 'innovation.budget': 'Gestionar presupuestos de producto',
  'innovation.sprints': 'Administrar sprints', 'innovation.deploy': 'Registrar versiones y despliegues',
  'innovation.publish': 'Publicar apps internas', 'innovation.finance': 'Consultar y registrar métricas financieras',
}

export function TeamPage() {
  const user = useAuth().user!
  const canEdit = user.permissions.includes('team.write')
  const canSetRoles = user.permissions.includes('roles.write')
  const directory = useData<Member[]>('/team')
  const roles = useData<Roles>(canEdit ? '/roles' : null)
  const [editing, edit] = useState<Member | 'new' | null>(null)
  const [selected, select] = useState<Member | null>(null)
  const [showRoles, setShowRoles] = useState(false)
  const [editingRole, setEditingRole] = useState<Roles['roles'][number] | null>(null)
  const history = useData<Audit[]>(selected && (canEdit || selected.id === user.id) ? `/team/${selected.id}/activity` : null)
  const write = useWrite()
  const row = editing && editing !== 'new' ? editing : null
  const fields: Field[] = [
    { key: 'name', label: 'Nombre', required: true }, { key: 'email', label: 'Correo', type: 'email', required: true },
    { key: 'title', label: 'Responsabilidad', wide: true },
    { key: 'roleId', label: 'Rol', type: 'select', choices: options(roles.data?.roles.filter((role) => canSetRoles || role.key !== 'PARTNER')), required: true },
    { key: 'password', label: row ? 'Nueva contraseña' : 'Contraseña inicial', type: 'password', required: !row, hint: row ? 'Deja en blanco para conservar la contraseña.' : 'Al menos 12 caracteres.' },
    { key: 'active', label: 'Cuenta activa', type: 'check' },
  ]
  return <>
    <PageTitle title="Equipo" description="Perfiles, responsabilidades, roles y proyectos asignados." actions={<>
      {canSetRoles && <Button onClick={() => setShowRoles(true)}><ShieldCheck size={17} />Permisos</Button>}
      {canEdit && <Button variant="primary" onClick={() => edit('new')}><Plus size={17} />Nuevo integrante</Button>}
    </>} />
    <Panel>
      <Data source={directory}>{(people) => <Table rows={people} search={(row) => `${row.name} ${row.email} ${row.title}`} columns={[
        { label: 'Integrante', cell: (row) => <button type="button" className="biz-link" onClick={() => select(row)}>{row.name}</button> },
        { label: 'Correo', cell: (row) => row.email }, { label: 'Responsabilidad', cell: (row) => row.title || '—' },
        { label: 'Rol', cell: (row) => <Status>{row.role.name}</Status> },
        { label: 'Estado', cell: (row) => <Status tone={row.active ? 'active' : 'neutral'}>{row.active ? 'Activo' : 'Inactivo'}</Status> },
        { label: 'Asignaciones', cell: (row) => `${row.memberships.length} proyectos · ${row._count.missions} misiones pendientes` },
        ...(canEdit ? [{ label: 'Acción', cell: (row: Member) => (canSetRoles || row.role.key !== 'PARTNER') && <Button onClick={() => edit(row)}>Editar</Button> }] : []),
      ]} />}</Data>
    </Panel>
    {editing && <Editor title={row ? 'Editar integrante' : 'Nuevo integrante'} fields={fields}
      defaults={{ name: row?.name ?? '', email: row?.email ?? '', title: row?.title ?? '', roleId: row?.roleId ?? '', password: '', active: row?.active ?? true }}
      onClose={() => edit(null)} onSave={async ({ password, ...values }) => { await write.mutateAsync({ path: row ? `/team/${row.id}` : '/team', method: row ? 'PUT' : 'POST',
        data: { ...values, ...(password ? { password } : {}) } }) }} />}
    {selected && <Modal title={selected.name} onClose={() => select(null)}>
      <p>{selected.title || selected.role.name} · {selected.email}</p>
      <Panel title="Proyectos asignados"><ul className="biz-list">{selected.memberships.map(({ lead, project }) => <li key={project.id}>
        {user.permissions.includes('projects.read') ? <Link to={`../proyectos/${project.id}`}>{project.name}</Link> : <strong>{project.name}</strong>}
        <Status>{lead ? 'Responsable' : 'Integrante'}</Status>
      </li>)}</ul></Panel>
      {(canEdit || selected.id === user.id) && <Panel title="Actividad"><Data source={history}>{(rows) => <History rows={rows} />}</Data></Panel>}
    </Modal>}
    {showRoles && !editingRole && <Modal title="Permisos por rol" onClose={() => setShowRoles(false)}><Data source={roles}>{(data) => <ul className="biz-list">{data.roles.map((role) => <li key={role.id}>
      <strong>{role.name}</strong><span>{role.permissions.length} permisos</span>{role.key !== 'PARTNER' && <Button onClick={() => setEditingRole(role)}>Editar permisos</Button>}
    </li>)}</ul>}</Data></Modal>}
    {editingRole && <Editor title={`Permisos · ${editingRole.name}`} fields={roles.data?.permissions.filter((key) => !['workspace', 'roles.write'].includes(key)).map((key) => ({
      key, label: permissionLabels[key] ?? key, type: 'check',
    })) ?? []} defaults={Object.fromEntries((roles.data?.permissions ?? []).map((key) => [key, editingRole.permissions.includes(key)]))}
      onClose={() => setEditingRole(null)} onSave={async (data) => {
        const permissions = Object.keys(data).filter((key) => data[key] && !['workspace', 'roles.write'].includes(key))
        await write.mutateAsync({ path: `/roles/${editingRole.id}/permissions`, method: 'PUT', data: { permissions } })
      }} />}
  </>
}
