# TicketGo — Eventos y Boletería

Proyecto final de Arquitectura de Microservicios (Grupo 3). TicketGo permite a una empresa organizadora publicar eventos, vender boletas por localidad y validar el ingreso de los asistentes con un código único.

## Arquitectura

![Arquitectura](docs/arquitectura.png)

| Componente | Tecnología | Responsabilidad | Base de datos |
| --- | --- | --- | --- |
| Ingress | Kubernetes Ingress (nginx) | Única entrada externa, envía todo al Gateway | — |
| API Gateway | Spring Boot (Spring Cloud Gateway) | Valida el JWT, enruta y reporta cada petición a Auditoría | — |
| Auth | NestJS + TypeORM | Registro, login, JWT con rol y gestión de usuarios | `auth_db` (MySQL) |
| TicketGo | NestJS + TypeORM | Escenarios, localidades, eventos, precios, compras, boletas, validación y reportes | `ticketgo_db` (MySQL) |
| Auditoría | NestJS + TypeORM | Registro inmutable de peticiones y cambios | `audit_db` (MySQL) |

Roles: `ADMIN`, `ORGANIZADOR`, `CLIENTE`. El diseño completo está en [`docs/`](docs/).

## Estructura del repositorio

```
gateway/                  API Gateway (Spring Boot)
services/auth-service/    Microservicio de autenticación
services/ticketgo-service/ Microservicio de negocio
services/audit-service/   Microservicio de auditoría
k8s/                      Manifiestos de Kubernetes
bruno/ticketgo/           Colección de pruebas de integración
docs/                     Diseño y documentación
```

## Integrantes y aportes individuales

La distribución siguiente se basa en el diseño del Grupo 3, la documentación de `develop` y las ramas identificadas en el historial disponible. La autoría de cada commit y PR debe contrastarse con el historial Git del repositorio.

| Integrante | Aportes documentados |
| --- | --- |
| Isabella Cruz Q. | Implementación de escenarios, localidades, eventos y precios; validaciones de capacidad, propiedad y publicación; pruebas unitarias de sus módulos; Dockerfile, migración inicial, endpoint de salud y manifiestos Kubernetes de TicketGo. |
| Juan Pablo Aguirre | Responsable de compras, boletas y validaciones según la distribución del equipo: transacciones de compra, códigos únicos, conteo y anulación de boletas, límite de seis entradas y control de ingreso. |
| Ethan Jacobo Lopez | Responsable de Auditoría y API Gateway: ingesta, filtros e historial de auditoría; validación JWT y enrutamiento en Gateway; configuración de despliegue de Auditoría, Gateway e Ingress. |
| Jhonatan Tamayo | Administración del repositorio, autenticación, registro e inicio de sesión, gestión de usuarios, JWT, bcrypt, reportes y configuración de despliegue de Auth. |
| Juan Pablo Orozco | Integrante del equipo. Aportes específicos pendientes de confirmar mediante commits y Pull Requests. |

### Ramas representativas

- **Isabella:** `feature/escenarios-localidades`, `feature/eventos`, `feature/precios`, `feature/pruebas-unitarias`, `refactor/simplificacion-modulos`, `feature/ticketgo-k8s`.
- **Compras y boletería:** `feature/compras`, `feature/boletas`, `feature/validaciones`.
- **Auditoría y Gateway:** `feature/audit-service`, `feature/gateway`, `feature/k8s-audit-gateway`.
- **Auth y reportes:** `feature/auth-register-login`, `feature/auth-users`, `feature/reportes`, `feature/auth-k8s`.

Las ramas por componente identifican áreas de trabajo y no sustituyen la comprobación de la autoría individual.

## Convenciones de trabajo

- **GitFlow:** `main` (entregas), `develop` (integración) y ramas `feature/<tema>`, `fix/<tema>`, `release/<versión>`.
- No se hace push directo a `main` ni a `develop`: todo entra por Pull Request a `develop` con al menos una aprobación de otro integrante.
- **Commits:** formato `tipo(alcance): descripción`, por ejemplo `feat(auth): login con JWT` o `fix(compras): validar límite de boletas`. Tipos: `feat`, `fix`, `test`, `docs`, `chore`, `refactor`.
- Los secretos reales nunca se suben; en `k8s/secrets/` solo van archivos `*.example.yaml`.

## Cómo ejecutarlo

Desde la raíz del repositorio, sigue la [guía de despliegue en Minikube](k8s/README.md). Incluye los requisitos, la creación del perfil `ticketgo`, la construcción de las imágenes, la configuración de los secretos y el despliegue de las bases de datos, los servicios y el Ingress.

Con el despliegue activo, abre la [colección de Bruno](bruno/ticketgo/README.md), selecciona el entorno `minikube` y configura la contraseña del administrador inicial con el valor usado en el despliegue. Ejecuta la colección en orden para probar el flujo completo a través del Ingress.

## Permisos de TicketGo

| Operación | ADMIN | ORGANIZADOR | CLIENTE |
| --- | --- | --- | --- |
| Consultar escenarios y localidades | Sí | Sí | Sí |
| Crear, editar o eliminar escenarios y localidades | Sí | — | — |
| Consultar eventos y precios | Sí | Sí | Eventos publicados |
| Crear eventos, editar borradores, definir precios, publicar o cancelar | Sí | Eventos propios | — |
| Comprar boletas y consultar las compras propias | — | — | Sí |
| Consultar el detalle de una compra o boleta | Sí | — | Registros propios |
| Consultar boletas de un evento, validar ingreso y consultar reportes | Sí | Eventos propios | — |
| Anular una boleta individual | Sí | — | — |
| Administrar usuarios y consultar Auditoría | Sí | — | — |

## Pruebas y resultados

Validación integral documentada el 7 de diciembre de 2026:

| Componente | Pruebas aprobadas | Cobertura de líneas |
| --- | ---: | ---: |
| TicketGo | 77 | 83,39 % |
| Auth | 12 | 17,20 % |
| Audit | 4 | 19,12 % |
| Gateway | 20 | No medida |
| **Total** | **113** | — |

- Bruno: 93/93 solicitudes y 336/336 comprobaciones aprobadas mediante Ingress.
- Kubernetes: siete pods listos y tres PVC vinculados.
- Concurrencia: comprobación de sobreventa y límite acumulado de seis boletas por cliente y evento.
- Auditoría: verificación de creación, modificación y eliminación de precios con sus estados anterior y posterior.

Consulta la [evidencia de despliegue](k8s/README.md) y la [colección de pruebas](bruno/ticketgo/README.md). Estos resultados corresponden a la ejecución registrada en la documentación, no a una nueva ejecución.
