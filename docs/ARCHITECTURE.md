# Arquitectura

## Estado actual

Esta entrega es una base funcional demostrativa, no un sistema de predicción entrenado ni una plataforma lista para aceptar apuestas. El navegador consume un dataset sintético reproducible y una API privada opcional. Las claves permanecen en el servidor.

```mermaid
flowchart LR
  UI[React / Vite] --> API[Express API]
  UI --> DEMO[Fixtures demo etiquetados]
  API --> FD[football-data.org]
  API --> AF[API-Football]
  API --> OA[The Odds API]
  DEMO --> MODEL[Motor TypeScript]
  MODEL --> MC[Monte Carlo correlacionado]
  MODEL --> GUARDS[Guardrails de publicación]
```

El motor implementa cuota justa, probabilidad implícita, EV, conversión de cuotas, retirada proporcional de margen cuando existe el libro completo, validación de entradas, correlaciones por factores latentes, semillas deterministas y bloqueo de selecciones incompatibles.

## Arquitectura objetivo

La evolución prevista mantiene contratos independientes del proveedor:

```mermaid
flowchart TB
  P[Proveedores autorizados] --> RAW[Payload crudo inmutable / S3]
  P --> ING[Ingesta idempotente + DLQ]
  ING --> NORM[Normalización y mapeos]
  NORM --> PG[(PostgreSQL)]
  PG --> FS[Feature snapshots point-in-time]
  FS --> PY[Servicio Python de modelado]
  PY --> REG[Registro de modelos]
  PY --> PRED[Predicciones inmutables]
  PRED --> PUB[Guardrails de publicación]
  PUB --> WEB[Producto web]
  ODDS[Snapshots de cuotas] --> PUB
  OBS[OpenTelemetry] -.-> ING
  OBS -.-> PY
  OBS -.-> WEB
```

La migración inicial en `infra/postgres/migrations/001_initial.sql` define la estructura temporal prevista, pero aún no está conectada a la aplicación. No debe interpretarse como una integración operativa.

## Límites de los módulos

- `src/data`: fixtures sintéticos y análisis reproducibles.
- `src/lib/model.ts`: matemáticas puras, sin red ni reloj global.
- `src/App.tsx`: experiencia de producto y estado local del constructor.
- `server/lib.mjs`: validación, reintentos, allowlist y rate limiting.
- `server/index.mjs`: rutas HTTP y adaptadores de proveedor mínimos.
- `infra/postgres`: contrato inicial de persistencia temporal.

## Decisiones

- Se conserva React/Vite porque el ZIP ya aportaba una base compilable y responsive.
- El modo demo sigue siendo el único modo verificable sin credenciales ni licencias.
- No se calcula una probabilidad sin margen si falta el libro completo del mercado; la interfaz lo declara explícitamente.
- Los análisis guardados permanecen en el dispositivo. No se simula una cuenta ni sincronización inexistente.
- La API sirve el frontend compilado en producción para reducir piezas en esta fase. La separación en servicios puede hacerse al añadir PostgreSQL, colas y modelado Python.
