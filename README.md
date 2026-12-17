# HUSAI – Asistente Digital Juvenil

Plataforma moderna, responsive y administrable para jóvenes de una congregación cristiana, integrando **calendario interactivo**, **integraciones juveniles**, **slider configurable de versículos bíblicos**, **actualización de datos** y el módulo **911 – Estamos Contigo** con directorio y asignación aleatoria segura en backend.

## Estructura del Proyecto

```text
husai/
├── supabase/
│   ├── migrations/001_initial_schema.sql   # Tablas, enums, RLS, Storage y RPC seguro assign_random_911_contact
│   └── seed.sql                            # Datos iniciales (sin URL inventada para actualización de datos)
├── web/                                    # Aplicación Web (React + TypeScript + Tailwind CSS + Vite)
└── mobile/                                 # Aplicación Móvil (React Native + Expo + TypeScript)
```

## Funcionalidades Principales

### Experiencia Juvenil (Web y Móvil)
- **Inicio**: Encabezado con logo configurable, slider automático accesible de versículos bíblicos (con imágenes o degradados elegantes), mensaje de bienvenida, próxima actividad destacada, próximas 3 actividades, acceso destacado al **911 – Estamos Contigo** y sección de **Actualización de datos**.
- **Calendario Interactivo**: Vistas **Mensual**, **Semanal** y **Lista**, búsqueda, filtros por las 7 categorías y próximas/anteriores, con modal de detalle.
- **Integraciones**: Vista dedicada a próximas y anteriores integraciones juveniles.
- **Módulo 911 – Estamos Contigo**:
  - **Opción 1 – Elegir a quién contactar**: Directorio organizado por prioridad y categoría con WhatsApp, Llamada y SMS preconfigurado (`"Un joven te va a contactar, por favor prepárate para atender su comunicación"`), además de opción rápida para regresar al directorio si no contestan.
  - **Opción 2 – Quiero que HUSAI elija por mí**: Pregunta voluntaria de preferencia de género (nunca almacenada), asignación verdaderamente aleatoria desde el backend (`assign_random_911_contact`), tarjeta de contacto con WhatsApp/Llamar/SMS y botón **BUSCAR OTRA PERSONA** que mantiene la preferencia inicial y excluye contactos ya intentados.
  - Nota visible de servicios oficiales de emergencia y protección de privacidad.
- **Actualización de Datos**: Mensaje oficial y botón `ACTUALIZAR MIS DATOS` hacia el enlace configurado por el administrador (vacío por defecto hasta configurarlo).

### Panel Administrativo Privado (`/admin`)
Protegido por autenticación y rol `admin` (tanto en rutas como en políticas RLS de Supabase):
1. **Resumen** (KPIs + métricas anónimas semanales)
2. **Calendario** administrativo
3. **Actividades** (CRUD completo + subida de imágenes + destacar)
4. **Integraciones** (gestión dedicada)
5. **Contactos 911** (CRUD completo, género, prioridad, estado Activo/Inactivo/No disponible, disponibilidad aleatoria, canales, consentimiento voluntario verificado)
6. **Versículos bíblicos** (CRUD completo, imagen o degradado, orden, activar/desactivar, vista previa en vivo)
7. **Actualización de datos** (enlace externo configurable + vista previa)
8. **Usuarios y roles** (`joven` / `admin`, activar/desactivar)
9. **Configuración** (nombre, subtítulo, logo configurable, bienvenida y nota de emergencia)

---

## Puesta en Marcha Rápida

### 1. Ejecutar la Aplicación Web (Modo Demo Local inmediato)
Sin necesidad de credenciales previas, puedes iniciar la app web con persistencia local (`localStorage`) y cuentas demo (`admin@husai.app` y `joven@husai.app`):

```bash
cd web
npm install
npm run dev
```

Abre `http://localhost:5173` y usa los botones de acceso rápido en `/ingresar` para probar tanto el rol **Joven** como el rol **Administrador**.

### 2. Conectar Supabase (Base de Datos Real Compartida Web + Móvil)
1. Crea un proyecto en [Supabase](https://supabase.com).
2. En **SQL Editor**, ejecuta primero `supabase/migrations/001_initial_schema.sql` y luego `supabase/seed.sql`.
3. Registra tu primer usuario en la app y promuévelo a administrador ejecutando en SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'tu-correo@ejemplo.com';
   ```
4. Copia `web/.env.example` a `web/.env` y completa:
   ```env
   VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
   VITE_SUPABASE_ANON_KEY=TU-ANON-KEY
   ```
5. Reinicia `npm run dev`.

### 3. Ejecutar la Aplicación Móvil (React Native + Expo)
```bash
cd mobile
npm install
cp .env.example .env   # Configura EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY
npx expo start
```
