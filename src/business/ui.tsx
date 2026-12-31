import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, LoaderCircle, Search, X } from 'lucide-react'
import type { UseQueryResult } from '@tanstack/react-query'
import { z } from 'zod'
import type { Choice } from './data'
import { ErrorMessage } from '../components/ui/ErrorMessage'

export { ErrorMessage }

export function Button({ variant = 'secondary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'quiet' }) {
  return <button type="button" className={`biz-button biz-${variant} ${className}`} {...props} />
}

export function PageTitle({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return <div className="biz-page-title"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="biz-actions">{actions}</div>}</div>
}

export function Panel({ title, actions, children }: { title?: string; actions?: ReactNode; children: ReactNode }) {
  return <section className="biz-panel">{(title || actions) && <header><h2>{title}</h2>{actions}</header>}{children}</section>
}

export function Status({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'active' | 'warn' | 'danger' }) {
  return <span className={`biz-status biz-status-${tone}`}>{children}</span>
}

export function Data<T>({ source, children }: { source: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (source.isPending) return <div className="biz-empty" role="status"><LoaderCircle className="biz-spin" size={19} />Cargando…</div>
  if (source.isError) return <div className="biz-empty"><ErrorMessage error={source.error} /><Button onClick={() => void source.refetch()}>Reintentar</Button></div>
  return <>{children(source.data)}</>
}

export function Empty({ children = 'Aún no hay registros.' }: { children?: ReactNode }) {
  return <p className="biz-empty">{children}</p>
}

type Column<T> = { label: string; cell: (row: T) => ReactNode }
export function Table<T extends { id: string }>({ columns, rows, search, empty }: {
  columns: Column<T>[]; rows: T[]; search?: (row: T) => string; empty?: string
}) {
  const [term, setTerm] = useState('')
  const [page, setPage] = useState(1)
  const results = search ? rows.filter((row) => search(row).toLocaleLowerCase().includes(term.trim().toLocaleLowerCase())) : rows
  const pages = Math.max(1, Math.ceil(results.length / 10))
  const current = Math.min(page, pages)
  return (
    <>
      {search && <label className="biz-search"><Search size={16} /><input aria-label="Buscar registros" placeholder="Buscar…" value={term} onChange={(event) => { setTerm(event.target.value); setPage(1) }} /></label>}
      {results.length ? <div className="biz-table-scroll">
        <table className="biz-table"><thead><tr>{columns.map((column) => <th key={column.label} scope="col">{column.label}</th>)}</tr></thead>
          <tbody>{results.slice((current - 1) * 10, current * 10).map((row) => <tr key={row.id}>{columns.map((column) => <td key={column.label}>{column.cell(row)}</td>)}</tr>)}</tbody>
        </table>
      </div> : <Empty>{empty ?? 'No hay registros para mostrar.'}</Empty>}
      {pages > 1 && <div className="biz-pagination"><span>Página {current} de {pages}</span><Button aria-label="Anterior" disabled={current <= 1} onClick={() => setPage(current - 1)}><ChevronLeft size={16} /></Button><Button aria-label="Siguiente" disabled={current >= pages} onClick={() => setPage(current + 1)}><ChevronRight size={16} /></Button></div>}
    </>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => node?.close()
  }, [])
  return <dialog ref={dialog} className="biz-dialog" aria-labelledby={heading} onCancel={(event) => { event.preventDefault(); onClose() }}>
    <header><h2 id={heading}>{title}</h2><Button variant="quiet" aria-label="Cerrar" onClick={onClose}><X size={18} /></Button></header>
    {children}
  </dialog>
}

export type Value = string | boolean | string[]
export type Values = Record<string, Value>
export type Field = {
  key: string; label: string; type?: 'text' | 'email' | 'tel' | 'number' | 'date' | 'datetime-local' | 'password' | 'url' | 'textarea' | 'select' | 'multi' | 'check'
  choices?: Choice[]; required?: boolean; min?: number; max?: number; step?: string; wide?: boolean; hint?: string
}
export const str = (values: Values, key: string) => String(values[key] ?? '')

export function Fields({ fields, values, change }: { fields: Field[]; values: Values; change: (key: string, value: Value) => void }) {
  return <div className="biz-fields">{fields.map((field) => {
    const value = values[field.key]
    const onChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => change(field.key, event.target.value)
    return <label className={`biz-field${field.wide ? ' biz-wide' : ''}${field.type === 'check' ? ' biz-check-field' : ''}`} key={field.key}>
      {field.type === 'check' ? <><input type="checkbox" checked={Boolean(value)} onChange={(event) => change(field.key, event.target.checked)} />{field.label}</> : <>
        <span>{field.label}{field.required && <span className="biz-required"> *</span>}</span>
        {field.type === 'select' ? <select value={String(value ?? '')} onChange={onChange} required={field.required}><option value="">Seleccionar</option>{field.choices?.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
        : field.type === 'multi' ? <select multiple value={Array.isArray(value) ? value : []} onChange={(event) => change(field.key, Array.from(event.target.selectedOptions, (item) => item.value))}>{field.choices?.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
        : field.type === 'textarea' ? <textarea value={String(value ?? '')} onChange={onChange} required={field.required} rows={3} />
        : <input type={field.type ?? 'text'} value={String(value ?? '')} onChange={onChange} required={field.required} min={field.min} max={field.max} minLength={field.type === 'password' ? 12 : undefined} maxLength={field.type === 'password' ? 128 : undefined} step={field.step} />}
      </>}
      {field.hint && <small>{field.hint}</small>}
    </label>
  })}</div>
}

const baseValues = z.record(z.string(), z.union([z.string(), z.boolean(), z.array(z.string())]))

export function Editor({ title, fields, defaults, onClose, onSave, children, submit = 'Guardar' }: {
  title: string; fields: Field[]; defaults: Values; onClose: () => void; onSave: (values: Values) => Promise<void>
  children?: ReactNode; submit?: string
}) {
  const [values, setValues] = useState(defaults)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  return <Modal title={title} onClose={busy ? () => undefined : onClose}>
    <form className="biz-editor" onSubmit={async (event) => {
      event.preventDefault()
      if (busy) return
      setError(null); setBusy(true)
      try {
        await onSave(baseValues.parse(values))
        onClose()
      } catch (error) { setError(error) } finally { setBusy(false) }
    }}>
      <Fields fields={fields} values={values} change={(key, value) => setValues((previous) => ({ ...previous, [key]: value }))} />
      {children}
      <ErrorMessage error={error} />
      <footer><Button disabled={busy} onClick={onClose}>Cancelar</Button><Button variant="primary" type="submit" disabled={busy}>{busy ? 'Guardando…' : submit}</Button></footer>
    </form>
  </Modal>
}

export function Filter({ label, value, onChange, choices }: { label: string; value: string; onChange: (value: string) => void; choices: Choice[] }) {
  return <label className="biz-filter"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{choices.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
}

export function Bars({ rows }: { rows: { label: string; value: number; display?: string }[] }) {
  const max = Math.max(1, ...rows.map(({ value }) => Math.abs(value)))
  return rows.length ? <ul className="biz-bars">{rows.map(({ label, value, display }) => <li key={label}>
    <div><span>{label}</span><strong>{display ?? value}</strong></div><meter min={0} max={max} value={Math.abs(value)} aria-label={label} />
  </li>)}</ul> : <Empty>Sin datos para el periodo.</Empty>
}

export function RepeatFields({ label, fields, rows, onChange, initial, min = 0, max = 30 }: {
  label: string; fields: Field[]; rows: Values[]; onChange: (rows: Values[]) => void; initial: Values; min?: number; max?: number
}) {
  return <section className="biz-repeat"><header><h3>{label}</h3><Button disabled={rows.length >= max} onClick={() => onChange([...rows, initial])}>Agregar</Button></header>
    {rows.map((row, index) => <fieldset key={index}><legend>{label} {index + 1}</legend>
      <Fields fields={fields} values={row} change={(key, value) => onChange(rows.map((previous, position) => position === index ? { ...previous, [key]: value } : previous))} />
      <Button variant="quiet" disabled={rows.length <= min} onClick={() => onChange(rows.filter((_, position) => position !== index))}>Quitar</Button>
    </fieldset>)}
  </section>
}
