# Informe de calidad

Fecha de referencia: 18 de julio de 2026.

## Verificado localmente

- 23 pruebas automatizadas pasan.
- TypeScript estricto y compilación de producción pasan.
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

- Datos o claves reales de proveedores.
- Persistencia y migración sobre PostgreSQL limpio.
- Entrenamiento, calibración y backtesting walk-forward con datos licenciados.
- E2E en navegadores y auditoría WCAG 2.2 AA completa.
- Carga, DAST, restauración de backup, despliegue staging y observabilidad.
- Revisión legal o de juego responsable para una jurisdicción concreta.

Las métricas visibles en “Rendimiento” pertenecen al dataset de demostración y no representan rendimiento real.
