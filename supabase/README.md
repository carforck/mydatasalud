# Supabase y motor de IA — DataSalud

Hoy todo vive en el navegador (`localStorage`, `src/lib/store.ts`). Esta carpeta deja listo el
paso a Supabase sin haber creado ningún proyecto todavía.

## 1. Motor de extracción (Gemini)

- Ruta: `POST /api/extraer` (`src/app/api/extraer/route.ts`, lógica en `src/lib/ia/servidor.ts`).
  Recibe `multipart/form-data` con el campo `archivo` (PDF, imagen o audio; máx. 15 MB) y devuelve
  una `Extraccion` (`src/lib/ia/contrato.ts`) **para revisión**: nunca se guarda sola.
- Modelo por defecto: `gemini-3.8-flash` (cámbialo con `GEMINI_MODEL`).
- Sin `GEMINI_API_KEY` (ni `GOOGLE_GENERATIVE_AI_API_KEY`) responde en modo `"simulado"` con datos
  ficticios tras ~1,2 s, para probar la interfaz.

### Importante: usa la API de PAGO de Gemini

Los documentos son datos clínicos. **El plan gratuito de la API de Gemini permite a Google usar las
entradas y salidas para mejorar sus productos.** Usa una llave de un proyecto de Google Cloud / AI Studio
con **facturación activa** (plan de pago), cuyos términos excluyen ese uso. Revisa los términos vigentes
antes de cargar documentos reales.

### La llave va solo en el servidor

- Guárdala en `.env.local` (local) o en las variables de entorno del hosting. **Nunca** con prefijo
  `NEXT_PUBLIC_`, nunca en el repositorio ni en el código del cliente.
- La ruta no registra en logs el contenido de los archivos; solo tipo y tamaño cuando hay error.

Prueba rápida:

```bash
curl -F "archivo=@examen.pdf;type=application/pdf" http://localhost:3010/api/extraer
curl -F "archivo=@nota.m4a;type=audio/mp4"         http://localhost:3010/api/extraer
```

## 2. Activar Supabase

1. Crear un proyecto en Supabase (región más cercana: `sa-east-1`, São Paulo).
2. Ejecutar `migrations/0001_esquema.sql` (SQL Editor o `supabase db push` con la CLI vinculada).
   Crea las tablas, índices `(user_id, fecha)`, RLS "solo el dueño" en **todas** las tablas y el bucket
   privado `documentos` (carpeta raíz = `auth.uid()`).
3. Auth: habilitar solo correo con enlace mágico (o passkey) y desactivar registros abiertos tras crear
   la cuenta del paciente.
4. Copiar `.env.example` a `.env.local` y completar `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (y `SUPABASE_SERVICE_ROLE_KEY` solo si se necesita en el servidor).
5. Instalar `@supabase/supabase-js` y `@supabase/ssr`.

Notas del esquema:

- `id` es texto y la clave primaria es `(user_id, id)`: se conservan los IDs del store local
  (`"m1"`, UUIDs) y las referencias (`lugar_id`, `medicamento_id`…) son compuestas, así que una fila no
  puede apuntar a datos de otro usuario.
- `Intervencion.etapas[]` → tabla `etapas_dosis`; `Laboratorio.resultados[]` → `resultados_lab`
  (`valor` numérico en `valor_num`, textual en `valor_texto`); `Perfil.documentos[]` → `documentos_identidad`.
- `dataUrl`/`audioDataUrl` se reemplazan por rutas en Storage (`storage_path`, `audio_path`):
  `<user_id>/<documento_id>/<nombre>`.
- `enlaces_compartidos` guarda el enlace temporal del modo consulta (`token`, `desde`, `hasta`,
  `secciones`, `expira_en`, `revocado`).

## 3. Plan de migración del store local

Objetivo: **misma interfaz** para las pantallas (`useSalud`, `agregar`, `actualizar`, `eliminar`,
`setPerfil`, `restablecer`, `useHidratado`), cambiando solo la persistencia.

1. **Repositorio**: crear `src/lib/repo/` con una interfaz `Repositorio` (`listar(coleccion)`,
   `crear`, `actualizar`, `eliminar`, `perfil`) y dos implementaciones: `RepoLocal` (lo actual) y
   `RepoSupabase` (mapea camelCase ⇄ snake_case y arma/desarma `etapas`, `resultados` y `documentos`).
2. **Store**: `useSalud` sigue siendo zustand, pero carga desde el repositorio al iniciar sesión y
   aplica cambios de forma optimista (actualiza el estado y luego persiste; si falla, revierte y avisa).
   Mantener `persist` como caché offline.
3. **Importación única**: pantalla "Subir mis datos a la nube" que lee `localStorage["datasalud-v1"]`,
   inserta en orden (lugares → documentos → medicamentos → intervenciones → etapas → laboratorios →
   resultados → resto) y sube los `dataUrl` a Storage. Idempotente gracias a `(user_id, id)` + `upsert`.
4. **Archivos**: el Expediente sube a `documentos/<uid>/<id>/<archivo>` y muestra con URLs firmadas
   de corta duración (`createSignedUrl`, 5 min). `/api/extraer` puede recibir la ruta en lugar del archivo.
5. **Enlace temporal (QR)** del modo consulta: el botón crea una fila en `enlaces_compartidos`; una ruta
   pública `/c/[token]` llama a una función `security definer` (o a un route handler con la service role)
   que valida `expira_en > now()` y `not revocado` y devuelve **solo** los datos del periodo y secciones
   del enlace, reutilizando `construirInforme` (`src/components/consulta/informe.ts`). Nunca exponer la
   service role al cliente.
6. Retirar `RepoLocal` como fuente de verdad cuando la importación esté verificada.

## Pendientes

- Validar la migración en un proyecto real (no se ha ejecutado contra Postgres).
- `.gitignore` ignora `.env*`, lo que incluye `.env.example`; añadir `!.env.example` si se quiere versionar.
