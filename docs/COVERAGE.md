# Cobertura de datos y proveedores

Matriz preliminar. La cobertura, precio y derechos cambian por contrato y deben verificarse antes de activar una liga.

| Proveedor | Uso previsto | Equipo | Jugador | Alineaciones | xG | Cuotas | Estado en esta entrega |
|---|---|---:|---:|---:|---:|---:|---|
| football-data.org | Calendario y resultados | Básico | Limitado | No | No | No | Adaptador opcional |
| API-Football | Partidos, estadísticas y alineaciones | Sí, según plan | Sí, según plan | Sí | Verificar | Parcial | Integrado; requiere llave |
| The Odds API | Cuotas por región y mercado | N/A | Según mercado | N/A | N/A | Sí | Integrado; requiere llave y ligas |
| StatsBomb Open Data | Investigación histórica | Sí | Sí | Sí | Sí | No | No integrado |
| Open-Meteo | Clima | N/A | N/A | N/A | N/A | N/A | Pendiente |

## Regla de publicación por liga y mercado

Un mercado no debe activarse hasta confirmar como mínimo:

1. Derecho de almacenamiento, transformación y publicación.
2. Histórico suficiente para validación walk-forward y calibración separada.
3. Cobertura de las variables obligatorias y medición de datos faltantes.
4. Latencia compatible con el tiempo de publicación.
5. Reglas de liquidación comparables entre casas.
6. Cuotas vigentes con libro completo para retirar margen.

La UI actual usa exclusivamente datos sintéticos etiquetados. Configurar una clave habilita consultas de soporte, pero no convierte automáticamente esas respuestas en recomendaciones publicables.
