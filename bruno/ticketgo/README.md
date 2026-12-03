# Colección de Bruno — TicketGo

Colección para la sustentación. Recorre el sistema completo: usuarios, escenarios, eventos, compras, validación, reportes, cancelación, Gateway y Auditoría.

## Cómo usarla

1. En Bruno: *Open Collection* y elige esta carpeta (`bruno/ticketgo`).
2. Elige el entorno arriba a la derecha:
   - `minikube`: `baseUrl = http://127.0.0.1` (con `minikube addons enable ingress` y `minikube tunnel` corriendo).
   - `local`: `baseUrl = http://localhost:8080` (Gateway levantado a mano).
3. En el entorno pon `adminPassword` (el `ADMIN_PASSWORD` con el que arrancó Auth).
4. Ejecuta con **Run** cada carpeta **en orden**. Cada una usa las variables que guardó la anterior:

| Orden | Carpeta | Qué prueba |
| --- | --- | --- |
| 1 | `01 Preparación` | Usuarios de prueba, rol ORGANIZADOR y tokens |
| 2 | `04 Auth` | 409 duplicado, 400 al registrarse como ADMIN, 401 por credenciales, perfil, 403 por rol, desactivar y reactivar usuarios |
| 3 | `05 Escenarios y localidades` | Crear escenario y localidades, 403 por rol, 409 si se supera la capacidad |
| 4 | `06 Eventos y precios` | Borrador, 409 por fecha pasada o sin precios, definir precios, publicar |
| 5 | `07 Compras y boletas` | Compra de varias localidades, máximo 6 boletas, 403 por rol, disponibilidad, anulación |
| 6 | `08 Validación de boletas` | Validar, 409 si ya se usó o está anulada, 404 código desconocido |
| 7 | `09 Reportes` | Ventas, ocupación y asistencia con números exactos, 403 y 404 |
| 8 | `10 Cancelación del evento` | Cancelar anula las boletas, ya no se compra ni se valida |
| 9 | `02 Gateway` | 401 sin token o token inválido, login público, 404 |
| 10 | `03 Auditoría` | Consultas, filtros, permisos y que el 403 quedó auditado |

## Qué hace sola

- Crea (o reutiliza) un organizador y un cliente de prueba, y asigna el rol ORGANIZADOR con el ADMIN.
- Cada login guarda su token (`tokenAdmin`, `tokenOrganizador`, `tokenCliente`).
- Crea un escenario y un evento nuevos en cada ejecución (con la hora en el nombre), así se puede correr varias veces.
- Cada petición trae pruebas: códigos esperados y el formato uniforme de error.

Si una carpeta se corre sola, sin las anteriores, fallará porque le faltan las variables (`eventoId`, `tokenCliente`…).
