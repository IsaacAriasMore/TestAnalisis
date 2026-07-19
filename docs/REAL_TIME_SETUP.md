# Activación de datos reales

La aplicación cambia automáticamente a **Datos reales** cuando detecta `API_FOOTBALL_KEY`. Nunca pegues una llave en el navegador, un commit o una conversación: guárdala únicamente en `E:\TestAnalisis\.env`.

## 1. API-Football — obligatoria

1. Abre [API-Football](https://dashboard.api-football.com/register) y crea una cuenta.
2. Empieza con el plan gratuito para comprobar la integración.
3. En el panel, crea o copia una API key para este proyecto.
4. Copia `.env.example` como `.env` y completa:

```text
API_FOOTBALL_KEY=tu_llave_local
API_FOOTBALL_LEAGUE_IDS=1,71,72,73,128,129,130,13,11,140,141,143,39,40,41,42,45,48,61,62,66,2,3,848
API_FOOTBALL_ALLOWED_STATUSES=NS,TBD,1H,HT,2H,ET,BT,P,LIVE
```

Las dos allowlists son obligatorias. Si faltan o contienen valores inválidos, el servidor conserva el modo demo y `/api/live/dashboard` devuelve un error de configuración; nunca consulta todas las ligas como fallback.

Para cada `league_id`, el backend consulta `/leagues`, selecciona la temporada marcada como actual para esa competición y después solicita `/fixtures` con `league`, `season`, fecha y estados. No existe una temporada global. Los metadatos, calendarios y partidos en vivo tienen cachés separadas:

```text
API_FOOTBALL_METADATA_CACHE_MS=86400000
API_FOOTBALL_FIXTURE_CACHE_MS=21600000
API_FOOTBALL_LIVE_CACHE_MS=60000
```

El calendario por liga se conserva seis horas y los metadatos un día. La actualización continua por minuto no es compatible con una cuota gratuita de 100 solicitudes diarias; para pruebas gratuitas deja `ENABLE_LIVE_SCHEDULER=false` y abre el panel solo durante la validación.

Estados visibles: `NS,TBD,1H,HT,2H,ET,BT,P,LIVE`. Se excluyen `FT,AET,PEN,PST,CANC,ABD,AWD,WO` tanto al ingerir como al leer PostgreSQL para construir el dashboard.

Esta fuente alimenta calendario, livescore, últimos partidos, alineaciones, lesiones y la lectura del proveedor.

## 2. The Odds API — recomendada

1. Abre [The Odds API](https://the-odds-api.com/) y solicita una llave.
2. Usa inicialmente el plan gratuito para validar casas y mercados.
3. Completa en `.env`:

```text
ODDS_API_KEY=tu_llave_local
ODDS_REGIONS=eu
ODDS_MARKETS=h2h,totals
ODDS_SPORT_KEYS=soccer_brazil_campeonato,soccer_usa_mls,soccer_mexico_ligamx
```

Cada región y mercado consume créditos. Mantén solo las ligas que realmente quieras seguir. El histórico de cuotas requiere un plan pagado.

## 3. Supabase PostgreSQL — obligatoria para historial

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard).
2. Pulsa **Connect** y selecciona **Session pooler**; es apropiado para un backend persistente en una red IPv4.
3. Copia la URI de conexión y reemplaza la contraseña localmente.
4. Completa:

```text
DATABASE_URL=postgresql://...
DATABASE_SSL=require
DATABASE_SSL_REJECT_UNAUTHORIZED=true
```

5. Ejecuta una vez:

```bash
npm run db:migrate
```

Las migraciones guardan payloads crudos, dashboards, cuotas, features, modelos, predicciones y auditoría con reglas append-only.

La migración `003_live_fixture_snapshots.sql` agrega una vista relacional append-only de cada ingesta. Los payloads crudos antiguos permanecen intactos, pero la consulta del dashboard vuelve a aplicar `league_id` y `status_short` antes de devolver un partido.

## 4. Comprobación

```bash
npm run dev
```

Verifica:

- `http://127.0.0.1:8787/api/providers` debe indicar `liveReady: true`.
- `http://127.0.0.1:8787/api/live/status` debe mostrar las capacidades activas.
- `configuration.valid` debe ser `true` y debe enumerar las ligas y estados permitidos.
- La pantalla debe indicar **Datos reales** y mostrar la hora de actualización.
- Cada fixture del dashboard incluye `league_id`, `league_name`, `season` y `status_short` para auditoría.
- Un partido sin cuotas debe decirlo claramente; nunca debe reutilizar cuotas demo.

## 5. Datos que debe decidir el propietario

- Ligas prioritarias.
- Casas de apuestas que realmente puede utilizar desde su país.
- Región de cuotas (`eu`, `uk`, `us`, `au`) o bookmakers concretos.
- Frecuencia de actualización y presupuesto mensual.
- País de lanzamiento y revisión legal.

La plataforma informa y compara probabilidades. No ejecuta apuestas ni promete beneficios.
