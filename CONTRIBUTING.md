# Cómo trabajamos en este repo

`main` es lo que se publica. Todo cambio llega a `main` por un pull request (PR) con los
controles en verde y la aprobación de otra persona del equipo. Nadie sube cambios directo a `main`.

## Preparar el proyecto

Requiere Node 22 o superior. La app está en `stelaris/prototype`.

```bash
git clone git@github.com:stelaristravel/stelaris-app.git
cd stelaris-app/stelaris/prototype
npm ci
npm run dev        # http://localhost:3000
```

Usa `npm ci` para instalar lo que ya está definido. Usa `npm install <paquete>` solo para agregar
una dependencia, y sube `package.json` y `package-lock.json` juntos.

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

**3. Comprueba antes de subir**, desde `stelaris/prototype`:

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
- Si una clave llega a subirse, cámbiala de inmediato. Borrar el commit no basta.
- No uses documentos ni datos de personas reales en el prototipo.
