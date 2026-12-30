# Plan de estructura de Stelaris

## Decisiones

| Tema | Decisión |
|---|---|
| Arquitectura | Una sola app Next.js en la raíz del repo. Empezamos simple y escalamos. |
| Organización del código | Por funcionalidad, en `src/features/`, como en AddInvoice. |
| Marca | Stelaris, la única. El logo actual es provisional. |
| Base de datos, login y archivos | Supabase. |
| Pagos e IA | Pendiente. |

**Cuándo pasar a Turborepo:** cuando exista una segunda pieza que se despliegue por separado y
comparta código con esta, por ejemplo una API propia, workers o un portal con despliegue propio.
Ese día la app se mueve a `apps/web` y `features/` queda igual.

El portal interno del equipo, por sí solo, no lo exige: puede vivir en esta app con su propia zona
de rutas y permisos por rol.

## Cómo viajan los datos

```text
Pantalla  →  service/ de la feature
                ├─ datos propios del viajero   → Supabase, con permisos por fila (RLS)
                └─ pagos, IA, cambios de plan  → servidor de Next.js → Supabase con clave secreta
```

- `src/proxy.ts` renueva la sesión antes de cada página.
- `src/lib/supabase/client.ts` se usa en el navegador y `server.ts` en el servidor.
- Las features que aún no se conectan siguen con datos simulados, guardados en el navegador. Cada cuenta real
  tiene los suyos, aparte de los de otra cuenta y de los de la demo (`src/store/world.ts`).
- **Demo:** sin las variables de Supabase, toda la app es la demo. Con ellas, la demo se abre y se cierra
  desde el panel Demo, sin tocar la cuenta real.

| Tabla | Guarda | El viajero puede |
|---|---|---|
| `profiles` | Nombre, teléfono, aeropuertos cercanos, estilo, ritmo, intereses, onboarding terminado | Ver y editar lo suyo |
| `companions` | Acompañantes, con la edad de los menores de 18 | Ver y editar lo suyo |
| `memberships` | Plan y rol | Solo ver |
| `consents` | Términos aceptados y fecha | Ver y agregar |

## Estructura objetivo

```text
src/
├── app/            Rutas. Cada page.tsx solo muestra un componente de una feature.
├── features/       Una carpeta por funcionalidad.
├── components/
│   ├── ui/         Piezas básicas: Button, Field, Overlay…
│   ├── layout/     Navegación, encabezados, estructura de pantalla.
│   └── shared/     Piezas con significado propio que usan varias features.
├── hooks/          Hooks que usan varias features.
├── lib/            Funciones puras que usan varias features.
├── store/  mocks/  Datos simulados. Se retiran al llegar el backend.
└── styles/
```

Una feature tiene solo las carpetas que necesita:

```text
features/wallet/
├── components/
├── forms/
├── hooks/
├── service/        Única parte que lee o escribe datos.
├── schemas/
├── types/
├── lib/
├── index.ts        Lo que otras partes de la app pueden usar.
└── server.ts       Lo mismo, para código que solo corre en el servidor. Solo si hace falta.
```

## Reglas

1. **La dependencia va en un solo sentido:** `app` → `features` → `components`, `hooks`, `lib`.
   Lo compartido nunca importa de una feature.
2. **Entre features se importa solo por el `index.ts`** (o `server.ts` en el servidor). Nunca un archivo interno.
3. **Todo lo de una feature vive en su carpeta**, incluidos sus diálogos.
4. **Los datos pasan por `service/`.** Las pantallas no importan de `mocks/` ni de `store/`.
5. **Nombres:** componentes en `PascalCase.tsx`, hooks en `useAlgo.ts`, carpetas en `kebab-case`.
   Siempre `schemas/`, nunca `schema/`.

Las reglas 1 y 2 se comprobarán con ESLint al terminar la fase 5.

## A dónde va cada pantalla

| Feature | Pantallas actuales |
|---|---|
| `auth` | A1Welcome, A1SignIn, A2SignUp, A3ForgotPassword |
| `onboarding` | A4Onboarding |
| `home` | H1Home |
| `trips` | T1Trips, T2TripHub, TLTimeline |
| `trip-planner` | W1Destination, W2Dates, W3Travelers, W4Preferences, SWSwipe, G1Running, I1Itinerary |
| `bookings` | HTHotels, TRTransport, RVReview |
| `advisor` | M1Status, M2Proposal, M3Messages, M4Agent |
| `wallet` | WL1Wallet, WL2AddDocument, WL3ReviewDocument, WL4Document |
| `plans` | P1Plans, P2Checkout |
| `notifications` | N1Notifications |
| `profile` | PRProfile, PRSection |
| `legal` | LGLegal |
| `demo` | DEV y el panel Demo |

## Fases

Cada fase es un PR, salvo la 5 y la 8, que son varios.

- [x] **0. Flujo de trabajo:** controles automáticos, plantilla de PR y `CONTRIBUTING.md`.
- [x] **1. Raíz limpia:** la app en la raíz, un solo `.claude`, documentación en `docs/`.
- [x] **2. Supabase en local:** tablas, permisos, pruebas y conexión con Next.js.
- [x] **3. Login:** `features/auth`. Correo con confirmación y recuperar contraseña. Google está listo, pero
      apagado hasta tener credenciales.
- [x] **4. Onboarding:** `features/onboarding`. Los tres pasos guardados en la base; quien lo deja a medias lo
      retoma al volver. También se guarda lo que se edita en Personal information, Travel companions y
      Preferences (ritmo e intereses).
- [ ] **5. Resto del código por features:** un PR por feature. Mover sin cambiar comportamiento. El
      último PR agrega las reglas de ESLint.
- [x] **6. Marca Stelaris:** sin selector de marca, con Stelaris como única en la app, los textos y
      `docs/brand/BRAND.md`. Falta cambiar el logo provisional por el definitivo.
- [ ] **7. Pantallas internas:** decidir si `/dev/*` y el panel Demo siguen visibles en producción.
- [ ] **8. Datos reales:** conectar viajes, wallet y mensajes, uno por uno.

## Onboarding: qué hay que saber

- **Ritmo:** el paso 1 pregunta las horas de actividades al día: Relaxed, menos de 4; Balanced, 5 a 7; Packed,
  8 o más. Es el valor inicial de cada viaje. Los rangos están en `src/lib/pace.ts`.
- **Menores de edad:** todo acompañante menor de 18 lleva su edad, sea hijo, familiar o amigo. La base guarda
  la edad y el día en que se indicó, y con eso la app calcula la actual. Sin edad, es adulto. Son datos de
  menores: los textos legales definitivos deben mencionarlos.
- **Aeropuertos:** hasta 5, en el orden en que se eligen. Los sitios de vuelos aceptan uno por búsqueda: se empieza
  por el primero y en cada viaje se puede cambiar.
- **Retomar:** mientras `onboarding_completed_at` esté vacío, la app lleva a `/onboarding/1` con lo ya
  respondido. Saltar los pasos también cuenta como terminarlo.
- **Aún en el navegador:** programas de lealtad, unidades, avisos y destinos guardados.

## Login: qué hay que saber

- **Términos:** al registrarse se guarda la versión aceptada. Quien entra con Google los acepta en
  `/accept-terms` antes de usar la app. Si cambian los textos, sube `TERMS_VERSION` en
  `features/auth/lib/terms.ts` y la app los pedirá de nuevo a todos.
- **Cambiar la contraseña** pide la actual, y la comprueba la app: Supabase no lo hace si la sesión se abrió
  desde un enlace de correo.
- **Falta:** cambiar el correo de una cuenta y borrarla.

**Al crear el proyecto de Supabase en la nube**, copia lo que en local está en `supabase/config.jsonc`:

- Las dos URL de la app: la principal y `/auth/confirm` y `/auth/callback` como redirecciones permitidas.
- Los asuntos y plantillas de `supabase/templates/`.
- Confirmación de correo **y de teléfono** activas, aunque no haya SMS. Sin las dos, el registro revela qué
  correos ya tienen cuenta.
- Contraseña de 8 caracteres o más y contraseña actual obligatoria para cambiarla.
- Un servicio de correo propio (SMTP), con el seguimiento de enlaces apagado: cada enlace sirve una sola vez.

## Pendiente de decidir

- Proyectos de Supabase para pruebas y producción, y cómo llegan las migraciones a cada uno.
- Dominio y servicio de correo, necesarios para el login en producción.
- Credenciales de Google para "Continue with Google".
- Textos legales definitivos. Los usuarios reales aceptarán la versión que esté publicada.
- Logo definitivo de Stelaris en vector.
- Si `design-taste-frontend` sigue en el repo: son 1631 archivos y 35 MB, y se puede reinstalar.
