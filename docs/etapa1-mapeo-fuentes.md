# Etapa 1 — Mapeo de fuentes de datos (en construcción)

> Documento de trabajo de la **Especificación Técnica** (entregable Semana 1).
> Se va completando a medida que el cliente comparte archivos reales.

## Contexto de negocio (recordatorio)

- Cliente final: **Translacem** (transportador). Desarrolla TechCol Services.
- Objetivo: automatizar la **legalización** al cierre de cada buque/motonave.
- Motor de conciliación:
  `viaje_ajuste = valor_total_excel − (suma_manifiestos + suma_anticipos)`
- Silogtran: integración por **scraping** (Playwright). Despliegue en **VPS Ubuntu**.

---

## FUENTE 1 — Excel del cliente (fuente de verdad del valor a facturar)

Se reciben **3 Excel** (secuenciales). Estructura común observada en el archivo #1.

### Archivo #1: `Secuencila MN KAPADOKYA (1).xlsx`
- Cliente (dueño de la carga): **MONGARU S.A.S.**
- Motonave: **KAPADOKYA**
- Producto: MURIATO DE POTASIO (GRANEL) — fertilizante importado
- Transportador: TRASLACEM S.A.S.
- Tipo de movimiento: `DESCARGUE DIRECTO [IMPORTACION]` → este cliente paga **descargue**

Tiene **2 hojas**:

#### Hoja `SECUENCIAL` — detalle viaje por viaje (~176 viajes)
Encabezados (fila 1), una fila por viaje de camión:

| Col | Campo | Uso | Nota |
|-----|-------|-----|------|
| A | Cliente | dueño carga | "MONGARU S.A.S." |
| B | BL | agrupa por lote/embarque | valores 2,3,7,8,13… (≈ bloques de manifiestos) |
| C | Motonave | buque | KAPADOKYA |
| D | FechaMovimiento | fecha/hora | |
| E | Producto | | |
| F | **Cantidad** | 🔑 **peso real del viaje (kg)** | suma total = 3.662.070 ✔ |
| G | Peso | = Cantidad | redundante, mismo valor |
| H | Ubicacion | MUELLE | |
| I | **Placa** | 🔑 cruce con manifiestos Silogtran | 19 placas únicas |
| J | Documento | # tiquete de báscula | |
| K | PesoEntrada | báscula | |
| L | PesoSalida | báscula | |
| M | FechaPesoSalida | | |
| N | ~~PesoNeto~~ | ❌ **NO USAR** | datos inflados/basura; trae filas de total (fila 176=3.662.070) y valores sueltos (fila 180=2.048.910) |
| O | FechaSalidaPuerto | | |
| P | TipoMovimiento | cargue/descargue | "DESCARGUE DIRECTO [IMPORTACION]" |
| Q | Conductor | id - nombre | |
| R | Transportador | TRASLACEM S.A.S. | |

**Placas (19):** GFQ244, JPP714, JPP715, KZX769, LJV399, NYP248, PNA175, SJT404, SLE972, SNM560, SRN353, SSG542, SYL587, THU708, TPZ582, TTX485, WPX603, WPX748, XJA700

#### Hoja `FACTURACION ` (ojo: nombre con espacio al final) — resumen valor
| Motonave | Producto | Cantidad | Tarifa | Facturacion |
|----------|----------|----------|--------|-------------|
| KAPADOKYA | MURIATO DE POTASIO (GRANEL) | 3.662.070 | 23 | 84.227.610 |

**Fórmula de facturación:**
`Facturacion = Cantidad × Tarifa`
= 3.662.070 (kg) × 23  = **$84.227.610**
Equivale a: 3.662,07 ton × **$23.000/ton** = $84.227.610.

> **`valor_total_excel` de esta operación = $84.227.610** (celda `FACTURACION!E2`).
> = suma de `SECUENCIAL.Cantidad` × tarifa.

### Reglas de parsing derivadas (archivo #1)
1. Peso real por viaje: **columna `Cantidad`** (o `Peso`), NO `PesoNeto`.
2. Valor total a facturar: hoja `FACTURACION`, columna `Facturacion` (o recalcular `sum(Cantidad) × Tarifa`).
3. Cruce con Silogtran: por **`Placa`** (col I).
4. Nombre de hoja `FACTURACION ` viene con espacio final → normalizar al leer (`trim`).
5. Ignorar filas de total/sueltas en col N.
6. Cliente puede pagar cargue o descargue → ver `TipoMovimiento`.

### Archivo #2: `Excel Consolidado Traslacem Mv Tarsus Parte 2.xlsx`
**Formato TOTALMENTE distinto al #1** → confirma necesidad de mapeo configurable.
- 1 sola hoja: `Hoja1` (175 filas, 21 columnas)
- Cliente/generador: **NITROCARIBE** · Motonave: **MN TARSUS-M** · Producto: **UREA GRANULAR**
- Tipo movimiento: `COSTADO BUQUE` · Transportador: TRASLACEM
- Peso en **TONELADAS** (no kg) ⚠️ · Tarifa fija `FLETE X TON` = 21.500

Columnas (fila 1):
| Col | Header | Uso |
|-----|--------|-----|
| A | MES | JUNIO |
| B | FECHA DESCARGUE | fecha |
| C | TIPO MOVIMIENTO | COSTADO BUQUE |
| D | MOTONAVE / PROVEEDOR | MN TARSUS-M |
| E | PRODUCTO | UREA GRANULAR |
| F | PUERTO / BODEGA | SPSM |
| G | ZONA | SANTA MARTA |
| H | PUERTO / BODEGA (2) | NITROCARIBE ← cliente real |
| I | TIQUETE BASCULA | id (2426181) |
| J | TIQUETE BASCULA (2) | id secundario (46741) |
| K | PROVEEDOR DE TRANSPORTE | TRASLACEM |
| L | **PLACA** | 🔑 |
| M | PESO ORIGEN Ton | 🔑 peso viaje (ton) |
| N | PESO DESTINO Ton | peso destino (ton) |
| O | FLETE X TON | tarifa 21.500 |
| P | SOBRECOSTO | (vacío) |
| Q | TOTAL FLETE | = PesoOrigen × Flete/ton |
| R | DIFERENCIA Ton | merma |
| S | TOLERANCIA 018% | |
| T | VALOR A COBRAR P... | 2955 |
| U | TOTAL A COBRAR | sobrecosto ($ - casi siempre) |

**Verificado #2:**
- 173 viajes, 14 placas.
- `valor_total_excel = $122.807.570` → **fila de totales (fila 175)** en col Q, = Σ `TOTAL FLETE` de las filas de detalle ✔.
- TOTAL A COBRAR (sobrecostos) total = $591.000 (también en fila 175).
- ⚠️ **Hay fila de totales al final (175)** → detectar y excluir del detalle.
- ⚠️ Headers **duplicados** (2× "TIQUETE BASCULA", 2× "PUERTO / BODEGA") → no confiar solo en el nombre del header; el usuario elige por posición.

---

### Archivo #3: `GH PRIDE.xlsx`
**Mismo "estilo" que #1 (con hoja FACTURACION) pero con hojas múltiples por cliente.**
- Motonave: **GH PRIDE** · Producto: **TRIGO**
- **Cada hoja de detalle = un cliente distinto:**
  - `NOEL BL20` → cliente **COMPAÑIA DE GALLETAS NOEL S.A.S.** (BL 20, 69 viajes reales, 12 placas)
  - `MOLINO BL21` → cliente **MOLINOS SANTA MARTA S.A.S.** (BL 21, 43 viajes reales, 11 placas)
- Movimiento: `DESCARGUE DIRECTO` · Tipo `IR` · Transportador TRASLACEM

Columnas hoja detalle (fila 1) — orden distinto al #1:
`Motonave | Cliente | Producto | BL | Matrícula | Ubicación | Placa | Peso Entrada | Peso Salida | Peso Neto | Documento | Tipo | Movimiento | Fecha Movimiento | Conductor | Transportador`
> Aquí `Peso Neto` (col J) SÍ es válido (= Salida − Entrada). ⚠️ NO asumir: en el #1 la col PesoNeto era basura, aquí sirve → **el usuario decide en el mapeo**.

Hoja `FACTURACION` — **varias filas (una por cliente/BL) + fila TOTALES:**
| Motonave | Producto | Cantidad | Tarifa | Facturacion | BL | Cliente |
|----------|----------|----------|--------|-------------|----|---------|
| GH PRIDE | TRIGO | 2.312.090 | 19 | 43.929.710 | 20 | Cía Galletas Noel |
| GH PRIDE | TRIGO | 1.441.920 | 19 | 27.396.480 | 21 | Molinos Santa Marta |
| TOTALES | | 3.754.010 | | 71.326.190 | | |

**Verificado #3:**
- Tarifa TRIGO = $19/kg ($19.000/ton). `Cantidad × Tarifa = Facturacion` ✔.
- ⚠️ **Cada hoja de detalle trae su propia fila de totales interna** (NOEL fila 71, MOLINO fila 45: solo Peso Neto con el total, resto vacío). Sumar sin excluirla da el DOBLE.
- ⚠️ **FACTURACION multi-fila** → casar cada fila con su hoja por `BL` y/o `Cliente`.
- Confirma: **el usuario debe poder elegir la HOJA** (cada hoja es un cliente).

---

## 🔑 DOS FLUJOS DE DINERO (hallazgo clave, archivo #3)

Existen dos valores monetarios distintos que NO hay que confundir:

| Flujo | Concepto | Fuente | Ejemplos |
|-------|----------|--------|----------|
| 💰 Ingreso | **Tarifa del cliente** = lo que el cliente paga a Translacem | **Excel** (FACTURACION) | Trigo $19/kg · Muriato $23 · Urea $21.500/ton |
| 💸 Costo/Despacho | **Flete del transportador** = valor que va en el manifiesto, se paga al dueño del camión | **Silogtran** | depende de config camión (3S3, 3S2, 3S…) |
| 📊 Anticipo | **% de anticipo** sobre el flete | **Silogtran** | PDF prueba: 500k/2.500k = 20% |

**Implicación de diseño:**
- El Excel da la fuente de verdad del **ingreso** (`valor_total_excel`), los viajes, placas y toneladas.
- Para **crear el manifiesto/viaje de ajuste** (despacho) se necesita de **Silogtran**, por placa:
  1. **Configuración del camión** (3S3, 3S2, 3S…) — NO está en el Excel.
  2. **Flete del transportador** para esa configuración.
  3. **% de anticipo**.
- (Coincide con el manifiesto PDF de prueba: `CONFIGURACIÓN 3S - Tractocamión de 3 ejes`, `VALOR TOTAL DEL VIAJE $2.500.000`, `VALOR ANTICIPO $500.000`.)

> ⚠️ PENDIENTE DE MODELAR: cómo se combina el flete-transportador (costo) con `valor_total_excel` (ingreso) en la fórmula del viaje de ajuste. La fórmula original de la propuesta era
> `viaje_ajuste = valor_total_excel − (suma_manifiestos + suma_anticipos)`.
> Resolver al diseñar el scraping + motor (con acceso a Silogtran).

---

## DECISIÓN DE ARQUITECTURA CLAVE — Mapeo configurable de Excel

Los formatos varían radicalmente entre clientes (hojas, unidades kg/ton, nombres de columnas, ubicación del total). **No se hardcodea** ninguna columna. En su lugar:

**Wizard de ingesta:**
1. Usuario **sube** el Excel.
2. Sistema lista las **hojas** → usuario elige cuál.
3. Sistema muestra las **columnas detectadas** (con preview de datos) → usuario **mapea cada columna al campo canónico**.
4. Usuario indica **unidad de peso** (kg / ton) y **de dónde sale el valor total** (celda / fila de totales / Σ columna / peso×tarifa).
5. Sistema **guarda el mapeo como plantilla reutilizable por cliente** → próximos cierres se auto-mapean.

### ⚠️ El "cliente real" NO sale del archivo — lo elige el usuario
La columna "Cliente" del Excel trae el **dueño de la carga / generador** (Mongaru, Nitrocaribe), NO el cliente que Translacem factura (Nutresa/Operlog/Portrade…). Confiar en ella cruzaría contra el Silogtran equivocado.

**Decisiones (2026-07-11):**
- **Cliente real = catálogo configurable (lista fija).** El usuario pre-configura cada cliente una vez con: plantilla(s) de mapeo, credenciales/cuenta Silogtran, regla cargue/descargue. En cada carga lo **elige de un dropdown**.
- La columna del archivo antes llamada "cliente" pasa a `dueno_carga` / `generador` → **solo informativa** (opcional).
- **Plantillas de mapeo: 1 cliente → N plantillas** (puede haber más formatos con el tiempo). Al cargar se auto-aplica la última plantilla del cliente; si llega un formato nuevo, el usuario mapea y la guarda como plantilla adicional.

Modelo de datos:
```
Cliente (catálogo)  1 ── N  PlantillaMapeo
   ├─ credenciales/cuenta Silogtran
   ├─ regla cargue/descargue
   └─ (carga) elegir Cliente → auto-aplica última plantilla
              → si formato nuevo → mapear + guardar nueva plantilla
```

### Modelo canónico de campos (destino del mapeo)
| Campo canónico | Req | Notas |
|----------------|-----|-------|
| `customer` (cliente real) | sí | **elegido por el usuario del catálogo**, NO del archivo |
| `dueno_carga` / `generador` | opc | lo que trae la columna "Cliente" del Excel (informativo) |
| `motonave` | sí | buque |
| `placa` | sí 🔑 | cruce con manifiestos Silogtran |
| `tiquete` | sí | id del viaje (báscula/documento) |
| `peso_viaje` + `unidad_peso` | sí | normalizar a ton internamente |
| `fecha` | opc | |
| `producto` | opc | |
| `tipo_movimiento` | opc | cargue / descargue / costado buque |
| `tarifa` | opc | $/ton, si aplica |
| `valor_viaje` | opc | o se calcula peso×tarifa |
| `valor_total` | sí | por celda / fila-total / Σ columna / Σ(peso×tarifa) |

**Campos que NO vienen del Excel — se obtienen de Silogtran (por placa):**
| Campo | Fuente | Uso |
|-------|--------|-----|
| `config_camion` (3S3/3S2/3S…) | Silogtran | determina el flete del transportador |
| `flete_transportador` | Silogtran | valor del manifiesto (despacho) |
| `pct_anticipo` | Silogtran | anticipo = % × flete |
| `valor_manifiesto`, `valor_anticipo` (existentes) | Silogtran | para `suma_manifiestos` + `suma_anticipos` |

### Reglas de robustez para el parser
- Normalizar nombres de hoja/columna con `trim`.
- Detectar y excluir **filas de totales/subtotales** (heurística: fila con celdas clave vacías pero con valor en columna de total; o última fila).
- Soportar **unidades** kg↔ton en `peso_viaje`.
- No confiar en headers únicos (pueden duplicarse) → mapear por índice de columna.
- Guardar plantilla de mapeo por `cliente`/formato.

### Pendiente por confirmar (archivo #3 y Silogtran)
- [ ] ¿El archivo #3 trae un tercer formato distinto? (probable)
- [ ] Confirmar todas las variantes de "de dónde sale el valor total".
- [ ] ¿Cómo se relaciona la Placa del Excel con el # de manifiesto en Silogtran? (¿1 placa → N manifiestos por BL?)
- [ ] Flujo Silogtran: login, búsqueda por placa/cliente, y creación de viaje de ajuste.

---

## FUENTE 2 — Archivo de anticipos
_(pendiente: el cliente lo compartirá)_

## FUENTE 3 — Manifiestos Silogtran (scraping)
Estructura entendida vía PDFs de prueba. Campos clave por manifiesto:
`MANIFIESTO (interno)`, `AUTORIZACION RNDC`, `Placa`, `VALOR TOTAL DEL VIAJE`, `VALOR ANTICIPO`.
_(pendiente: flujo de login, búsqueda por placa, y creación de viaje de ajuste)_
