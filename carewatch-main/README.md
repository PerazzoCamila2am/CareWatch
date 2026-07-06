# CareWatch - MVP de Monitoreo y Cuidado de Adultos Mayores (React Native & Supabase)

Este es el producto mínimo viable (MVP) de **CareWatch**, una aplicación móvil desarrollada en **React Native (Expo)** y respaldada por **Supabase**, diseñada para el cuidado de adultos mayores en Argentina. El sistema permite registrar dos roles de usuario (Adulto Mayor y Familiar/Responsable), vincularlos mediante un código único en tiempo real, y simular eventos críticos de salud o del estado de un dispositivo wearable.

---

## 🛠️ Guía Paso a Paso para Configurar Supabase (Desde Cero)

Supabase es una alternativa a Firebase basada en PostgreSQL. Sigue estos pasos para crear tu base de datos y configurar las reglas de seguridad en menos de 5 minutos:

### 1. Crear el Proyecto en Supabase
1.  Ingresa a [Supabase Console](https://supabase.com/) e inicia sesión (puedes usar tu cuenta de GitHub).
2.  Presiona el botón **New Project**.
3.  Completa los datos del proyecto:
    *   **Name:** `CareWatch`
    *   **Database Password:** *Crea una contraseña segura y guárdala.*
    *   **Region:** Selecciona la región más cercana (ej. `sa-east-1` - São Paulo si estás en Argentina para menor latencia).
    *   **Pricing Plan:** Selecciona el plan gratuito (**Free**).
4.  Presiona **Create new project** y espera un par de minutos a que la base de datos se termine de aprovisionar.

### 2. Crear las Tablas y Políticas de Seguridad (SQL Editor)
Una vez creado el proyecto, configuraremos la base de datos de manera automatizada:

1.  En el menú lateral izquierdo de Supabase, haz clic en el icono del **SQL Editor** (icono con la etiqueta `SQL` o una hoja de código).
2.  Haz clic en **New query** (o un archivo en blanco).
3.  Copia y pega el siguiente bloque completo de código SQL:

```sql
-- Habilitar la extensión para generar UUIDs
create extension if not exists "uuid-ossp";

-- 1. TABLA DE USUARIOS PÚBLICOS
-- (Esta tabla almacena los perfiles públicos y se sincroniza con auth.users de Supabase)
create table public.users (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  email text not null,
  phone text,
  role text not null check (role in ('elder', 'caregiver')),
  fcm_token text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. TABLA DE VINCULACIÓN (RELACIONES)
create table public.relationships (
  id text primary key, -- Formato estructurado: elder_user_id + '_' + caregiver_user_id
  elder_user_id uuid references public.users(id) on delete cascade not null,
  caregiver_user_id uuid references public.users(id) on delete cascade not null,
  status text default 'active' not null check (status in ('active')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (elder_user_id, caregiver_user_id)
);

-- 3. TABLA DE ALERTAS
create table public.alerts (
  id uuid default gen_random_uuid() primary key,
  elder_user_id uuid references public.users(id) on delete cascade not null,
  type text not null check (type in ('SOS', 'FALL_DETECTED', 'BATTERY_LOW', 'DEVICE_DISCONNECTED', 'WATCH_SOS')),
  status text default 'active' not null check (status in ('active', 'acknowledged', 'resolved')),
  message text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  acknowledged_at timestamp with time zone,
  resolved_at timestamp with time zone,
  acknowledged_by text,
  resolved_by text,
  lat numeric not null,
  lng numeric not null,
  notified_users text[] not null -- Lista de UIDs de familiares notificados
);

-- 4. TABLA DE DISPOSITIVOS (WEARABLES)
create table public.devices (
  id uuid references public.users(id) on delete cascade primary key,
  device_name text not null,
  device_ble_id text not null,
  battery_level integer not null,
  connection_status text not null check (connection_status in ('connected', 'disconnected', 'unknown')),
  last_seen_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==========================================
-- DISPARADOR (TRIGGER) PARA CREACIÓN DE USUARIO
-- ==========================================
-- Sincroniza automáticamente los metadatos del registro de la App en public.users
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, name, email, role, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'elder'),
    new.raw_user_meta_data->>'phone'
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==========================================
-- SEGURIDAD ROW LEVEL SECURITY (RLS)
-- ==========================================
alter table public.users enable row level security;
alter table public.relationships enable row level security;
alter table public.alerts enable row level security;
alter table public.devices enable row level security;

-- Políticas de Users
create policy "Permitir inserción durante registro" on public.users for insert with check (auth.uid() = id);
create policy "Permitir edición de perfil propio" on public.users for update using (auth.uid() = id);
create policy "Permitir lectura para uno mismo o contactos vinculados" on public.users for select using (
  auth.uid() = id or exists (
    select 1 from public.relationships 
    where (relationships.elder_user_id = users.id and relationships.caregiver_user_id = auth.uid())
       or (relationships.caregiver_user_id = users.id and relationships.elder_user_id = auth.uid())
  )
);

-- Políticas de Relationships
create policy "Permitir lectura si eres parte de la relación" on public.relationships for select using (auth.uid() = elder_user_id or auth.uid() = caregiver_user_id);
create policy "Permitir vinculación para el familiar" on public.relationships for insert with check (auth.uid() = caregiver_user_id);
create policy "Permitir cambios si eres parte de la relación" on public.relationships for update using (auth.uid() = elder_user_id or auth.uid() = caregiver_user_id);

-- Políticas de Alerts
create policy "Permitir crear alertas al adulto mayor" on public.alerts for insert with check (auth.uid() = elder_user_id);
create policy "Permitir ver alertas al creador o familiar vinculado" on public.alerts for select using (
  auth.uid() = elder_user_id or exists (
    select 1 from public.relationships 
    where relationships.elder_user_id = alerts.elder_user_id and relationships.caregiver_user_id = auth.uid()
  )
);
create policy "Permitir modificar alertas al creador o familiar vinculado" on public.alerts for update using (
  auth.uid() = elder_user_id or exists (
    select 1 from public.relationships 
    where relationships.elder_user_id = alerts.elder_user_id and relationships.caregiver_user_id = auth.uid()
  )
);

-- Políticas de Devices
create policy "Permitir control de dispositivo al adulto mayor" on public.devices for all using (auth.uid() = id);
create policy "Permitir ver dispositivo al familiar vinculado" on public.devices for select using (
  exists (
    select 1 from public.relationships 
    where relationships.elder_user_id = devices.id and relationships.caregiver_user_id = auth.uid()
  )
);
```

4.  Presiona el botón **Run** (esquina inferior derecha del editor). Verás un mensaje indicando que el script se ejecutó con éxito. ¡Tu base de datos ya está completamente estructurada y protegida!

### 3. Habilitar la Sincronización en Tiempo Real (Realtime)
Para que las alertas aparezcan instantáneamente en la pantalla del familiar, debes habilitar la publicación en tiempo real de la tabla `alerts` y `devices`:

1.  En el menú lateral de Supabase, ve a **Database** (icono de cilindro base de datos).
2.  Haz clic en **Replication**.
3.  En la tabla `supabase_realtime` presiona el botón **Source** (o el botón para editar tablas bajo replicación).
4.  Activa los interruptores correspondientes a las tablas `alerts`, `devices` y `relationships` para habilitar el tiempo real en ellas.

---

## 📲 Configuración en la Aplicación React Native

### 1. Insertar Credenciales
1.  En la Consola de Supabase, ve a **Project Settings** (icono de engranaje abajo en la izquierda) y haz clic en **API**.
2.  Copia la **Project URL** y el **anon public key**.
3.  Abre el archivo [src/core/constants/AppConstants.js](file:///home/silva/projects/prueba/relojinteligenteprueba/relojinteligenteprueba/src/core/constants/AppConstants.js) en tu editor y reemplaza las constantes correspondientes:
    ```javascript
    supabaseUrl: 'COPIA_AQUÍ_TU_PROJECT_URL',
    supabaseAnonKey: 'COPIA_AQUÍ_TU_ANON_PUBLIC_KEY'
    ```

### 2. Instalar Dependencias
Asegúrate de tener instalado **Node.js**. En el directorio raíz de la aplicación, ejecuta:
```bash
npm install
```

### 3. Ejecutar y Probar el MVP
Una vez instaladas las dependencias y configuradas las credenciales de Supabase, ejecuta:
```bash
npm start
```
O bien:
```bash
npx expo start
```

#### Flujo de Prueba
1.  **Registro**: Registra un usuario como **Adulto Mayor** (ej. Juan) y otro como **Familiar** (ej. María) usando otra sesión o dispositivo móvil.
2.  **Vinculación**: Ve a la pantalla de vinculación de Juan y obtén su UID. Ve a la cuenta de María, entra a la vinculación y pega el UID de Juan.
3.  **SOS**: Presiona SOS o simula caídas y batería baja en el panel de simulación de Juan. Verás cómo impacta reactivamente y en tiempo real en la pantalla de María.
4.  **Atención de emergencias**: María podrá marcar como "Atendida" o "Resuelta" la alerta, limpiando la cola en tiempo real.
5.  **Verificación**: Puedes ir al **Table Editor** en la consola web de Supabase para ver cómo se crean e insertan los registros en tiempo real en las tablas `public.users`, `public.alerts` y `public.relationships`.
