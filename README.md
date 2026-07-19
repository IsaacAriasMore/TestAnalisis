# NexoBet Intelligence

Plataforma web demostrativa para interpretar mercados de fútbol mediante probabilidades, cuota justa, valor esperado, calidad de datos e incertidumbre. Incluye análisis de los cinco partidos anteriores, jugadores, auditoría y un constructor de combinadas con simulación Monte Carlo correlacionada.

> Estado: base funcional de demostración. Todos los partidos, probabilidades, cuotas y métricas visibles son sintéticos y están etiquetados. No representan recomendaciones reales ni garantizan resultados o beneficios.

## Qué funciona

- Panel responsive con mercados de resultado, goles, córners, tarjetas y remates.
- Cuota justa, probabilidad implícita bruta y EV teórico.
- Forma reciente ponderada por recencia, xG y fuerza del rival.
- Titularidad probabilística, minutos esperados y métricas por 90 de jugadores.
- Monte Carlo con semilla reproducible, factores compartidos y comparación contra independencia.
- Bloqueo de selecciones incompatibles y límite de cinco patas.
- Conversión de cuotas y retirada proporcional de margen cuando existe el libro completo.
- Guardrails conservadores por incertidumbre, frescura, actividad de cuota y calidad de datos.
- API privada con CORS allowlist, rate limit, timeouts, backoff y errores saneados.
- Panel de partidos reales que se activa automáticamente con API-Football.
- Comparación 1X2 y totales con mejor cuota, casa, hora y consenso proporcional sin margen.
- Detalle real bajo demanda: últimos cinco partidos, alineaciones, lesiones y lectura etiquetada del proveedor.
- Persistencia opcional PostgreSQL de payloads crudos y snapshots append-only.
- Adaptadores opcionales para football-data.org, API-Football y The Odds API.
- Esquema PostgreSQL objetivo, contenedor, CI y documentación operativa.

## Inicio local

Requiere Node.js 24.

```bash
npm ci
npm run dev
```

Aplicación: `http://127.0.0.1:5173`

API: `http://127.0.0.1:8787`

Validación completa:

```bash
npm run check
```

## Variables

Copia `.env.example` a `.env`. El proyecto funciona sin claves y permanece en modo demo.

```text
FOOTBALL_DATA_API_KEY=
API_FOOTBALL_KEY=
API_FOOTBALL_LEAGUE_IDS=1,71,72,73,128,129,130,13,11,140,141,143,39,40,41,42,45,48,61,62,66,2,3,848
API_FOOTBALL_ALLOWED_STATUSES=NS,TBD,1H,HT,2H,ET,BT,P,LIVE
ODDS_API_KEY=
```

Las claves solo se leen en el servidor. Nunca uses el prefijo `VITE_` para secretos.

Configurar proveedores habilita endpoints de consulta, pero no convierte automáticamente las respuestas en recomendaciones: faltan normalización, persistencia, calibración por liga y validación legal/licenciada.

La guía completa para activar el modo real está en [Activación de datos reales](docs/REAL_TIME_SETUP.md).

## Producción local en contenedor

```bash
docker compose up --build
```

La aplicación compilada y la API quedan en `http://127.0.0.1:8787`. El contenedor usa usuario sin privilegios, filesystem de solo lectura y healthcheck. Esto prepara un despliegue reproducible; no sustituye staging, secretos gestionados, base de datos ni observabilidad.

## Estructura

```text
src/                         producto React y motor probabilístico
server/                      API privada y utilidades de proveedor
infra/postgres/migrations/   esquema temporal objetivo
docs/                        arquitectura, amenazas, cobertura y runbooks
.github/workflows/ci.yml     pruebas, build, auditoría y contenedor
```

Documentación principal:

- [Arquitectura](docs/ARCHITECTURE.md)
- [Cobertura de proveedores](docs/COVERAGE.md)
- [Diccionario de datos](docs/DATA_DICTIONARY.md)
- [Threat model](docs/THREAT_MODEL.md)
- [Runbooks](docs/RUNBOOKS.md)
- [Informe de calidad](docs/QUALITY_REPORT.md)
- [Bloqueos de producción](docs/BLOCKERS.md)
- [Activación de datos reales](docs/REAL_TIME_SETUP.md)

## Límites explícitos

- No hay autenticación, pagos, afiliación ni ejecución de apuestas.
- PostgreSQL puede conectarse para snapshots crudos; Redis, S3, colas y modelado Python siguen pendientes.
- No existe backtest real sin un dataset histórico point-in-time con licencia.
- La UI no inventa una cifra sin margen cuando el dataset demo no incluye el libro completo.
- La revisión legal, privacidad y juego responsable depende de los países de lanzamiento.

El sistema debe poder concluir “no publicar” cuando la ventaja no supera la incertidumbre o los datos no son suficientemente actuales y completos.
