import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { choices, dayLabel, label, labels, query, useData, useWrite, type Client } from './data'
import { Button, Data, Editor, ErrorMessage, Filter, Modal, PageTitle, Panel, RepeatFields, Status, Table, type Field, type Values } from './ui'
import { History } from './MissionsPage'

const fields: Field[] = [
  { key: 'name', label: 'Nombre o razón social', required: true, wide: true },
  { key: 'type', label: 'Tipo', type: 'select', choices: choices(labels.client), required: true },
  { key: 'taxId', label: 'DNI o RUC', required: true }, { key: 'email', label: 'Correo', type: 'email' },
  { key: 'phone', label: 'Teléfono', type: 'tel' }, { key: 'address', label: 'Dirección', wide: true },
  { key: 'notes', label: 'Observaciones', type: 'textarea', wide: true },
]
const contactFields: Field[] = [
  { key: 'name', label: 'Nombre', required: true }, { key: 'title', label: 'Cargo' },
  { key: 'email', label: 'Correo', type: 'email' }, { key: 'phone', label: 'Teléfono', type: 'tel' },
]

function ClientEditor({ row, onClose }: { row?: Client; onClose: () => void }) {
  const [contacts, setContacts] = useState<Values[]>(row?.contacts.map(({ name, email, phone, title }) => ({ name, email, phone, title })) ?? [])
  const write = useWrite()
  return <Editor title={row ? 'Editar cliente' : 'Nuevo cliente'} fields={fields}
    defaults={{ name: row?.name ?? '', type: row?.type ?? 'COMPANY', taxId: row?.taxId ?? '', email: row?.email ?? '',
      phone: row?.phone ?? '', address: row?.address ?? '', notes: row?.notes ?? '' }}
    onClose={onClose} onSave={async (data) => {
      await write.mutateAsync({ path: row ? `/clients/${row.id}` : '/clients', method: row ? 'PUT' : 'POST', data: { ...data, contacts } })
    }}>
    <RepeatFields label="Contactos" fields={contactFields} rows={contacts} onChange={setContacts} initial={{ name: '', title: '', email: '', phone: '' }} />
  </Editor>
}

export function ClientsPage() {
  const canEdit = useAuth().user!.permissions.includes('clients.write')
  const [filters, setFilters] = useState({ state: 'active', type: '' })
  const [editing, edit] = useState<Client | 'new' | null>(null)
  const [selected, select] = useState<Client | null>(null)
  const rows = useData<Client[]>(query('/clients', filters))
  const detail = useData<Client>(selected ? `/clients/${selected.id}` : null)
  const write = useWrite()
  return <>
    <PageTitle title="Clientes" description="Gestiona clientes, contactos e historial comercial." actions={canEdit && <Button variant="primary" onClick={() => edit('new')}><Plus size={17} />Nuevo cliente</Button>} />
    <Panel>
      <div className="biz-filters">
        <Filter label="Estado" value={filters.state} onChange={(state) => setFilters({ ...filters, state })} choices={choices({ active: 'Activos', archived: 'Archivados', all: 'Todos' })} />
        <Filter label="Tipo" value={filters.type} onChange={(type) => setFilters({ ...filters, type })} choices={[{ value: '', label: 'Todos' }, ...choices(labels.client)]} />
      </div>
      <ErrorMessage error={write.error} />
      <Data source={rows}>{(rows) => <Table rows={rows} search={(row) => [row.name, row.taxId, row.email].join(' ')} columns={[
        { label: 'Cliente', cell: (row) => <button type="button" className="biz-link" onClick={() => select(row)}>{row.name}</button> },
        { label: 'Tipo', cell: (row) => label(labels.client, row.type) },
        { label: 'DNI / RUC', cell: (row) => row.taxId },
        { label: 'Contacto', cell: (row) => row.email || row.phone || '—' },
        { label: 'Estado', cell: (row) => <Status tone={row.archivedAt ? 'neutral' : 'active'}>{row.archivedAt ? 'Archivado' : 'Activo'}</Status> },
        { label: 'Proyectos', cell: (row) => row._count?.projects ?? 0 },
        ...(canEdit ? [{ label: 'Acciones', cell: (row: Client) => <div className="biz-actions">
          <Button onClick={() => edit(row)}>Editar</Button><Button variant="quiet" disabled={write.isPending} onClick={() => {
            if (row.archivedAt || window.confirm(`¿Archivar a ${row.name}?`)) write.mutate({ path: `/clients/${row.id}/archive`, method: 'PATCH', data: { archived: !row.archivedAt } })
          }}>{row.archivedAt ? 'Restaurar' : 'Archivar'}</Button>
        </div> }] : []),
      ]} />}</Data>
    </Panel>
    {editing && <ClientEditor row={editing === 'new' ? undefined : editing} onClose={() => edit(null)} />}
    {selected && <Modal title={selected.name} onClose={() => select(null)}><Data source={detail}>{(client) => <>
      <dl className="biz-facts"><div><dt>DNI / RUC</dt><dd>{client.taxId}</dd></div><div><dt>Correo</dt><dd>{client.email || '—'}</dd></div><div><dt>Teléfono</dt><dd>{client.phone || '—'}</dd></div><div><dt>Dirección</dt><dd>{client.address || '—'}</dd></div></dl>
      {client.notes && <p>{client.notes}</p>}
      {!!client.contacts.length && <Panel title="Contactos"><ul className="biz-list">{client.contacts.map((contact, index) => <li key={index}><div><strong>{contact.name}</strong><p>{contact.title}</p></div><small>{contact.email || contact.phone}</small></li>)}</ul></Panel>}
      {!!client.projects?.length && <Panel title="Proyectos asociados"><ul className="biz-list">{client.projects.map((project) => <li key={project.id}><Link to={`../proyectos/${project.id}`}>{project.name}</Link><Status>{label(labels.projectStatus, project.status)}</Status></li>)}</ul></Panel>}
      {!!client.quotations?.length && <Panel title="Cotizaciones"><ul className="biz-list">{client.quotations.map((quote) => <li key={quote.id}><strong>{quote.title}</strong><Status>{label(labels.quote, quote.status)}</Status></li>)}</ul></Panel>}
      <Panel title="Historial comercial"><History rows={client.history ?? []} /></Panel>
    </>}</Data></Modal>}
  </>
}
