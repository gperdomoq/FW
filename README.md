# Convive

Aplicación web para comparar zonas y apartamentos de Bogotá con datos abiertos (transporte, seguridad, calidad del aire y servicios). Proyecto de ISIS3710, Universidad de los Andes.

## Funcionalidades

| Integrante | Requerimiento | HU | Rutas |
|---|---|---|---|
| Carolina | R01 Gestión de usuarios | HU01–HU04 | `/es/registro`, `/es/login`, `/es/perfil` |
| Carolina | R02 Preferencias | HU05–HU08 | `/es/preferencias` |
| Carolina | R03 Historial | HU09–HU12 | `/es/historial` |
| Carolina | R16 Asistente inteligente | HU13–HU15 | `/es/asistente` |
| Danna | R04 Gestión de localidades y zonas | HU16–HU19 | `/es/zonas`, `/es/zonas/nueva`, `/es/zonas/[id]`, `/es/zonas/[id]/editar` |
| Danna | R05 Actualización de información geográfica | HU20–HU22 | `/es/datos`, `/es/datos/[id]` |
| Danna | R07 Búsqueda mediante mapa | HU23–HU25, HU57 | `/es/mapa` |
| Danna | R11 Análisis personalizado | HU26–HU28, HU58 | `/es/analisis`, `/es/zonas/[id]` |
| Gaby | R06 Búsqueda de zonas | HU29–HU31 | `/es/zonas` |
| Gaby | R12 Alertas | HU32–HU35 | `/es/alertas`, `/es/alertas/nueva`, `/es/alertas/[id]/editar` |
| Gaby | R13 Notificaciones | HU36–HU38 | `/es/notificaciones` |
| Gaby | R15 Foro | HU39–HU42 | `/es/foro`, `/es/foro/nuevo`, `/es/foro/[id]` |
| Martín | R08 Búsqueda de apartamentos | HU43–HU45 | `/es/apartamentos`, `/es/apartamentos/[id]` |
| Martín | R09 Gestión de apartamentos | HU46–HU49 | `/es/apartamentos` |
| Martín | R10 Comparación | HU50–HU52 | `/es/comparar`, `/es/guardados` |
| Martín | R14 Calificaciones | HU53–HU56 | `/es/apartamentos/[id]`, `/es/zonas/[id]` |

Todas las rutas existen también en inglés cambiando `/es` por `/en`.

## Ejecución con Docker

Requisito: tener Docker Desktop abierto.

Versión de producción:

```bash
docker compose up --build
```

Versión de desarrollo (recarga los cambios del código):

```bash
docker compose -f docker-compose.dev.yml up --build
```

La aplicación queda en http://localhost:3000 y abre en `/es`. Para detenerla:

```bash
docker compose down
```

También se pueden usar los scripts `npm run docker:up`, `npm run docker:dev` y `npm run docker:down`.

## Justificaciones técnicas

- **Next.js 16 (App Router) con TypeScript:** es el framework del curso. Las rutas quedan organizadas por carpetas dentro de `src/app/[locale]/` y TypeScript permite detectar errores de tipos antes de ejecutar.
- **Tailwind CSS 4:** los colores y estilos del diseño de Figma están definidos como variables en `globals.css`, así todas las páginas usan la misma paleta y los mismos componentes (`.tarjeta`, `.btn-primario`).
- **Internacionalización con next-intl:** todos los textos están en `src/messages/es.json` y `en.json`. La ruta lleva el idioma (`/es`, `/en`) y el usuario lo cambia desde el menú.
- **Accesibilidad:** etiquetas en todos los campos, mensajes de error con `aria-invalid` y `role="alert"`, estados que cambian con `aria-live`, diálogos de confirmación que se cierran con Escape y navegación completa con teclado. En el mapa, la lista de zonas es la alternativa accesible.
- **Hooks personalizados:** la lógica de estado está separada de la interfaz en hooks como `useZonas`, `useFormulario`, `useSincronizacion`, `useAnalisis` y `useFiltrosMapa`. Los cálculos (conveniencia, distancias, filtros) son funciones puras en `src/lib/`.
- **Datos simulados:** mientras no existe el back, los servicios de `src/services/` y `src/lib/storage.ts` guardan en `localStorage`. Cada servicio tiene la llamada `fetch` lista para cambiarla por la API en el ciclo 2 sin tocar los componentes.
- **Mapa con Leaflet y OpenStreetMap:** es gratuito y no necesita llave de API. La búsqueda de direcciones usa Nominatim, limitado a Bogotá.
- **Asistente (bono IA):** recibe la pregunta del usuario y muestra una respuesta simulada después de un estado de carga. La conexión real con el modelo se hace en el ciclo 2.
- **Docker:** el `Dockerfile` tiene tres etapas (dependencias, build y ejecución) para que la imagen final solo lleve lo necesario. Usa `node:20-alpine` y corre con un usuario sin permisos de administrador.
- **Pruebas:** pruebas unitarias con Jest y React Testing Library (`npm test`) y pruebas E2E con Cypress (`npx cypress run`), con un caso exitoso y uno que falla por historia de usuario.
