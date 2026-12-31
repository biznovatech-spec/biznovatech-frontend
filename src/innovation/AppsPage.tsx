import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, GraduationCap, Plus } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { Brand } from '../components/ui/Brand'
import { choices, label, options, useData, type External, type Named } from '../business/data'
import { Button, Data, Empty, PageTitle, Panel, Status } from '../business/ui'
import { apiRoot, vocabulary as v, type Application, type Product } from './data'
import { Facts, line, Logo, multiple, number, RecordEditor, select } from './shared'

const path = apiRoot + '/apps'

function AppEditor({ row, close }: { row?: Application; close: () => void }) {
  const user = useAuth().user!
  const users = useData<Named[]>('/team/directory')
  const products = useData<Product[]>(apiRoot + '/products')
  const eligible = products.data?.filter((product) => ((product.type === 'INTERNAL' || product.internalUse) && ['DEPLOYED', 'MAINTENANCE'].includes(product.status)) || product.id === row?.productId)
  return <RecordEditor title={row ? 'Editar aplicación' : 'Registrar aplicación corporativa'} path={path} id={row?.id} close={close}
    fields={[line('name', 'Nombre', 'text', true), line('category', 'Categoría', 'text', true), line('description', 'Descripción', 'textarea'),
      line('logoUrl', 'URL del logo', 'url'), select('ownerId', 'Responsable', options(users.data)), select('productId', 'Producto propio desplegado', options(eligible), false),
      { ...line('url', 'URL externa de acceso', 'url'), hint: 'Requerida al activar una aplicación que no esté vinculada a un producto.' },
      select('status', 'Estado', choices(v.app)), select('architecture', 'Tipo de edificio', choices(v.architecture)),
      number('sortOrder', 'Orden de visualización', 0, 10000), { ...multiple('roleKeys', 'Roles autorizados', choices(v.roles)), hint: 'Sin selección, la app activa está disponible para todo el equipo.' },
      line('showInCity', 'Mostrar edificio en la ciudad', 'check')]}
    defaults={{ name: row?.name ?? '', category: row?.category ?? '', description: row?.description ?? '', logoUrl: row?.logoUrl ?? '',
      ownerId: row?.ownerId ?? user.id, productId: row?.productId ?? '', url: row?.url ?? '', status: row?.status ?? 'DRAFT', architecture: row?.architecture ?? 'CORPORATE',
      sortOrder: String(row?.sortOrder ?? 0), roleKeys: row?.roleKeys ?? [], showInCity: row?.showInCity ?? false }}
    convert={(data) => ({ ...data, logoUrl: data.logoUrl || null, url: data.url || null, productId: data.productId || null, sortOrder: Number(data.sortOrder) })} />
}

export function AppsPage() {
  const user = useAuth().user!
  const manage = user.permissions.includes('innovation.publish')
  const apps = useData<{ applications: Application[]; interns: External }>(path)
  const [editing, edit] = useState<Application | 'new' | null>(null)
  return <>
    <PageTitle title="Apps internas" description="Aplicaciones corporativas, enlaces externos y edificios de la ciudad." actions={manage && <Button variant="primary" onClick={() => edit('new')}><Plus size={17} />Registrar aplicación</Button>} />
    <Data source={apps}>{({ applications, interns }) => <div className="innovation-cards">
      <article className="innovation-card">
        <div className="innovation-identity"><span className="innovation-logo"><GraduationCap size={24} /></span><div><h3>{interns.name}</h3><Status>Externa · {interns.active ? 'Activa' : 'Pendiente de vinculación'}</Status></div></div>
        <div className="biz-actions">{interns.url && <a href={interns.url} target="_blank" rel="noreferrer">Abrir aplicación <ArrowUpRight size={14} /></a>}
          {user.permissions.includes('external.write') && <Link className="biz-button" to="/workspace/gestion/plataforma-practicantes">Configurar vínculo</Link>}</div>
      </article>
      {applications.map((row) => <article key={row.id} className="innovation-card">
        <div className="innovation-identity"><Logo url={row.logoUrl} title={row.name} /><div><h3>{row.name}</h3><Status tone={row.status === 'ACTIVE' ? 'active' : 'neutral'}>{label(v.app, row.status)}</Status></div></div>
        {row.description && <p>{row.description}</p>}
        <Facts rows={[
          ['Categoría', row.category], ['Responsable', row.owner.name], ['Origen', row.product?.name ?? 'URL externa'],
          ['Ciudad', row.showInCity && row.building && row.status === 'ACTIVE' ? label(v.architecture, row.architecture) : 'Fuera de la ciudad'],
          ['Acceso', row.roleKeys.length ? row.roleKeys.map((role) => label(v.roles, role)).join(', ') : 'Todo el equipo'],
        ]} />
        <div className="biz-actions">{manage && <Button onClick={() => edit(row)}>Configurar</Button>}
          {row.status === 'ACTIVE' && (!row.roleKeys.length || row.roleKeys.includes(user.roleKey)) &&
            (row.productId ? <Link className="biz-button" to={`/workspace/apps/${row.id}`}>Abrir app</Link> : row.url && <a href={row.url} target="_blank" rel="noreferrer">Abrir app <ArrowUpRight size={13} /></a>)}</div>
      </article>)}
    </div>}</Data>
    {editing && <AppEditor row={editing === 'new' ? undefined : editing} close={() => edit(null)} />}
  </>
}

export function AppLaunch() {
  const { app } = useParams()
  const source = useData<Application>(app ? `${path}/${app}/launch` : null)
  return <motion.main className="upcoming page-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <Brand /><Data source={source}>{(row) => <Panel>
      <Logo title={row.name} url={row.logoUrl} /><h1>{row.name}</h1><p>{row.description}</p>
      {row.url ? <a className="biz-button biz-primary" href={row.url} target="_blank" rel="noreferrer">Acceder a la aplicación <ArrowUpRight size={17} /></a> : <Empty>Acceso pendiente de configurar.</Empty>}
    </Panel>}</Data><Link className="biz-back" to="/workspace"><ArrowLeft size={16} />Volver a la ciudad</Link>
  </motion.main>
}
