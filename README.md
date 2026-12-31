# Biznovatech Workspace · Frontend

Interfaz de M3 Workspace, la plataforma interna de M3 Biznovatech. Una ciudad isométrica 3D da acceso a Gestión Empresarial y a Proyectos Innovadores.

La API está en [biznovatech-backend](https://github.com/biznovatech-spec/biznovatech-backend) y debe estar en ejecución para iniciar sesión.

## Tecnologías

React 19, TypeScript, Vite 7, Tailwind CSS 4, React Three Fiber, Framer Motion, TanStack Query y Docker con nginx.

## Requisitos

- Node.js 22.12 o superior
- El backend en `http://127.0.0.1:3001`
- Docker con Compose, si no usas npm

## Desarrollo con npm

```bash
git clone https://github.com/biznovatech-spec/biznovatech-frontend.git
cd biznovatech-frontend
npm ci
npm run dev
```

Abre http://127.0.0.1:5173. Las cuentas de demostración están en el README del backend.

## Inicio con Docker

```bash
docker compose up --build -d
```

nginx sirve la aplicación en http://127.0.0.1:5173 y envía `/api` al backend. Usa el mismo puerto que Vite, así que ejecuta solo uno de los dos.

## Variables de entorno

Ninguna es obligatoria en local. Para cambiarlas, copia `.env.example` a `.env`.

| Variable | Dónde se usa | Valor por defecto |
| --- | --- | --- |
| `VITE_API_BASE` | Ruta de la API en el navegador. Se fija al compilar | `/api` |
| `API_PROXY_TARGET` | Destino de `/api` con `npm run dev` y `npm run preview` | `http://127.0.0.1:3001` |
| `API_UPSTREAM` | Destino de `/api` con Docker Compose | `http://host.docker.internal:3001` |

Las variables `VITE_*` son visibles en el navegador: no guardes secretos en ellas. Si abres el frontend desde otro origen, añádelo a `APP_ORIGINS` en el backend.

## Comandos

| Comando | Acción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Comprueba los tipos y compila en `dist/` |
| `npm run preview` | Sirve la versión compilada |

## Módulos

| Ruta | Contenido |
| --- | --- |
| `/workspace` | Ciudad corporativa y misiones del día |
| `/workspace/gestion` | Resumen, misiones, calendario, clientes, proyectos, finanzas, cotizaciones, documentación, equipo y reportes |
| `/workspace/proyectos` | Portafolio, banco de ideas, desarrollo y apps internas |

## Estructura

```text
public/          Archivos estáticos
src/
  api/           Cliente HTTP
  business/      Gestión Empresarial y componentes compartidos
  components/    Ciudad 3D, espacio de trabajo y elementos de interfaz
  contexts/      Sesión del usuario
  data/          Módulos de la ciudad
  hooks/         Hooks reutilizables
  innovation/    Proyectos Innovadores
  pages/         Acceso y espacio de trabajo
```
