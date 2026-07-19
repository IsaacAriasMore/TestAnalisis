# Runbooks

## Proveedor caído

1. Confirmar salud propia en `/api/health` y el error con su `X-Request-Id`.
2. Revisar tasa de 429/5xx, latencia y cuota restante sin registrar la clave.
3. Desactivar publicación para los mercados dependientes; conservar el último snapshot solo como histórico, nunca como vigente.
4. Activar el proveedor alternativo únicamente si sus entidades y reglas están mapeadas.
5. Registrar inicio, impacto, decisiones y recuperación en `data_quality_incidents`.

## Cuota desactualizada

1. Marcar el snapshot como no activo cuando exceda el TTL del mercado.
2. Retirar la oportunidad y recalcular combinadas afectadas.
3. No sustituir la hora original ni mezclar reglas de liquidación.
4. Verificar recuperación con dos lecturas consecutivas antes de reactivar.

## Datos contradictorios o corruptos

1. Enviar el payload a cuarentena/DLQ y detener la entidad afectada.
2. Comparar procedencia, identificadores y timestamps; no editar el payload crudo.
3. Corregir el mapeo mediante una nueva versión de transformación.
4. Reprocesar idempotentemente y enlazar la corrección al incidente.

## Rollback de modelo

1. Pausar nuevas publicaciones de la versión candidata.
2. Mantener intactas las predicciones ya publicadas.
3. Reasignar la versión aprobada anterior y recalcular solo eventos futuros.
4. Documentar causa, métricas, liga/mercado afectados y aprobación administrativa.

## Restauración de base de datos

1. Restaurar el último backup en un entorno aislado.
2. Aplicar WAL hasta el punto objetivo y ejecutar verificaciones de conteo e integridad temporal.
3. Comparar predicciones y odds snapshots con el registro de auditoría.
4. Promover solo tras una aprobación de dos personas y registrar RPO/RTO reales.

La restauración aún no puede probarse porque PostgreSQL no está conectado en esta fase.
