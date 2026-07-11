# Etapa 1 — Arquitectura y estrategia de despliegue

## Objetivo comercial
El cliente (Translacem) recibirá **dos propuestas**:
1. **Web (VPS)** — app hospedada, acceso desde cualquier lado, costo mensual de hosting.
2. **Escritorio (Electron)** — app instalable en el PC, **sin costo de hosting** (menor costo).

Para poder ofrecer ambas **sin duplicar desarrollo**, se decide un **núcleo compartido**.

## Estrategia: núcleo compartido + dos envolturas
Todo el trabajo pesado es TypeScript puro, independiente de web vs escritorio:
ingesta Excel, wizard de mapeo, motor de conciliación, scraper Silogtran, PDF, catálogo clientes/plantillas.

```
        ┌──────────── NÚCLEO COMPARTIDO (packages/core, TS) ────────────┐
        │  ingesta Excel · mapeo · motor · scraper Silogtran · PDF · db │
        └───────────────────────────────────────────────────────────────┘
                    │                                    │
        ┌───────────▼───────────┐            ┌───────────▼────────────┐
        │  apps/web (VPS)       │            │ apps/desktop (Electron)│
        │  Fastify + UI         │            │ instalable Windows     │
        │  costo hosting mensual│            │ sin hosting; usa la IP │
        │                       │            │ del PC (menos bot-flag)│
        └───────────────────────┘            └────────────────────────┘
                    │                                    │
        └────────────── UI compartida (packages/ui, React+Vite) ─────────┘
```

**Beneficio:** ~90% del código compartido. Se elige una opción y la otra queda casi lista.

## Ventaja del escritorio (no solo costo)
El scraping de Silogtran corre en el **PC del cliente**, con **su IP habitual** (la misma con la que ya entran manual) → **menos detectable como bot** que desde una IP de datacenter (VPS). Además, Playwright puede correr **visible** para que el usuario resuelva captcha/2FA si aparece.

## Stack técnico definido
| Capa | Herramienta | Notas |
|------|-------------|-------|
| Lenguaje | **TypeScript** | todo el proyecto |
| Monorepo | **npm workspaces** | ya incluido (Node 24 / npm 11). Mejor compat. con Electron que pnpm (módulos nativos). |
| Core | TS + **zod** (validación) | lógica pura, sin deps de UI/servidor |
| Excel | **exceljs** (o `xlsx`) | lectura de hojas/celdas, detección de formato |
| Scraping | **Playwright** | Chromium; headless en web, headed opcional en escritorio |
| PDF | **Playwright (HTML→PDF)** | reutiliza Chromium; reportes con estilo consistente |
| Datos locales | **better-sqlite3** | clientes, plantillas de mapeo, histórico. Igual en Electron y en VPS. |
| UI | **React + Vite** | wizard de mapeo, tablas, revisión; misma UI en web y Electron |
| Web shell | **Fastify** | API + sirve la UI (VPS) |
| Desktop shell | **Electron + electron-builder** | instalador `.exe` + auto-update |
| Entorno | Node **v24.15**, npm **11.12**, git **2.37** (Windows) | verificado 2026-07-11 |

## Estructura de carpetas propuesta (monorepo)
```
TransLC_port_auto/
├─ package.json            # raíz, workspaces
├─ tsconfig.base.json
├─ packages/
│  ├─ core/                # lógica pura TS
│  │  ├─ excel/            # lectura + detección
│  │  ├─ mapping/          # campos canónicos + plantillas
│  │  ├─ silogtran/        # scraper Playwright
│  │  ├─ motor/            # motor de conciliación (viaje de ajuste)
│  │  ├─ pdf/              # reporte de legalización
│  │  └─ db/               # esquema/acceso SQLite (abstracción)
│  └─ ui/                  # React + Vite (componentes + wizard)
├─ apps/
│  ├─ web/                 # Fastify (VPS): API + estáticos UI
│  └─ desktop/             # Electron: main + preload, embebe core + UI
└─ docs/                   # especificación (este directorio)
```

## Comparativo para la propuesta al cliente (borrador)
| Criterio | Web (VPS) | Escritorio (Electron) |
|----------|-----------|-----------------------|
| Costo inicial | desarrollo | desarrollo (similar) |
| Costo recurrente | **hosting mensual** (VPS Hostinger) | **$0** (corre en el PC) |
| Acceso | desde cualquier lugar / multiusuario | el/los PC donde se instale |
| Datos | centralizados en servidor | locales (posible sync futura) |
| Actualizaciones | deploy 1 vez (central) | auto-update por instalador |
| Scraping Silogtran | IP datacenter (más riesgo bot-flag) | **IP del cliente (más natural)** |
| Captcha/2FA | headless (más difícil) | **puede correr visible** |
| Mantenimiento | servidor (SO, seguridad) | mínimo (equipo del cliente) |

### Costos reales (COP, Hostinger — 2026-07-11)
| Ítem | Costo | Anualizado |
|------|-------|-----------|
| VPS | $56.900 / mes | **$682.800 / año** |
| Hosting compartido | $256.000 / año | $256.000 / año |
| Dominio | $45.500 / año | $45.500 / año |

**Costo recurrente por propuesta:**
- **Opción 1 — Web (VPS):** VPS + dominio = **$728.300 / año** (≈ $60.692/mes). *(El hosting compartido no es necesario si el VPS sirve todo; sería +$256.000/año solo si se usa.)*
- **Opción 2 — Escritorio (Electron):** **$0 recurrente** (corre en el PC del cliente). Dominio opcional solo si se quiere una landing (+$45.500/año), no requerido para operar.

> Diferencia clave para el cliente: la opción escritorio ahorra **~$728.300/año** de infraestructura. La opción web se justifica si necesitan acceso multiusuario / remoto / datos centralizados.

## Decisiones (2026-07-11)
- Núcleo compartido + 2 envolturas (web y escritorio). ✔
- UI: React + Vite. ✔
- Escritorio: Electron + electron-builder. ✔
- Monorepo: npm workspaces. ✔
- DB local: SQLite (better-sqlite3). ✔
