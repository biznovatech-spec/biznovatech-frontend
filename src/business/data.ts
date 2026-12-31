import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, json } from '../api/client'

export type Named = { id: string; name: string }
export type Choice = { value: string; label: string }
export type Audit = { id: string; label: string; action: string; entity?: string; createdAt: string; actor?: Named; changes?: Record<string, string> }
export type Mission = { id: string; title: string; description: string; assigneeId: string; assignee?: Named; dueOn: string; priority: string; completedAt: string | null }
export type Contact = { name: string; email: string; phone: string; title: string }
export type Client = Named & {
  type: string; taxId: string; email: string; phone: string; address: string; notes: string; archivedAt: string | null; contacts: Contact[]
  _count?: { projects: number }; projects?: Project[]; quotations?: Quotation[]; history?: Audit[]
}
export type Task = { id: string; title: string; description: string; assigneeId: string | null; assignee?: Named; dueOn: string | null; status: string }
export type Deliverable = { id: string; title: string; description: string; dueOn: string; deliveredAt: string | null }
export type Project = Named & {
  clientId: string; client: Named; description: string; scope: string; type: string; status: string; budget: string; currency: string; startOn: string; endOn: string; progress: number
  members: { user: Named; userId: string; lead: boolean }[]; tasks: Task[]; deliverables: Deliverable[]; documents?: DocumentRow[]
}
export type Money = { currency: string; projectId: string | null; income: string; expense: string; net: string; receivable: string; payable: string }
export type Entry = { id: string; amount: string; description: string; currency: string; projectId: string | null; categoryId: string; bookedOn: string; dueOn: string; settledOn: string | null; category: { name: string }; project?: Named }
export type Category = Named & { kind: 'INCOME' | 'EXPENSE' }
export type Finance = { income: Entry[]; expenses: Entry[]; projects: (Named & { budget: string; currency: string })[]; totals: Money[]; byProject: Money[] }
export type QuoteItem = { description: string; quantity: string; unitPrice: string }
export type Quotation = { id: string; title: string; clientId: string; client: Named; notes: string; currency: string; validUntil: string; status: string; discountPct: string; taxPct: string; items: QuoteItem[]; projectId: string | null; totals: { subtotal: string; discount: string; tax: string; total: string } }
export type DocumentRow = { id: string; title: string; filename: string; kind: string; size: number; clientId: string | null; projectId: string | null; client?: Named; project?: Named; createdAt: string }
export type Member = Named & { email: string; title: string; active: boolean; roleId: string; role: Named & { key: string }; memberships: { lead: boolean; project: Named }[]; _count: { missions: number; tasks: number } }
export type Roles = { roles: (Named & { key: string; permissions: string[] })[]; permissions: string[] }
export type CalendarEvent = { id: string; title: string; description: string; startAt: string; endAt: string; seriesStartAt: string; seriesEndAt: string; type: string; shared: boolean; ownerId: string; recurrence: string; repeatsUntil: string | null; participants: { userId: string; user: { name: string } }[] }
export type CalendarData = { events: CalendarEvent[]; missions: Mission[]; deliverables: (Deliverable & { projectId: string })[] }
export type External = { key: string; name: string; url: string | null; icon: string; active: boolean }

export const LIMA = 'America/Lima'
export function limaDay(value = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: LIMA, dateStyle: 'short' }).format(value)
}
export const isoDay = (value?: string | null) => value?.slice(0, 10) ?? ''
export const monthStart = () => limaDay().slice(0, 7) + '-01'
export const dayLabel = (value?: string | null) => value ? new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(isoDay(value) + 'T12:00:00Z')) : '—'
export const dateTime = (value: string) => new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: LIMA }).format(new Date(value))
export const money = (value: string | number, currency = 'PEN') => new Intl.NumberFormat('es-PE', { style: 'currency', currency }).format(Number(value))
export const options = (rows: Named[] = []): Choice[] => rows.map(({ id, name }) => ({ value: id, label: name }))
export const choices = (values: Record<string, string>): Choice[] => Object.entries(values).map(([value, label]) => ({ value, label }))
export const query = (path: string, fields: Record<string, string>) => {
  const params = new URLSearchParams(Object.entries(fields).filter(([, value]) => value))
  return params.size ? `${path}?${params}` : path
}

export function useData<T>(path: string | null) {
  return useQuery({ queryKey: [path], queryFn: ({ signal }) => api<T>(path!, { signal }), enabled: Boolean(path) })
}

export function useWrite() {
  const cache = useQueryClient()
  return useMutation({ mutationFn: ({ path, method, data }: { path: string; method: string; data?: unknown }) =>
    api(path, data instanceof FormData ? { method, body: data } : json(method, data)),
    onSuccess: () => { void cache.invalidateQueries() },
  })
}

export const labels = {
  priority: { LOW: 'Baja', NORMAL: 'Normal', HIGH: 'Alta', URGENT: 'Urgente' },
  client: { PERSON: 'Persona', COMPANY: 'Empresa' },
  project: { INTERNAL: 'Interno', COLLABORATIVE: 'Colaborativo' },
  projectStatus: { PLANNED: 'Planificado', ACTIVE: 'Activo', PAUSED: 'En pausa', COMPLETED: 'Completado', CANCELLED: 'Cancelado' },
  task: { TODO: 'Por hacer', DOING: 'En curso', DONE: 'Completada' },
  event: { MEETING: 'Reunión', DELIVERY: 'Entrega', BLOCK: 'Actividad' },
  recurrence: { NONE: 'Sin repetición', DAILY: 'Cada día', WEEKLY: 'Cada semana', MONTHLY: 'Cada mes' },
  quote: { DRAFT: 'Borrador', SENT: 'Enviada', APPROVED: 'Aprobada', REJECTED: 'Rechazada' },
  document: { CONTRACT: 'Contrato', PROPOSAL: 'Propuesta comercial', AGREEMENT: 'Acuerdo', DELIVERABLE: 'Entregable', CORPORATE: 'Corporativo' },
  audit: { CREATED: 'Creación', UPDATED: 'Edición', COMPLETED: 'Completada', REOPENED: 'Reabierta', ARCHIVED: 'Archivado',
    RESTORED: 'Restaurado', RESCHEDULED: 'Reprogramada', CONVERTED: 'Conversión a proyecto', STATUS: 'Cambio de estado', DEACTIVATED: 'Desactivación', DELETED: 'Eliminación',
    SUBMITTED: 'Enviada a evaluación', EVALUATED: 'Evaluación registrada', VOTED: 'Decisión registrada' },
}

export function label(map: Record<string, string>, value: string) { return map[value] ?? value }
