# Plan de estructura de Stelaris

## Decisiones

| Tema | Decisión |
|---|---|
| Arquitectura | Una sola app Next.js en la raíz del repo. Empezamos simple y escalamos. |
| Organización del código | Por funcionalidad, en `src/features/`, como en AddInvoice. |
| Marca | Stelaris. Rovai queda descartada. |
| Backend, base de datos, login y pagos | Pendiente. Hoy todo es simulado en el navegador. |

**Cuándo pasar a Turborepo:** cuando exista una segunda pieza que se despliegue por separado y
comparta código con esta, por ejemplo una API propia, workers o un portal con despliegue propio.
Ese día la app se mueve a `apps/web` y `features/` queda igual.

El portal interno del equipo, por sí solo, no lo exige: puede vivir en esta app con su propia zona
de rutas y permisos por rol.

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
└── index.ts        Lo que otras partes de la app pueden usar.
```

## Reglas

1. **La dependencia va en un solo sentido:** `app` → `features` → `components`, `hooks`, `lib`.
   Lo compartido nunca importa de una feature.
2. **Entre features se importa solo por el `index.ts`.** Nunca un archivo interno.
3. **Todo lo de una feature vive en su carpeta**, incluidos sus diálogos.
4. **Los datos pasan por `service/`.** Las pantallas no importan de `mocks/` ni de `store/`.
5. **Nombres:** componentes en `PascalCase.tsx`, hooks en `useAlgo.ts`, carpetas en `kebab-case`.
   Siempre `schemas/`, nunca `schema/`.

Las reglas 1 y 2 se comprobarán con ESLint al terminar la fase 2.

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

Cada fase es un PR, salvo la 2, que son varios.

- [x] **0. Flujo de trabajo:** controles automáticos, plantilla de PR y `CONTRIBUTING.md`.
- [x] **1. Raíz limpia:** la app en la raíz, un solo `.claude`, documentación en `docs/`.
- [ ] **2. Código por features:** un PR por feature, empezando por `wallet`. Mover sin cambiar
      comportamiento. El último PR agrega las reglas de ESLint.
- [ ] **3. Marca Stelaris:** quitar el selector de marca, dejar Stelaris como única y actualizar
      textos y `docs/brand/BRAND.md`. Necesita el logo definitivo.
- [ ] **4. Pantallas internas:** decidir si `/dev/*` y el panel Demo siguen visibles en producción.
- [ ] **5. Backend:** elegir base de datos y login, y conectar la primera feature real.

## Pendiente de decidir

- Base de datos y login. Opciones y requisitos en `docs/specs/NOTAS_API_BACKEND.txt`.
- Logo definitivo de Stelaris en vector.
- Si `design-taste-frontend` sigue en el repo: son 1631 archivos y 35 MB, y se puede reinstalar.
