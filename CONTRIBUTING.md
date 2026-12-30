# Cómo trabajamos en este repo

`main` es lo que se publica. Todo cambio llega a `main` por un pull request (PR) con los
controles en verde y la aprobación de otra persona del equipo. Nadie sube cambios directo a `main`.

## Preparar el proyecto

Requiere Node 22 o superior y [Docker Desktop](https://www.docker.com/products/docker-desktop/), para la base de datos local.

```bash
git clone git@github.com:stelaristravel/stelaris-app.git
cd stelaris-app
npm ci
npm run db:start   # la primera vez descarga varias imágenes
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

En `.env.local` pega la clave **Publishable** que muestra `npm run db:start`. Sin esas variables la app
funciona igual, solo con datos de demostración.

Usa `npm ci` para instalar lo que ya está definido. Usa `npm install <paquete>` solo para agregar
una dependencia, y sube `package.json` y `package-lock.json` juntos.

Dónde va cada cosa y qué sigue: [`docs/PLAN.md`](docs/PLAN.md).

## Base de datos

Supabase corre en tu equipo con Docker. Cada persona tiene su propia base y nadie toca la de otro.

| Comando | Qué hace |
|---|---|
| `npm run db:start` | Enciende la base, el login y el correo de prueba |
| `npm run db:stop` | Los apaga y conserva los datos |
| `npm run db:reset` | Borra tus datos locales y aplica todas las migraciones |
| `npm run db:test` | Prueba los permisos |
| `npm run db:types` | Actualiza los tipos de TypeScript |

Las tablas se ven en http://localhost:54323. Los correos de prueba no se envían: se leen en
http://localhost:54324.

**Para cambiar la base:**

1. Crea una migración: `npx supabase migration new nombre_del_cambio`.
2. Escribe el SQL en el archivo nuevo de `supabase/migrations/`.
3. Corre `npm run db:reset`, `npm run db:test` y `npm run db:types`.
4. Sube la migración, las pruebas y los tipos en el mismo PR.

**Reglas:**

- Nunca edites una migración que ya está en `main`. Crea otra.
- Nunca cambies tablas desde el panel de Supabase.
- Toda tabla nueva activa RLS y da permisos de forma explícita. Si no, la app no podrá leerla.

## Login

Con las variables de Supabase, las cuentas son reales, pero viven en tu equipo.

1. Crea una cuenta en `/sign-up` con un correo inventado, por ejemplo `ana@example.test`.
2. Abre el correo en http://localhost:54324 y pulsa el enlace.

Para ver los datos de ejemplo, abre el panel **Demo** y elige un escenario. **Leave the demo** te devuelve a tu cuenta.

Si cambias `supabase/config.jsonc` o una plantilla de `supabase/templates/`, corre `npm run db:stop` y
`npm run db:start` para que se aplique.

**Para activar Google:**

1. En Google Cloud crea un cliente OAuth web con la URI `http://127.0.0.1:54321/auth/v1/callback`.
2. Define `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` y `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` en tu terminal.
3. En `supabase/config.jsonc` pon `enabled: true` en `google` y reinicia Supabase.
4. En `.env.local` pon `NEXT_PUBLIC_GOOGLE_SIGN_IN=true` y reinicia la app.

## Hacer un cambio

**1. Crea una rama desde `main` actualizada.**

```bash
git switch main
git pull
git switch -c feat/filtro-hoteles
```

| Prefijo | Para |
|---|---|
| `feat/` | Algo nuevo para el usuario |
| `fix/` | Corregir un error |
| `chore/` | Mantenimiento, configuración, dependencias |
| `docs/` | Solo documentación |

Una rama trata un solo tema y dura de 1 a 3 días. Si va a durar más, divídela.

**2. Haz commits pequeños**, con el mismo prefijo que la rama:

```text
feat: add country filter to hotels
fix: keep selected dates when going back
```

**3. Comprueba antes de subir:**

```bash
npm run lint
npm test
npm run build
```

**4. Sube la rama y abre el PR.**

```bash
git push -u origin feat/filtro-hoteles
```

Si aún no está listo, ábrelo como **Draft**. El título del PR usa el mismo formato que los commits,
porque será el mensaje que quede en `main`.

**5. Pide revisión.** Quien revisa prueba el cambio, no solo lee el código. Procuramos responder
el mismo día hábil.

**6. Fusiona con "Squash and merge"** y borra la rama. Fusiona quien abrió el PR.

## Si tu rama quedó atrás o tiene conflictos

```bash
git fetch origin
git merge origin/main
```

Resuelve los conflictos, vuelve a correr los controles y sube la rama. Si el conflicto está en código
de otra persona, resuélvanlo juntos.

## Versiones

Cada entrega a la agencia lleva una etiqueta sobre `main`:

```bash
git switch main
git pull
git tag -a v0.2.0 -m "v0.2.0: resumen de la entrega"
git push origin v0.2.0
```

- `v0.2.0` → `v0.3.0`: entrega con funciones nuevas.
- `v0.2.0` → `v0.2.1`: solo correcciones.
- `v1.0.0`: primera versión con usuarios reales.

`v0.1.0` es el prototipo que se presentó a la agencia.

## Si algo se rompe en producción

1. **Recupera el servicio:** en Vercel, vuelve al despliegue anterior con **Instant Rollback**.
2. **Avisa al equipo** y no fusiones nada más hasta resolverlo.
3. **Revierte el cambio:** en el PR que lo causó, pulsa **Revert** y fusiona el PR que se crea.
4. **Corrige con calma** en una rama `fix/` nueva.

Tras un rollback, confirma en Vercel que los despliegues nuevos vuelven a publicarse en producción.

Para volver a desplegar sin cambios, usa **Redeploy** en Vercel. No hagas un commit vacío.

## Datos y claves

- Las claves van en las variables de entorno de Vercel y en tu `.env.local`. Nunca en el repo.
- La clave **Secret** de Supabase se salta todos los permisos. Solo se usa en el servidor y nunca lleva el
  prefijo `NEXT_PUBLIC_`.
- Si una clave llega a subirse, cámbiala de inmediato. Borrar el commit no basta.
- No uses documentos ni datos de personas reales en el prototipo.
