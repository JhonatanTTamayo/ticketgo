# TicketGo — Eventos y Boletería

Proyecto final de Arquitectura de Microservicios (Grupo 3). TicketGo permite a una empresa organizadora publicar eventos, vender boletas por localidad y validar el ingreso de los asistentes con un código único.

## Funcionalidades

- Gestionar escenarios, localidades, eventos y precios en pesos colombianos.
- Comprar boletas, consultar disponibilidad y validar el ingreso al evento.
- Consultar ventas, ingresos, ocupación y asistencia por evento.
- Administrar cuentas y roles, y consultar el historial de operaciones en Auditoría.

Las compras requieren un evento publicado con fecha futura y cupo disponible. Cada cliente puede tener hasta seis boletas vigentes por evento. Cancelar un evento anula todas sus boletas.

## Arquitectura

![Arquitectura](docs/arquitectura.png)

| Componente | Tecnología | Responsabilidad | Base de datos |
| --- | --- | --- | --- |
| Ingress | Kubernetes Ingress (nginx) | Única entrada externa, envía todo al Gateway | — |
| API Gateway | Spring Boot (Spring Cloud Gateway) | Valida el JWT, enruta y reporta cada petición a Auditoría | — |
| Auth | NestJS + TypeORM | Registro, login, JWT con rol y gestión de usuarios | `auth_db` (MySQL) |
| TicketGo | NestJS + TypeORM | Escenarios, eventos, precios, compras, boletas, validación y reportes | `ticketgo_db` (MySQL) |
| Auditoría | NestJS + TypeORM | Registro inmutable de peticiones y cambios | `audit_db` (MySQL) |

El cliente accede por el Ingress. El Gateway valida el JWT y dirige cada solicitud a `/api/auth`, `/api/ticketgo` o `/api/audit`. Los servicios aplican sus permisos y cada uno usa su propia base MySQL, con credenciales y volumen persistente independientes. El Gateway registra las solicitudes y TicketGo registra los cambios confirmados.

El [informe de arquitectura](docs/TicketGo_Informe.docx) documenta el modelo de datos, las reglas de negocio y el despliegue.

## Estructura del repositorio

```
gateway/                  API Gateway (Spring Boot)
services/auth-service/    Microservicio de autenticación
services/ticketgo-service/ Microservicio de negocio
services/audit-service/   Microservicio de auditoría
k8s/                      Manifiestos de Kubernetes
bruno/ticketgo/            Colección de integración de la API
docs/                     Diseño y documentación
```

## Integrantes y aportes

Los enlaces indican commits y PR representativos de cada aporte.

| Integrante | Aportes comprobables | Evidencia en GitHub |
| --- | --- | --- |
| Jhonatan Tamayo | Preparó la estructura del repositorio y la plantilla de PR. Implementó Auth con registro, inicio de sesión, JWT, roles y gestión de usuarios por el administrador. Añadió las pruebas unitarias, los manifiestos de Auth y su MySQL, los reportes de ventas, ingresos, ocupación y asistencia, y una primera colección funcional completa de Bruno. | [Estructura inicial](https://github.com/JhonatanTTamayo/ticketgo/pull/1) · [Registro y login](https://github.com/JhonatanTTamayo/ticketgo/pull/4) · [Usuarios y pruebas de Auth](https://github.com/JhonatanTTamayo/ticketgo/pull/15) · [Despliegue de Auth](https://github.com/JhonatanTTamayo/ticketgo/pull/25) · [Reportes](https://github.com/JhonatanTTamayo/ticketgo/pull/26) · [Colección de Bruno](https://github.com/JhonatanTTamayo/ticketgo/commit/77c4b8a1f2a3c52ca02227a5161bf00183c0be84) |
| Isabella Cruz | Implementó escenarios, localidades, eventos y precios. Programó las validaciones de capacidad y las operaciones de publicación de eventos y asignación de precios. Añadió pruebas unitarias para los cuatro módulos y preparó el Dockerfile, los manifiestos, la migración inicial y el endpoint de salud de TicketGo. Actualizó el informe de arquitectura y el README general. | [Escenarios y localidades](https://github.com/JhonatanTTamayo/ticketgo/pull/5) · [Eventos](https://github.com/JhonatanTTamayo/ticketgo/pull/6) · [Precios](https://github.com/JhonatanTTamayo/ticketgo/pull/7) · [Pruebas de precios](https://github.com/JhonatanTTamayo/ticketgo/commit/e904068) · [Despliegue de TicketGo](https://github.com/JhonatanTTamayo/ticketgo/pull/30) · [Informe y README](https://github.com/JhonatanTTamayo/ticketgo/commit/e569d91) |
| Juan Pablo | Implementó compras, emisión, consulta y anulación de boletas, y validación de ingreso. Integró la anulación de boletas al cancelar un evento y protegió los cupos frente a compras concurrentes. Añadió pruebas de boletería, reforzó la colección de Bruno, simplificó los manifiestos de Kubernetes y actualizó la guía de despliegue. También simplificó la persistencia de Auditoría con TypeORM. | [Boletas](https://github.com/JhonatanTTamayo/ticketgo/pull/12) · [Compras](https://github.com/JhonatanTTamayo/ticketgo/pull/13) · [Validaciones](https://github.com/JhonatanTTamayo/ticketgo/pull/14) · [Integración de boletería](https://github.com/JhonatanTTamayo/ticketgo/pull/20) · [Persistencia de Auditoría](https://github.com/JhonatanTTamayo/ticketgo/pull/24) · [Kubernetes](https://github.com/JhonatanTTamayo/ticketgo/pull/31) · [Pruebas y guías](https://github.com/JhonatanTTamayo/ticketgo/pull/32) |
| Ethan López | Implementó el servicio de Auditoría con registro inmutable, filtros e historial. Implementó el Gateway con validación de JWT, enrutamiento y registro de solicitudes. Preparó los manifiestos de Auditoría, Gateway e Ingress, añadió pruebas de Bruno para Auth, Gateway y Auditoría, y escribió una guía de despliegue en Minikube. | [Auditoría](https://github.com/JhonatanTTamayo/ticketgo/pull/16) · [Manifiestos](https://github.com/JhonatanTTamayo/ticketgo/pull/17) · [Gateway](https://github.com/JhonatanTTamayo/ticketgo/pull/18) · [Pruebas en Bruno](https://github.com/JhonatanTTamayo/ticketgo/pull/19) · [Guía de Minikube](https://github.com/JhonatanTTamayo/ticketgo/pull/29) |

## Convenciones de trabajo

- **GitFlow:** `main` (entregas), `develop` (integración) y ramas `feature/<tema>`, `fix/<tema>`, `release/<versión>`.
- No se hace push directo a `main` ni a `develop`: todo entra por Pull Request a `develop` con al menos una aprobación de otro integrante.
- **Commits:** formato `tipo(alcance): descripción`, por ejemplo `feat(auth): login con JWT` o `fix(compras): validar límite de boletas`. Tipos: `feat`, `fix`, `test`, `docs`, `chore`, `refactor`.
- Los secretos reales nunca se suben; en `k8s/secrets/` solo van archivos `*.example.yaml`.

## Cómo ejecutarlo

Necesitas Docker Desktop en ejecución, Minikube, `kubectl` y Bruno. Ejecuta los comandos desde la raíz del repositorio.

```powershell
minikube start -p ticketgo --driver=docker
minikube -p ticketgo addons enable ingress
kubectl config use-context ticketgo
```

Sigue la [guía de despliegue en Minikube](k8s/README.md) para construir y cargar las cuatro imágenes, preparar los Secrets locales y aplicar los manifiestos. Cuando el Ingress esté desplegado, abre el túnel en otra terminal y comprueba el estado desde la primera.

```powershell
# Terminal del túnel
minikube -p ticketgo tunnel

# Terminal de comprobación
kubectl --context ticketgo -n ticketgo get pods,pvc,ingress
curl.exe -i http://127.0.0.1/actuator/health
```

La API queda disponible en `http://127.0.0.1` mientras el túnel esté activo. Para consultar Swagger, ejecuta los comandos de [acceso a OpenAPI](k8s/README.md#16-swagger).

## Pruebas

Abre `bruno/ticketgo` en Bruno y selecciona el entorno `minikube`. Configura `adminPassword` con la credencial de tu despliegue y ejecuta la colección desde el módulo 01 hasta el 12. El módulo de preparación obtiene y guarda los tokens para los tres roles. Consulta la [guía de Bruno](bruno/ticketgo/README.md).

Para compilar y ejecutar las pruebas de los servicios NestJS en PowerShell:

```powershell
foreach ($servicio in 'auth-service', 'ticketgo-service', 'audit-service') {
    Push-Location "services/$servicio"
    try {
        npm.cmd ci
        if ($LASTEXITCODE -ne 0) { throw "Falló la instalación de $servicio" }
        npm.cmd run build
        if ($LASTEXITCODE -ne 0) { throw "Falló la compilación de $servicio" }
        npm.cmd run test:cov -- --runInBand
        if ($LASTEXITCODE -ne 0) { throw "Fallaron las pruebas de $servicio" }
    } finally {
        Pop-Location
    }
}
```

Para compilar y probar el Gateway con Java 21 y Maven:

```powershell
mvn.cmd -f gateway/pom.xml package
```

La validación local del 7 de diciembre de 2026 registró **93 solicitudes y 336 comprobaciones aprobadas** en Bruno. Los siete pods quedaron listos. Los resultados de compilación y cobertura están en el [registro de validación](k8s/README.md#22-estado-de-validación).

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
