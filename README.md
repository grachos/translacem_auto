# TransLC_port_auto

Automatización de la **legalización de operaciones portuarias** para **Translacem** (desarrolla TechCol Services).

Cruza el Excel del cliente (fuente de verdad), los manifiestos en **Silogtran** y los anticipos, calcula el **viaje de ajuste** y lo despacha automáticamente. Proceso que hoy toma 1.5–2 días → ~15 minutos, auditable.

## Arquitectura — núcleo compartido, dos entregables
Un solo código sirve para **web (VPS)** y **escritorio (Electron)**:

```
packages/core   → lógica pura TS (excel · mapeo · silogtran · motor · pdf · db)
packages/ui     → React + Vite (interfaz compartida)
apps/web        → Fastify (VPS)              ← Propuesta 1: hosting
apps/desktop    → Electron (instalable)      ← Propuesta 2: escritorio (sin hosting)
```

## Stack
TypeScript · npm workspaces · exceljs · Playwright · SQLite (better-sqlite3) · zod · React + Vite · Fastify · Electron + electron-builder.

## Documentación (Etapa 1)
- [`docs/etapa1-mapeo-fuentes.md`](docs/etapa1-mapeo-fuentes.md) — mapeo de las 3 fuentes de datos y modelo canónico.
- [`docs/etapa1-arquitectura-despliegue.md`](docs/etapa1-arquitectura-despliegue.md) — arquitectura, stack, costos y comparativo web vs escritorio.

## Desarrollo
```bash
npm install        # instala todos los workspaces
npm run typecheck  # verifica tipos
npm run test       # corre pruebas
npm run build      # compila
```

> Estado: **Etapa 1 (definición) — scaffolding inicial.** El núcleo (`packages/core`) contiene el modelo de dominio; los módulos de ingesta, Silogtran, PDF y persistencia se implementan en etapas siguientes.
