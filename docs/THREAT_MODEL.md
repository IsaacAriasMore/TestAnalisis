# Threat model

## Activos

- Claves de proveedores, futuros tokens de sesión y datos personales.
- Predicciones publicadas, snapshots de cuotas y trazabilidad de modelos.
- Payloads licenciados y límites de consumo de APIs.
- Acciones administrativas y registro de correcciones.

## Fronteras de confianza

Navegador → API propia → proveedores externos → almacenamiento. Ninguna respuesta externa se considera confiable antes de validación y normalización.

| Riesgo | Impacto | Controles actuales | Pendiente antes de producción |
|---|---|---|---|
| Exposición de claves | Crítico | Solo variables de servidor; mensajes saneados; sin prefijo `VITE_` | Gestor de secretos, rotación y escaneo continuo |
| Consumo abusivo / agotamiento de cuota | Alto | Rate limit, timeouts, reintentos acotados, allowlist CORS | Redis distribuido, presupuesto por proveedor y alertas |
| Cuota vieja presentada como vigente | Alto | Guardrail matemático disponible; caché corta | Persistencia temporal, TTL por mercado y bloqueo end-to-end |
| Predicción alterada después del partido | Crítico | Diseño de migración con trigger de inmutabilidad | Conectar DB, firmas/registro WORM y auditoría externa |
| Fuga temporal en entrenamiento | Crítico | Requisito documentado | Pipeline point-in-time, tests de corte temporal y revisión independiente |
| Payload malicioso o enorme | Medio | Límite JSON, parámetros allowlist, respuestas acotadas | Esquemas por proveedor y cuarentena/DLQ |
| XSS / clickjacking | Alto | React escapa texto; headers `nosniff`, `DENY` y CSP limitada por API | CSP completa en CDN, pruebas DAST y política de dependencias |
| Acceso indebido a recursos | Crítico | No hay cuentas ni recursos multiusuario todavía | OIDC, RBAC, autorización por recurso, CSRF según arquitectura |
| Inferencia engañosa | Alto | Banner demo, incertidumbre, no se inventa no-vig | Revisión de contenido, calibración real y aprobación por mercado |

## Criterio de salida

No se autoriza producción hasta resolver los riesgos críticos: autenticación/autorización, secretos gestionados, persistencia inmutable conectada, prevención demostrable de fuga temporal, licencias y revisión legal por jurisdicción.
