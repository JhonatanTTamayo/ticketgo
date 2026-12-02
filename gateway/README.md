# Gateway (Spring Boot)

Único punto de entrada al sistema (detrás del Ingress). Hace tres cosas:

1. **Valida el JWT** emitido por Auth (HS256). Solo `POST /api/auth/login`, `POST /api/auth/register` y `GET /actuator/health` son públicos; lo demás sin token válido responde **401**.
2. **Enruta** sin reescribir la ruta: `/api/auth/**` → Auth, `/api/ticketgo/**` → TicketGo, `/api/audit/**` → Auditoría.
3. **Reporta cada petición a Auditoría** (usuario, rol, método, ruta, código de respuesta, IP y fecha) en segundo plano. Si Auditoría falla, el usuario no se entera.

El Gateway solo **autentica**. La autorización por rol (403) la hace cada microservicio con sus Guards.

Por la vía pública, `/api/audit/**` es de solo lectura: un `POST` responde 403. Los eventos los escriben los servicios internos directamente en Auditoría con la clave `x-audit-key`.

## Variables de entorno

| Variable | Descripción |
| --- | --- |
| `JWT_SECRET` | Mismo secreto que usa Auth (mínimo 32 caracteres). Sin valor por defecto. |
| `AUDIT_INGEST_KEY` | Clave compartida con Auditoría para poder enviarle eventos. |
| `AUTH_SERVICE_URL` | Por defecto `http://localhost:3001` |
| `TICKETGO_SERVICE_URL` | Por defecto `http://localhost:3000` |
| `AUDIT_SERVICE_URL` | Por defecto `http://localhost:3003` |
| `PORT` | Por defecto `8080` |

En Kubernetes las URLs son los nombres de los Services (por ejemplo `http://audit-service:3003`) y los secretos salen de un Secret.

## Ejecutar y probar

Requiere Java 21 y Maven.

```bash
mvn test                      # pruebas de integración
JWT_SECRET=... AUDIT_INGEST_KEY=... mvn spring-boot:run
```
