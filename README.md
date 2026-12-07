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

## Aportes de Isabella

Implementación y pruebas unitarias de escenarios, localidades, eventos y precios. Preparación del Dockerfile, manifiestos y migración inicial de TicketGo para Minikube. El historial conserva los aportes de implementación en las ramas `feature/escenarios-localidades`, `feature/eventos`, `feature/precios`, `feature/pruebas-unitarias` y `feature/ticketgo-k8s`.
