# Informe de calidad

Fecha de referencia: 18 de julio de 2026.

## Verificado localmente

- 35 pruebas automatizadas pasan.
- TypeScript estricto y compilación de producción pasan.
- El build fuerza `NODE_ENV=production` aunque el `.env` local conserve `development` para el servidor.
- La API responde con request ID, headers defensivos, no-cache en salud y rate limiting.
- El frontend carga y obtiene el estado de proveedores.
- El modo real normaliza fixtures, empareja cuotas sin ambigüedad y calcula consenso sin margen por bookmaker.
- El banner demo, la procedencia del modelo y la limitación de margen son visibles.
- Monte Carlo es reproducible con semilla y no asume independencia para factores compartidos.

## Cubierto por pruebas

- Cuota justa, EV y validación de rangos.
- Cuotas americanas, fraccionales y decimales.
- Retirada proporcional del margen para libros completos.
- Forma ponderada de cinco partidos y minutos esperados.
- Correlación, simulación determinista y bloqueo de contradicciones.
- Guardrails de publicación con incertidumbre, calidad y frescura.
- Validación de parámetros, allowlist de orígenes, reintentos y saneamiento de errores.
- Conversión de fecha local de Costa Rica a ventana UTC, nombres canónicos y persistencia desactivable.

## No verificado todavía

- API-Football respondió con la llave local, pero el plan actual bloquea las temporadas vigentes de 2026; falta validar fixtures con un plan compatible.
- PostgreSQL alcanzó el servidor configurado, pero la contraseña local fue rechazada; la migración 003 no se aplicó.
- Entrenamiento, calibración y backtesting walk-forward con datos licenciados.
- E2E en navegadores y auditoría WCAG 2.2 AA completa.
- Carga, DAST, restauración de backup, despliegue staging y observabilidad.
- Revisión legal o de juego responsable para una jurisdicción concreta.

Las métricas visibles en “Rendimiento” pertenecen al dataset de demostración y no representan rendimiento real.
