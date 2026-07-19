# Diccionario de datos

La definición ejecutable está en `infra/postgres/migrations/001_initial.sql` a `003_live_fixture_snapshots.sql`. El modo real usa snapshots append-only; el modo demo permanece aislado.

## Identidad

| Entidad | Propósito temporal o de seguridad |
|---|---|
| `users`, `roles`, `user_roles` | Cuenta, preferencias y RBAC; borrado lógico de usuario |
| `subscriptions` | Estado externo idempotente; nunca almacena tarjetas |
| `audit_events` | Registro append-only de acciones sensibles |

## Fútbol

| Entidad | Propósito |
|---|---|
| `competitions`, `seasons` | Contexto de liga, temporada y fechas válidas |
| `teams`, `players` | Identidades canónicas internas |
| `*_provider_mappings` | Mapeos externos versionados por vigencia |
| `fixtures`, `venues`, `referees` | Contexto del encuentro |
| `lineups`, `lineup_players` | Escenarios proyectados/confirmados con hora de observación |
| `injuries`, `suspensions` | Conocimiento point-in-time; no reemplaza historial |
| `match_events`, `*_match_statistics` | Eventos y estadísticas con procedencia |
| `weather_snapshots` | Pronóstico conocido a cada hora |
| `provider_payload_snapshots` | Payload crudo inmutable; puede conservar ligas históricas fuera de la allowlist |
| `live_fixture_snapshots` | Fixture normalizado por ingesta, con `league_id`, temporada y estado para filtrar el dashboard |
| `live_dashboard_snapshots` | Respuesta auditada del dashboard después de aplicar allowlists |

## Mercado y modelado

| Entidad | Propósito |
|---|---|
| `bookmakers`, `markets`, `market_outcomes` | Catálogo y reglas versionadas de liquidación |
| `odds_snapshots` | Apertura, cambios y cierre append-only |
| `ingestion_payloads` | Referencia al payload crudo, checksum e idempotencia |
| `feature_snapshots` | Variables exactas disponibles en `as_of` |
| `model_versions` | Artefacto, corte de entrenamiento, métricas y aprobación |
| `model_predictions`, `prediction_legs` | Probabilidad, incertidumbre, explicación y patas conjuntas |
| `recommendations`, `recommendation_snapshots` | Decisión de publicación y evolución sin sobrescritura |
| `results`, `settlement_records` | Resultado y liquidación reproducible |
| `data_quality_incidents` | Incidentes de cobertura, latencia o contradicción |

## Convenciones

- Todos los tiempos operativos son `timestamptz` en UTC.
- Los UUID internos nunca reutilizan IDs del proveedor.
- JSONB conserva medidas variables, pero identificadores, tiempos y relaciones críticas son columnas.
- Probabilidades se guardan en `[0,1]`; cuotas canónicas en decimal `> 1`.
- Una corrección crea un nuevo registro y enlaza el original; no modifica una publicación cerrada.
