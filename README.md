# SIBA – Asistente Digital Juvenil

Plataforma moderna, responsive y administrable para jóvenes de una congregación cristiana, integrando **calendario interactivo**, **integraciones juveniles**, **slider configurable de versículos bíblicos**, **base de datos juvenil interna con agrupación por barrios y detección de direcciones coincidentes y duplicados**, **notificaciones por correo** y el módulo **911 – Estamos Contigo**.

## Estructura del Proyecto

```text
husai/
├── supabase/
│   ├── SETUP_COMPLETO_SIBA.sql                       # Script todo-en-uno (Tablas, RLS, Storage, RPCs y Seed)
│   ├── migrations/001_initial_schema.sql             # Esquema base, RLS, Storage y RPC 911
│   ├── migrations/002_google_auth_and_notifications.sql
│   ├── migrations/003_youth_database.sql             # Base de datos juvenil + barrios/direcciones
│   └── functions/send-activity-notification/         # Edge Function para avisos de eventos por correo
├── web/                                              # Aplicación Web (React + TypeScript + Tailwind CSS + Vite)
└── mobile/                                           # Aplicación Móvil (React Native + Expo + TypeScript)
```

## Funcionalidades Principales

- **Inicio**: Encabezado con logo configurable, slider automático de versículos bíblicos, bienvenida, próxima actividad destacada, próximas 3 actividades, acceso a **911 – Estamos Contigo** y **Actualización de datos**.
- **Calendario e Integraciones**: Vistas **Mensual**, **Semanal** y **Lista**, búsqueda, filtros por categoría y detalle de evento.
- **Módulo 911 – Estamos Contigo**:
  - **Elegir a quién contactar**: directorio filtrable por grupo (**Todos** / Hombres / Mujeres) y categoría con **WhatsApp** (saludo preescrito *"Dios te bendiga, me gustaría hablar con usted"*), **Llamar** y **SMS** preconfigurado.
  - **Quiero que SIBA elija por mí**: asignación aleatoria desde Supabase (`assign_random_911_contact`) respetando preferencia voluntaria sin guardarla y permitiendo **Buscar otra persona**.
- **Base de Datos Juvenil (`/actualizar-datos`)**:
  - Campos: nombre completo, fecha de nacimiento (calcula edad automáticamente), teléfono, teléfono alternativo, correo de contacto para noticias de próximos eventos, dirección, barrio, bautizado (Sí/No), promesado (Sí/No) y autorización de protección de datos personales.
  - Detecta automáticamente si los datos ya existían en la base de datos (*“¡Tus datos ya estaban en la base de datos!”*) y actualiza sin duplicar.
- **Panel Administrativo (`/admin`)**:
  - Resumen, Calendario, Actividades (con envío de **Notificaciones por correo**), Integraciones, Contactos 911, Versículos bíblicos, **Base de Datos Juvenil (Por Barrios, Direcciones Coincidentes, Listado CRUD y Exportar CSV)**, Usuarios y roles, y Configuración.

## Despliegue Web (Vercel / Netlify)

Configura estas variables de entorno en tu proveedor de hosting:

```env
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=TU_CLAVE_PUBLICA_PUBLISHABLE
```
