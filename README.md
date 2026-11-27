# Sales Frontend

SPA estática en Nuxt para el portal de clínicas.

## Setup

Instala dependencias:

```bash
npm install
```

## Desarrollo

Levanta el servidor local:

```bash
npm run dev
```

## Producción

Validación mínima:

```bash
npm run typecheck
```

Build estático de producción:

```bash
npm run build
```

El artefacto final queda en `sales/public`.

Este proyecto es una SPA:
- `ssr` está desactivado.
- El build genera `index.html`, `200.html` y `404.html`.
- El hosting debe hacer fallback de rutas profundas a `200.html` o `index.html`.

Vista previa local del build:

```bash
npm run preview
```

## Variables de entorno

Usa `.env.production` para build y `NUXT_PUBLIC_API_URL` como base de la API pública.

## PDFs

Actualmente la historia clínica se genera en frontend con `jsPDF`, mientras que los comprobantes de venta se generan en backend y se descargan desde la API. Esta separación es intencional.

Más detalle en `docs/adr-pdf-generation.md`.
