# TicketGo — Eventos y Boletería

Proyecto final de Arquitectura de Microservicios (Grupo 3). TicketGo permite a una empresa organizadora publicar eventos, vender boletas por localidad y validar el ingreso de los asistentes con un código único.

## Arquitectura

![Arquitectura](docs/arquitectura.png)

| Componente | Tecnología | Responsabilidad | Base de datos |
| --- | --- | --- | --- |
| Ingress | Kubernetes Ingress (nginx) | Única entrada externa, envía todo al Gateway | — |
| API Gateway | Spring Boot (Spring Cloud Gateway) | Valida el JWT, enruta y reporta cada petición a Auditoría | — |
| Auth | NestJS + TypeORM | Registro, login, JWT con rol y gestión de usuarios | `auth_db` (MySQL) |
| TicketGo | NestJS + TypeORM | Escenarios, eventos, precios, compras, boletas, validación y reportes | `ticketgo_db` (MySQL) |
| Auditoría | NestJS + TypeORM | Registro inmutable de peticiones y cambios | `audit_db` (MySQL) |

Roles: `ADMIN`, `ORGANIZADOR`, `CLIENTE`. El diseño completo está en [`docs/`](docs/).

## Estructura del repositorio

```
gateway/                  API Gateway (Spring Boot)
services/auth-service/    Microservicio de autenticación
services/ticketgo-service/ Microservicio de negocio
services/audit-service/   Microservicio de auditoría
k8s/                      Manifiestos de Kubernetes
docs/                     Diseño y documentación
```

## Integrantes

| Integrante | Responsabilidad |
| --- | --- |
| Jhonatan Tamayo | Repositorio, microservicio Auth y reportes |
| Isabella | Escenarios, localidades, eventos y precios |
| Juan Pablo | Compras, boletas y validación |
| Ethan | Auditoría y API Gateway |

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

## Aportes de Isabella

Implementación y pruebas unitarias de escenarios, localidades, eventos y precios. Preparación del Dockerfile, manifiestos y migración inicial de TicketGo para Minikube. El historial conserva los aportes de implementación en las ramas `feature/escenarios-localidades`, `feature/eventos`, `feature/precios`, `feature/pruebas-unitarias` y `feature/ticketgo-k8s`.
