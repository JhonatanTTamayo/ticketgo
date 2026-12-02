# Colección de Bruno — TicketGo

Colección para la sustentación. Aquí están **Auth, Gateway y Auditoría**; las carpetas del negocio central
(escenarios, eventos, compras, boletas…) las agregan sus responsables siguiendo el mismo orden de flujo.

## Cómo usarla

1. En Bruno: *Open Collection* y elige esta carpeta (`bruno/ticketgo`).
2. Elige el entorno arriba a la derecha:
   - `minikube`: `baseUrl = http://127.0.0.1` (con `minikube addons enable ingress` y `minikube tunnel` corriendo).
   - `local`: `baseUrl = http://localhost:8080` (Gateway levantado a mano).
3. En el entorno pon `adminPassword` (el `ADMIN_PASSWORD` con el que arrancó Auth).
4. Ejecuta con **Run** cada carpeta en orden: `01 Preparación` → `02 Gateway` → `03 Auditoría`.

## Qué hace sola

- Crea (o reutiliza) un organizador y un cliente de prueba, y asigna el rol ORGANIZADOR con el ADMIN.
- Cada login guarda su token (`tokenAdmin`, `tokenOrganizador`, `tokenCliente`) para las peticiones siguientes.
- Cada petición trae pruebas: códigos esperados (200, 401, 403, 404, 400) y el formato uniforme de error.
- `03 Auditoría` / petición 7 comprueba de extremo a extremo que una acción rechazada con 403 quedó registrada.
