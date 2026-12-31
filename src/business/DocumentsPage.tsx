import { useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { download } from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import { choices, dayLabel, label, labels, options, useData, useWrite, type Client, type DocumentRow, type Project } from './data'
import { Button, Data, Editor, ErrorMessage, Filter, PageTitle, Panel, Table, type Field } from './ui'

function DocumentEditor({ row, onClose }: { row?: DocumentRow; onClose: () => void }) {
  const user = useAuth().user!
  const clients = useData<Client[]>(user.permissions.includes('clients.read') ? '/clients?state=all' : null)
  const projects = useData<Project[]>(user.permissions.includes('projects.read') ? '/projects' : null)
  const [file, setFile] = useState<File | null>(null)
  const write = useWrite()
  const fields: Field[] = [
    { key: 'title', label: 'Título', required: true, wide: true },
    { key: 'kind', label: 'Categoría', type: 'select', required: true, choices: choices(labels.document) },
    { key: 'clientId', label: 'Cliente', type: 'select', choices: options(clients.data) },
    { key: 'projectId', label: 'Proyecto', type: 'select', choices: options(projects.data) },
  ]
  return <Editor title={row ? 'Editar documento' : 'Subir documento'} fields={fields} onClose={onClose}
    defaults={{ title: row?.title ?? '', kind: row?.kind ?? 'CORPORATE', clientId: row?.clientId ?? '', projectId: row?.projectId ?? '' }}
    onSave={async (values) => {
      if (row) {
        await write.mutateAsync({ path: `/documents/${row.id}`, method: 'PUT', data: values })
      } else {
        if (!file || file.size > 12 * 1024 * 1024) throw new Error('Selecciona un archivo de hasta 12 MB.')
        const data = new FormData()
        data.append('file', file)
        for (const [name, value] of Object.entries(values)) data.append(name, String(value))
        await write.mutateAsync({ path: '/documents', method: 'POST', data })
      }
    }}>
    {!row && <label className="biz-field">Archivo<input type="file" accept=".pdf,.png,.jpg,.jpeg" required onChange={(event) => setFile(event.target.files?.item(0) ?? null)} /><small>PDF, PNG o JPEG · Hasta 12 MB</small></label>}
  </Editor>
}

export function DocumentsPage() {
  const canEdit = useAuth().user!.permissions.includes('documents.write')
  const documents = useData<DocumentRow[]>('/documents')
  const [editing, edit] = useState<DocumentRow | 'new' | null>(null)
  const [kind, setKind] = useState('')
  const [error, setError] = useState<unknown>(null)
  return <>
    <PageTitle title="Documentación" description="Contratos, acuerdos y archivos vinculados a clientes y proyectos." actions={canEdit && <Button variant="primary" onClick={() => edit('new')}><Upload size={17} />Subir documento</Button>} />
    <Panel>
      <div className="biz-filters"><Filter label="Categoría" value={kind} onChange={setKind} choices={[{ value: '', label: 'Todas' }, ...choices(labels.document)]} /></div>
      <ErrorMessage error={error} />
      <Data source={documents}>{(rows) => <Table rows={rows.filter((row) => !kind || row.kind === kind)}
        search={(row) => [row.title, row.filename, row.client?.name, row.project?.name].join(' ')} columns={[
          { label: 'Documento', cell: (row) => <div><strong>{row.title}</strong><p className="biz-muted">{row.filename} · {Math.ceil(row.size / 1024)} KB</p></div> },
          { label: 'Categoría', cell: (row) => label(labels.document, row.kind) },
          { label: 'Cliente', cell: (row) => row.client?.name ?? '—' }, { label: 'Proyecto', cell: (row) => row.project?.name ?? '—' },
          { label: 'Fecha', cell: (row) => dayLabel(row.createdAt) },
          { label: 'Acciones', cell: (row) => <div className="biz-actions">
            {canEdit && <Button onClick={() => edit(row)}>Editar</Button>}
            <Button onClick={() => { setError(null); void download(`/documents/${row.id}/download`, row.filename).catch(setError) }}><Download size={15} />Descargar</Button>
          </div> },
        ]} />}</Data>
    </Panel>
    {editing && <DocumentEditor row={editing === 'new' ? undefined : editing} onClose={() => edit(null)} />}
  </>
}
