import { useState, type ReactNode } from 'react'
import { Box, Download, Plus } from 'lucide-react'
import { download } from '../api/client'
import { dateTime, useData, useWrite } from '../business/data'
import { Button, Data, Editor, Empty, ErrorMessage, Fields, Modal, Panel, type Field, type Values } from '../business/ui'
import type { Comment } from './data'

export type Step = { title: string; fields: Field[] }
export const line = (key: string, label: string, type: Field['type'] = 'text', required = false): Field => ({ key, label, type, required, wide: type === 'textarea' })
export const select = (key: string, label: string, choices: Field['choices'], required = true): Field => ({ key, label, type: 'select', choices, required })
export const multiple = (key: string, label: string, choices: Field['choices']): Field => ({ key, label, type: 'multi', choices, wide: true, hint: 'Usa Ctrl o Cmd para seleccionar varios.' })
export const number = (key: string, label: string, min = 0, max?: number, step = '1', required = true): Field => ({ key, label, type: 'number', min, max, step, required })

export function Logo({ url, title }: { url?: string | null; title: string }) {
  const [failed, setFailed] = useState(false)
  return <span className="innovation-logo">{url && !failed ? <img src={url} alt={`Logo de ${title}`} referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : <Box size={23} aria-hidden="true" />}</span>
}

export function Wizard({ title, steps, defaults, onClose, onSave }: { title: string; steps: Step[]; defaults: Values; onClose: () => void; onSave: (values: Values) => Promise<void> }) {
  const [at, setAt] = useState(0)
  const [values, setValues] = useState(defaults)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  return <Modal title={title} onClose={busy ? () => undefined : onClose}>
    <ol className="innovation-steps">{steps.map((step, index) => <li key={step.title} aria-current={index === at ? 'step' : undefined}>{step.title}</li>)}</ol>
    <form className="biz-editor" onSubmit={async (event) => {
      event.preventDefault()
      if (busy) return
      if (at < steps.length - 1) { setAt(at + 1); return }
      setBusy(true); setError(null)
      try { await onSave(values); onClose() } catch (error) { setError(error) } finally { setBusy(false) }
    }}>
      <Fields fields={steps[at].fields} values={values} change={(key, value) => setValues((previous) => ({ ...previous, [key]: value }))} />
      <ErrorMessage error={error} />
      <footer><Button disabled={busy} onClick={at ? () => setAt(at - 1) : onClose}>{at ? 'Anterior' : 'Cancelar'}</Button>
        <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Guardando…' : at < steps.length - 1 ? 'Siguiente' : 'Guardar'}</Button></footer>
    </form>
  </Modal>
}

export function Comments({ rows, path, taskId }: { rows: Comment[]; path: string; taskId?: string }) {
  const [body, setBody] = useState('')
  const write = useWrite()
  return <div className="innovation-comment">
    {rows.length ? <ul className="biz-list">{rows.map((row) => <li key={row.id}><div><strong>{row.author.name}</strong><p>{row.body}</p></div><small>{dateTime(row.createdAt)}</small></li>)}</ul> : <Empty>Sin comentarios.</Empty>}
    <form className="biz-editor" onSubmit={(event) => {
      event.preventDefault()
      if (!body.trim() || write.isPending) return
      write.mutate({ path, method: 'POST', data: { body, ...(taskId ? { taskId } : {}) } }, { onSuccess: () => setBody('') })
    }}>
      <label className="biz-field">Comentario<textarea required rows={2} maxLength={3000} value={body} onChange={(event) => setBody(event.target.value)} /></label>
      <ErrorMessage error={write.error} /><footer><Button type="submit" disabled={write.isPending || !body.trim()}>Publicar comentario</Button></footer>
    </form>
  </div>
}

export const resourceKinds = [
  'Referencia', 'Prototipo UI/UX', 'Requerimientos funcionales', 'Requerimientos no funcionales', 'Arquitectura',
  'Diseño de base de datos', 'Documentación de API', 'Decisión técnica', 'Manual', 'Despliegue', 'Evidencia',
].map((value) => ({ value, label: value }))

type Resource = { id: string; title: string; kind: string; content: string; url: string | null; document?: { filename: string; size: number } }
export function Resources({ target, id, editable }: { target: 'idea' | 'product'; id: string; editable: boolean }) {
  const path = `/innovation/resources/${target}/${id}`
  const records = useData<Resource[]>(path)
  const [editor, edit] = useState<'text' | 'file' | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<unknown>(null)
  const write = useWrite()
  return <Panel title="Documentos y referencias" actions={editable && <div className="biz-actions">
    <Button onClick={() => edit('text')}><Plus size={15} />Añadir nota o enlace</Button>
    <Button onClick={() => { setFile(null); edit('file') }}>Adjuntar archivo</Button>
  </div>}>
    <ErrorMessage error={error} />
    <Data source={records}>{(rows) => rows.length ? <ul className="biz-list">{rows.map((row) => <li key={row.id}>
      <div><strong>{row.title}</strong><p>{row.kind}</p>{row.content && <p className="innovation-copy">{row.content}</p>}</div>
      {row.url && <a href={row.url} target="_blank" rel="noreferrer">Abrir enlace</a>}
      {row.document && <Button onClick={() => { setError(null); void download(`${path}/${row.id}/download`, row.document!.filename).catch(setError) }}><Download size={16} />Descargar</Button>}
    </li>)}</ul> : <Empty>Sin documentos ni enlaces.</Empty>}</Data>
    {editor && <Editor title={editor === 'file' ? 'Adjuntar archivo' : 'Añadir nota o enlace'} onClose={() => edit(null)}
      fields={[line('title', 'Título', 'text', true), select('kind', 'Categoría', resourceKinds), ...(editor === 'text' ? [line('url', 'URL', 'url'), line('content', 'Contenido', 'textarea')] : [])]}
      defaults={editor === 'text' ? { title: '', kind: 'Referencia', content: '', url: '' } : { title: '', kind: 'Referencia' }}
      onSave={async (data) => {
        if (editor === 'text') { await write.mutateAsync({ path, method: 'POST', data: { ...data, url: data.url || null } }); return }
        if (!file || file.size > 12 * 1024 * 1024) throw new Error('Selecciona un PDF, PNG o JPEG de hasta 12 MB.')
        const form = new FormData()
        form.set('title', String(data.title)); form.set('kind', String(data.kind)); form.set('file', file)
        await write.mutateAsync({ path: path + '/file', method: 'POST', data: form })
      }}>
      {editor === 'file' && <label className="biz-field">Archivo<input required type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(event) => setFile(event.target.files?.item(0) ?? null)} /></label>}
    </Editor>}
  </Panel>
}

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="biz-facts">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
}

export function RecordEditor({ title, path, id, fields, defaults, close, convert, children }: {
  title: string; path: string; id?: string; fields: Field[]; defaults: Values; close: () => void;
  convert?: (values: Values) => unknown; children?: ReactNode;
}) {
  const write = useWrite()
  return <Editor title={title} fields={fields} defaults={defaults} onClose={close} onSave={async (data) => {
    await write.mutateAsync({ path: id ? path + '/' + id : path, method: id ? 'PUT' : 'POST', data: convert ? convert(data) : data })
  }}>{children}</Editor>
}
