-- DataSalud · esquema inicial (equivalente a las colecciones de src/lib/store.ts)
-- Cada fila pertenece a un usuario (auth.users). RLS: solo el dueño puede leer/escribir.
-- Los IDs son texto para conservar los del store local (p. ej. "m1", UUIDs de crypto.randomUUID());
-- la clave primaria es (user_id, id) y las referencias internas son compuestas, de modo que
-- una fila nunca puede apuntar a datos de otro usuario.

-- ─── Perfil ──────────────────────────────────────────────────────────────────
create table public.perfil (
  user_id          uuid primary key references auth.users (id) on delete cascade,
  nombre           text not null,
  nacimiento       date not null,
  sexo             text not null check (sexo in ('M', 'F')),
  estatura_m       numeric(4, 2) not null check (estatura_m > 0),
  ciudad           text,
  eps              text,
  regimen          text,
  ips_primaria     text,
  programa         text,
  meta_peso_kg     numeric(5, 1),
  meta_cintura_cm  numeric(5, 1),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.documentos_identidad (
  user_id     uuid not null references auth.users (id) on delete cascade,
  id          text not null default gen_random_uuid()::text,
  tipo        text not null check (tipo in ('TI', 'CC', 'RC', 'PA')),
  numero      text not null,
  desde       date,
  hasta       date,
  aproximado  boolean not null default false,
  created_at  timestamptz not null default now(),
  primary key (user_id, id)
);

-- ─── Catálogos ───────────────────────────────────────────────────────────────
create table public.lugares (
  user_id     uuid not null references auth.users (id) on delete cascade,
  id          text not null default gen_random_uuid()::text,
  nombre      text not null,
  tipo        text not null check (tipo in ('ips', 'clinica', 'laboratorio', 'gimnasio', 'farmacia', 'otro')),
  ciudad      text,
  direccion   text,
  created_at  timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.documentos (
  user_id       uuid not null references auth.users (id) on delete cascade,
  id            text not null default gen_random_uuid()::text,
  nombre        text not null,
  tipo          text not null check (tipo in ('laboratorio', 'historia_clinica', 'formula', 'imagen', 'audio', 'otro')),
  fecha         date not null,
  mime          text not null,
  tamano        bigint not null,
  storage_path  text,                 -- ruta en el bucket "documentos": <user_id>/<id>/<archivo> (reemplaza dataUrl)
  estado        text not null default 'pendiente' check (estado in ('pendiente', 'procesando', 'revisar', 'procesado')),
  extraccion    jsonb,                -- Extraccion (src/lib/ia/contrato.ts), pendiente de revisión
  notas         text,
  created_at    timestamptz not null default now(),
  primary key (user_id, id)
);

-- ─── Mediciones y diagnósticos ───────────────────────────────────────────────
create table public.mediciones (
  user_id     uuid not null references auth.users (id) on delete cascade,
  id          text not null default gen_random_uuid()::text,
  fecha       date not null,
  peso_kg     numeric(5, 1),
  cintura_cm  numeric(5, 1),
  pa_sis      smallint,
  pa_dia      smallint,
  fc          smallint,
  grasa_pct   numeric(4, 1),
  nota        text,
  fuente      text not null default 'manual' check (fuente in ('historia_clinica', 'manual', 'ia', 'dispositivo')),
  created_at  timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.diagnosticos (
  user_id     uuid not null references auth.users (id) on delete cascade,
  id          text not null default gen_random_uuid()::text,
  cie10       text,
  nombre      text not null,
  desde       text,                   -- admite "AAAA", "AAAA-MM" o "AAAA-MM-DD"
  estado      text not null,
  notas       text,
  verificado  boolean not null default false,
  created_at  timestamptz not null default now(),
  primary key (user_id, id)
);

-- ─── Tratamiento ─────────────────────────────────────────────────────────────
create table public.medicamentos (
  user_id           uuid not null references auth.users (id) on delete cascade,
  id                text not null default gen_random_uuid()::text,
  nombre            text not null,
  principio_activo  text not null,
  concentracion     text not null,
  via               text not null,
  posologia         text not null,
  momento           text not null check (momento in ('mañana', 'noche', 'tópico', 'otro')),
  categoria         text not null check (categoria in ('cardiovascular', 'metabolico', 'dermatologico', 'peso', 'otro')),
  prescriptor       text,
  inicio            date,
  fin               date,
  activo            boolean not null default true,
  notas             text,
  created_at        timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.tomas (
  user_id         uuid not null references auth.users (id) on delete cascade,
  id              text not null default gen_random_uuid()::text,
  medicamento_id  text not null,
  fecha           date not null,
  hora            time,
  tomada          boolean not null,
  created_at      timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, medicamento_id) references public.medicamentos (user_id, id) on delete cascade
);

create table public.intervenciones (
  user_id     uuid not null references auth.users (id) on delete cascade,
  id          text not null default gen_random_uuid()::text,
  tipo        text not null check (tipo in ('farmaco', 'ejercicio', 'dieta', 'programa', 'otro')),
  nombre      text not null,
  inicio      date not null,
  fin         date,
  lugar_id    text,
  notas       text,
  created_at  timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, lugar_id) references public.lugares (user_id, id) on delete set null (lugar_id)
);

-- Intervencion.etapas[] del store
create table public.etapas_dosis (
  user_id          uuid not null references auth.users (id) on delete cascade,
  id               text not null default gen_random_uuid()::text,
  intervencion_id  text not null,
  dosis            text not null,
  inicio           date not null,
  fin              date,
  created_at       timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, intervencion_id) references public.intervenciones (user_id, id) on delete cascade
);

-- ─── Exámenes ────────────────────────────────────────────────────────────────
create table public.laboratorios (
  user_id       uuid not null references auth.users (id) on delete cascade,
  id            text not null default gen_random_uuid()::text,
  fecha         date not null,
  lugar_id      text,
  documento_id  text,
  created_at    timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, lugar_id) references public.lugares (user_id, id) on delete set null (lugar_id),
  foreign key (user_id, documento_id) references public.documentos (user_id, id) on delete set null (documento_id)
);

-- Laboratorio.resultados[] del store. `valor` es number | string: se guarda en una de las dos columnas.
create table public.resultados_lab (
  user_id         uuid not null references auth.users (id) on delete cascade,
  id              text not null default gen_random_uuid()::text,
  laboratorio_id  text not null,
  analito         text not null,      -- AnalitoKey (glucosa, hba1c, ldl, …) o nombre libre
  valor_num       numeric,
  valor_texto     text,
  unidad          text,
  referencia      text,
  interpretacion  text,
  created_at      timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, laboratorio_id) references public.laboratorios (user_id, id) on delete cascade,
  check (valor_num is not null or valor_texto is not null)
);

create table public.estudios (
  user_id     uuid not null references auth.users (id) on delete cascade,
  id          text not null default gen_random_uuid()::text,
  fecha       date not null,
  tipo        text not null,
  hallazgo    text not null,
  lugar_id    text,
  created_at  timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, lugar_id) references public.lugares (user_id, id) on delete set null (lugar_id)
);

create table public.consultas (
  user_id       uuid not null references auth.users (id) on delete cascade,
  id            text not null default gen_random_uuid()::text,
  fecha         date not null,
  especialidad  text not null,
  profesional   text,
  lugar_id      text,
  resumen       text not null,
  pa_sis        smallint,
  pa_dia        smallint,
  created_at    timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, lugar_id) references public.lugares (user_id, id) on delete set null (lugar_id)
);

-- ─── Bitácora, calendario y preguntas ────────────────────────────────────────
create table public.bitacora (
  user_id      uuid not null references auth.users (id) on delete cascade,
  id           text not null default gen_random_uuid()::text,
  fecha_hora   timestamptz not null,
  fecha        date generated always as ((fecha_hora at time zone 'America/Bogota')::date) stored,
  dimensiones  jsonb not null default '{}'::jsonb,   -- Record<DimensionBienestar, 1..5>
  sintomas     text[] not null default '{}',
  nota         text,
  audio_path   text,                                 -- ruta en el bucket (reemplaza audioDataUrl)
  para_medico  boolean not null default false,
  created_at   timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.eventos (
  user_id     uuid not null references auth.users (id) on delete cascade,
  id          text not null default gen_random_uuid()::text,
  fecha       date not null,
  hora        time,
  tipo        text not null check (tipo in ('cita', 'examen', 'medicamento', 'recordatorio')),
  titulo      text not null,
  lugar_id    text,
  notas       text,
  created_at  timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, lugar_id) references public.lugares (user_id, id) on delete set null (lugar_id)
);

create table public.preguntas (
  user_id     uuid not null references auth.users (id) on delete cascade,
  id          text not null default gen_random_uuid()::text,
  texto       text not null,
  creada      timestamptz not null default now(),
  fecha       date generated always as ((creada at time zone 'America/Bogota')::date) stored,
  resuelta    boolean not null default false,
  created_at  timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.alternativas (
  user_id           uuid not null references auth.users (id) on delete cascade,
  id                text not null default gen_random_uuid()::text,
  nombre            text not null,
  principio_activo  text not null,
  via               text not null check (via in ('oral', 'inyectable', 'no farmacológica', 'quirúrgica')),
  categoria         text not null check (categoria in ('farmaco', 'habito', 'procedimiento')),
  registro_invima   text,
  estado_invima     text not null check (estado_invima in ('vigente', 'sin registro', 'no aplica', 'por verificar')),
  indicacion        text not null,
  precios           jsonb not null default '[]'::jsonb,  -- PrecioReferencia[]
  notas             text,
  puntajes          jsonb not null default '{}'::jsonb,  -- criterio -> 1..5
  created_at        timestamptz not null default now(),
  primary key (user_id, id)
);

-- ─── Enlace temporal del modo consulta ───────────────────────────────────────
create table public.enlaces_compartidos (
  user_id     uuid not null references auth.users (id) on delete cascade,
  id          uuid not null default gen_random_uuid(),
  token       text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),  -- 244 bits aleatorios
  desde       date not null,
  hasta       date not null,
  secciones   jsonb not null default '[]'::jsonb,      -- SeccionId[] (src/components/consulta/informe.ts)
  expira_en   timestamptz not null default now() + interval '24 hours',
  revocado    boolean not null default false,
  created_at  timestamptz not null default now(),
  primary key (user_id, id),
  check (desde <= hasta)
);

-- ─── Índices por (user_id, fecha) ────────────────────────────────────────────
create index on public.mediciones (user_id, fecha);
create index on public.tomas (user_id, fecha);
create index on public.tomas (user_id, medicamento_id);
create index on public.intervenciones (user_id, inicio);
create index on public.etapas_dosis (user_id, inicio);
create index on public.laboratorios (user_id, fecha);
create index on public.resultados_lab (user_id, laboratorio_id);
create index on public.resultados_lab (user_id, analito);
create index on public.estudios (user_id, fecha);
create index on public.consultas (user_id, fecha);
create index on public.bitacora (user_id, fecha);
create index on public.eventos (user_id, fecha);
create index on public.documentos (user_id, fecha);
create index on public.preguntas (user_id, fecha);
create index on public.documentos_identidad (user_id, desde);
create index on public.diagnosticos (user_id, desde);
create index on public.medicamentos (user_id, inicio);
create index on public.enlaces_compartidos (user_id, expira_en);

-- updated_at del perfil
create or replace function public.tocar_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger perfil_updated_at before update on public.perfil
  for each row execute function public.tocar_updated_at();

-- ─── RLS: solo el dueño, en TODAS las tablas ─────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'perfil', 'documentos_identidad', 'lugares', 'documentos', 'mediciones', 'diagnosticos', 'medicamentos',
    'tomas', 'intervenciones', 'etapas_dosis', 'laboratorios', 'resultados_lab', 'estudios', 'consultas',
    'bitacora', 'eventos', 'preguntas', 'alternativas', 'enlaces_compartidos'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy "dueño: leer" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "dueño: crear" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "dueño: actualizar" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "dueño: borrar" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- ─── Storage: bucket privado "documentos", carpeta raíz = auth.uid() ─────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('documentos', 'documentos', false, 15728640)  -- 15 MB, igual que /api/extraer
on conflict (id) do nothing;

create policy "documentos: dueño lee" on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documentos: dueño sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documentos: dueño actualiza" on storage.objects for update to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documentos: dueño borra" on storage.objects for delete to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
