import type { Named } from '../business/data'

export const root = '/workspace/proyectos'
export const apiRoot = '/innovation'
export const multiline = (value: unknown) => String(value ?? '').split(/[\n,]/).map((part) => part.trim()).filter(Boolean)
export const month = (value: string) => value.slice(0, 7)
export const numeric = (value: string | number | null | undefined) => value == null ? 'Sin datos' : Number(value).toLocaleString('es-PE')
export type Comment = { id: string; body: string; author: Named; createdAt: string }
export type Criterion = { key: string; label: string; weight: number }
export type Idea = Named & {
  creatorId: string; category: string; description: string; status: string; updatedAt: string; brief: Record<string, string | string[]>;
  authors: { userId: string; user: Named }[]; product?: Named; score?: number | null; round: number; approvals: number; criteria: Criterion[] | null;
  evaluations: { id: string; round: number; user: Named; scores: Record<string, number>; weightedScore: string; comment: string; updatedAt: string }[];
  votes: { id: string; round: number; user: Named; decision: string; comment: string; updatedAt: string }[]; comments: Comment[];
}
export type Column = { id: string; title: string; position: number; terminal: boolean }
export type Work = { id: string; title: string; description: string; acceptance: string; kind: string; priority: string; points: number; progress: number;
  columnId: string; sprintId: string | null; parentId: string | null; assigneeId: string | null; assignee?: Named; dueOn: string | null;
  dependencies: string[]; tags: string[]; completedAt: string | null; _count: { comments: number };
}
export type Roadmap = { id: string; title: string; milestone: string; startOn: string | null; endOn: string | null; position: number; done: boolean; assigneeId: string | null; assignee?: Named }
export type Sprint = Named & { goal: string; startOn: string; endOn: string; capacity: number; status: string; review: string; retrospective: string;
  event?: { startAt: string }; completedPoints: number | null; snapshots: { day: string; total: number; remaining: number }[] }
export type Quality = { id: string; kind: string; status: string; severity: string; title: string; description: string; evidence: string; assigneeId: string | null; assignee?: Named; dueOn: string | null }
export type Budget = { id: string; category: string; amount: string; currency: string; recordedOn: string; actual: boolean; notes: string }
export type Deployment = { id: string; ownerId: string; owner: Named; environment: string; status: string; deployedOn: string; productionUrl?: string; testUrl?: string; notes: string }
export type Release = { id: string; version: string; releaseOn: string; changes: string; deployments: Deployment[] }
export type Product = Named & {
  description: string; logoUrl: string | null; objectives: string; scope: string; audience: string; ownerId: string; owner: Named; type: string;
  internalUse: boolean; status: string; startOn: string; launchOn: string; technology: string[]; repositories: string[]; url: string | null; updatedAt: string; deployedOn: string | null;
  idea?: Named; members: { userId: string; user: Named }[]; businessModels: Named[]; budgets?: Budget[]; roadmap: Roadmap[]; columns: Column[];
  tasks: Work[]; sprints: Sprint[]; quality: Quality[]; releases: Release[]; comments: Comment[];
}
export type Metric = { id: string; month: string; updatedAt: string; source: string; currency: string; registered: number | null; active: number | null;
  revenue: string | null; expense: string | null; recurring: string | null; note: string; custom: { name: string; value: number; unit: string }[] }
export type Application = Named & { category: string; description: string; logoUrl: string | null; url: string | null; ownerId: string; owner: Named;
  productId: string | null; product?: Named & { url: string | null }; status: string; roleKeys: string[]; architecture: string; showInCity: boolean; sortOrder: number;
  building?: { positionX: number; positionZ: number };
}

export const vocabulary = {
  idea: { DRAFT: 'Borrador', PROPOSED: 'Propuesta', EVALUATION: 'En evaluación', CHANGES: 'Requiere mejoras', APPROVED: 'Aprobada', POSTPONED: 'Pospuesta', REJECTED: 'Rechazada', CONVERTED: 'Convertida en proyecto' },
  decision: { APPROVE: 'Aprobar', REJECT: 'Rechazar', CHANGES: 'Solicitar mejoras', POSTPONE: 'Posponer' },
  type: { COMMERCIAL: 'Producto comercial', INTERNAL: 'Aplicación interna', EXPERIMENTAL: 'Experimental' },
  product: { PLANNING: 'Planificación', DEVELOPMENT: 'Desarrollo', TESTING: 'Pruebas', DEPLOYED: 'Desplegado', MAINTENANCE: 'Mantenimiento', PAUSED: 'En pausa', RETIRED: 'Retirado' },
  work: { EPIC: 'Épica', STORY: 'Historia de usuario', FEATURE: 'Funcionalidad', TASK: 'Tarea técnica', BUG: 'Error', IMPROVEMENT: 'Mejora' },
  sprint: { PLANNED: 'Planificado', ACTIVE: 'Activo', CLOSED: 'Cerrado' },
  quality: { TEST: 'Caso de prueba', BUG: 'Bug', CHECK: 'Checklist de despliegue', INCIDENT: 'Incidencia', REQUEST: 'Solicitud de mejora', DEBT: 'Deuda técnica' },
  resolution: { OPEN: 'Pendiente', DOING: 'En revisión', PASSED: 'Validado', FAILED: 'Fallido', RESOLVED: 'Resuelto' },
  env: { TEST: 'Pruebas', STAGING: 'Preproducción', PRODUCTION: 'Producción' },
  deploy: { PLANNED: 'Planificado', SUCCESS: 'Exitoso', FAILED: 'Fallido', ROLLED_BACK: 'Revertido' },
  app: { DRAFT: 'Borrador', ACTIVE: 'Activa', DISABLED: 'Desactivada', RETIRED: 'Retirada' },
  architecture: { CORPORATE: 'Edificio corporativo', TECH_TOWER: 'Torre tecnológica', OPERATIONS: 'Centro de operaciones', LABORATORY: 'Laboratorio', STORAGE: 'Centro de almacenamiento', MODULAR: 'Edificio modular' },
  roles: { PARTNER: 'Socio', ADMIN: 'Administrador', LEAD: 'Líder de proyecto', MEMBER: 'Colaborador' },
}
