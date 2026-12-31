import { useState } from 'react'
import { choices, useData, useWrite, type External } from './data'
import { Button, Data, Editor, PageTitle, Panel, Status } from './ui'

export function ExternalSettings() {
  const data = useData<External>('/external-applications/practicantes/settings')
  const [editing, edit] = useState(false)
  const write = useWrite()
  return <>
    <PageTitle title="Plataforma de practicantes" description="Configura el enlace que abrirá el edificio Practicantes en la ciudad." />
    <Data source={data}>{(row) => <>
      <Panel title={row.name} actions={<Button onClick={() => edit(true)}>Editar vínculo</Button>}>
        <dl className="biz-facts"><div><dt>URL</dt><dd>{row.url || 'Pendiente de vinculación'}</dd></div><div><dt>Estado</dt><dd><Status tone={row.active ? 'active' : 'neutral'}>{row.active ? 'Activo' : 'Inactivo'}</Status></dd></div></dl>
      </Panel>
      {editing && <Editor title="Configurar vínculo" fields={[
        { key: 'name', label: 'Nombre de la plataforma', required: true, wide: true },
        { key: 'url', label: 'URL externa', type: 'url', wide: true },
        { key: 'icon', label: 'Icono', type: 'select', required: true, choices: choices({ graduation: 'Graduación', people: 'Equipo', briefcase: 'Maletín', link: 'Enlace' }) },
        { key: 'active', label: 'Vínculo activo', type: 'check' },
      ]} defaults={{ name: row.name, url: row.url ?? '', icon: row.icon, active: row.active }} onClose={() => edit(false)} onSave={async (values) => {
        await write.mutateAsync({ path: '/external-applications/practicantes/settings', method: 'PUT', data: { ...values, url: values.url || null } })
      }} />}
    </>}</Data>
  </>
}
