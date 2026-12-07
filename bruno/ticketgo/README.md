# Colección de Bruno — TicketGo

Colección de pruebas funcionales y de integración del sistema
TicketGo, diseñada para verificar el funcionamiento de los
microservicios y facilitar la sustentación del proyecto.

La colección contiene 93 solicitudes distribuidas en 12 módulos,
con pruebas de autenticación, autorización, reglas de negocio,
validación de datos, Gateway y Auditoría.

## 1. Requisitos previos

- Tener Bruno instalado.
- Tener los microservicios desplegados y funcionando:
  - Auth Service.
  - TicketGo Service.
  - Audit Service.
  - API Gateway.
- Tener las bases de datos MySQL disponibles.
- Contar con las credenciales del usuario ADMIN inicial.

Todas las solicitudes se realizan a través del API Gateway.

## 2. Configuración de entornos

En Bruno, seleccionar Open Collection y abrir la carpeta:

`bruno/ticketgo`

Seleccionar uno de los siguientes entornos:

| Entorno | baseUrl | Descripción |
| --- | --- | --- |
| local | http://localhost:8080 | Microservicios ejecutados localmente |
| minikube | http://127.0.0.1 | Microservicios desplegados en Kubernetes |

Para el entorno minikube, habilitar Ingress:

```bash
minikube -p ticketgo addons enable ingress
```

Mantener el túnel activo en una terminal independiente:

```bash
minikube -p ticketgo tunnel
```

Configurar `adminPassword` con el valor de `ADMIN_PASSWORD`
utilizado durante el despliegue de Auth Service.

No almacenar credenciales reales en el repositorio.

## 3. Orden de ejecución

Ejecutar la colección completa mediante Run o ejecutar cada
carpeta siguiendo estrictamente el orden indicado.

Las solicitudes dependen de las variables y los registros
generados durante las etapas anteriores.

| Orden | Módulo | Solicitudes | Descripción |
| --- | --- | ---: | --- |
| 01 | Preparacion | 7 | Usuarios, asignación de roles y tokens |
| 02 | Gateway | 5 | Autenticación, autorización y rutas |
| 03 | Auditoria | 8 | Consultas, filtros y registro de solicitudes |
| 04 | Auth | 15 | Registro, login, perfil y administración de usuarios |
| 05 | Escenarios y localidades | 7 | Creación, permisos y capacidades |
| 06 | Eventos y precios | 8 | Creación, precios y publicación |
| 07 | Compras y boletas | 7 | Compras, disponibilidad y anulación |
| 08 | Validacion de boletas | 7 | Control de ingreso y estados de boletas |
| 09 | Reportes | 7 | Ventas, ocupación y asistencia |
| 10 | Cancelacion del evento | 5 | Cancelación y anulación de boletas |
| 11 | Historial de auditoria | 2 | Trazabilidad del evento y permisos |
| 12 | Cobertura de rutas | 15 | Consultas por identificador, edición y eliminación de datos de prueba |
| | **Total** | **93** | |

## 4. Variables de entorno

Los entornos local y minikube contienen las siguientes variables:

| Variable | Descripción |
| --- | --- |
| baseUrl | Dirección del API Gateway |
| adminEmail | Correo del administrador |
| adminPassword | Contraseña del administrador |
| organizadorEmail | Correo del organizador de prueba |
| clienteEmail | Correo del cliente de prueba |
| testPassword | Contraseña de los usuarios de prueba |
| eventoId | Identificador inicial o de referencia del evento |

Durante la ejecución completa, el identificador del evento
debe corresponder al nuevo evento creado por la colección.

## 5. Variables generadas automáticamente

Las solicitudes almacenan variables de ejecución para reutilizar
los resultados en las siguientes etapas.

| Módulo | Variables |
| --- | --- |
| Preparacion | tokenAdmin, adminId, tokenOrganizador, organizadorId, tokenCliente, clienteId |
| Gateway | tokenInvalido |
| Auth | tempEmail, tempUserId |
| Escenarios y localidades | sufijo, escenarioId, localidadVipId, localidadGeneralId |
| Eventos y precios | fechaEvento, eventoId |
| Compras y boletas | compraId, boletaId1, boletaId2, boletaAnularId, codigoBoleta1, codigoBoleta2, codigoBoletaAnulada |
| Validacion de boletas | validacionId |
| Reportes | reporteDesde, reporteHasta |

No es necesario introducir manualmente los identificadores
generados durante la ejecución completa.

## 6. Flujo funcional de prueba

### 6.1. Preparación y autenticación

- Iniciar sesión como ADMIN.
- Registrar o reutilizar los usuarios de prueba.
- Asignar el rol ORGANIZADOR.
- Obtener los tokens de los tres roles.
- Verificar las restricciones de acceso.
- Desactivar y reactivar un usuario temporal.
- Comprobar que el usuario reactivado puede iniciar sesión.

### 6.2. Escenarios y localidades

Se crea un escenario con capacidad para 500 personas.

| Localidad | Capacidad |
| --- | ---: |
| VIP | 100 |
| General | 300 |
| Total asignado | 400 |
| Capacidad sin asignar | 100 |

También se verifica que no sea posible superar la capacidad
total del escenario.

### 6.3. Eventos y precios

Se crea un evento en estado BORRADOR con fecha futura,
calculada a 30 días desde la ejecución.

| Localidad | Precio COP |
| --- | ---: |
| VIP | $250.000 |
| General | $80.000 |

Se comprueba que:

- No se permiten eventos con fechas pasadas.
- No se puede publicar un evento sin precios.
- El CLIENTE no puede crear eventos.
- El evento pasa de BORRADOR a PUBLICADO.
- Un evento publicado no puede editarse.

### 6.4. Compras y boletas

El CLIENTE realiza una compra de tres boletas.

| Localidad | Cantidad | Subtotal COP |
| --- | ---: | ---: |
| VIP | 2 | $500.000 |
| General | 1 | $80.000 |
| Total | 3 | $580.000 |

El valor total de la compra en centavos es 58000000.

Se verifica:

- El límite de seis boletas por cliente y evento.
- La disminución de la disponibilidad.
- La generación de identificadores y códigos únicos.
- La consulta de compras y boletas del cliente.
- La anulación de la boleta General por el ADMIN.

### 6.5. Validación de boletas

El ORGANIZADOR valida una de las dos boletas VIP.

Antes de generar los reportes, las boletas deben quedar
en los siguientes estados:

| Boleta | Estado |
| --- | --- |
| VIP 1 | USADA |
| VIP 2 | ACTIVA |
| General | ANULADA |

Se verifica que una boleta usada o anulada no pueda
validarse nuevamente.

También se comprueban los códigos inexistentes, los
formatos inválidos y las restricciones por rol.

### 6.6. Reportes

Los resultados esperados antes de cancelar el evento son:

| Indicador | Resultado esperado |
| --- | ---: |
| Boletas compradas inicialmente | 3 |
| Boletas anuladas | 1 |
| Boletas vendidas vigentes | 2 |
| Boletas usadas | 1 |
| Capacidad total de las localidades | 400 |
| Disponibilidad | 398 |
| Ingresos reportados | $500.000 COP |
| Porcentaje de ocupación | 0,5 % |
| Porcentaje de asistencia | 50 % |

Las boletas anuladas no se incluyen en los ingresos ni
en las ventas vigentes de los reportes.

### 6.7. Cancelación del evento

El ORGANIZADOR cancela el evento publicado.

Se verifica que:

- El evento cambie a CANCELADO.
- Las dos boletas VIP queden anuladas.
- La boleta General permanezca anulada.
- Las tres boletas originales queden en estado ANULADA.
- No se permitan nuevas compras.
- No se permita validar boletas del evento cancelado.
- No se permita cancelar nuevamente el evento.

### 6.8. Historial de auditoría

Al finalizar el flujo se consulta el historial del evento
creado durante la ejecución.

Se esperan los siguientes registros de cambios:

| Orden | Acción | Estado anterior | Estado nuevo |
| --- | --- | --- | --- |
| 1 | CREATE | null | BORRADOR |
| 2 | UPDATE | BORRADOR | PUBLICADO |
| 3 | UPDATE | PUBLICADO | CANCELADO |

Se comprueba la identidad del evento, el usuario responsable,
el servicio de origen y el orden cronológico de los registros.

El ADMIN puede consultar el historial, mientras que el CLIENTE
debe recibir HTTP 403 sin acceder a los registros.

## 7. Validaciones de las solicitudes

Las solicitudes incluyen pruebas automatizadas para verificar:

- Códigos de respuesta HTTP.
- Estructura y contenido de las respuestas.
- Formato uniforme de errores.
- Autenticación y autorización por roles.
- Identificadores y relaciones entre entidades.
- Capacidades, disponibilidad y precios.
- Transiciones de estado.
- Cálculos de ventas, ocupación y asistencia.
- Integración entre Gateway, TicketGo y Audit.

Los principales códigos HTTP utilizados son:

| Código | Significado |
| --- | --- |
| 200 | Operación exitosa |
| 201 | Recurso creado |
| 400 | Datos inválidos |
| 401 | Autenticación requerida o inválida |
| 403 | Acceso prohibido |
| 404 | Recurso no encontrado |
| 409 | Conflicto con una regla de negocio |

Las respuestas negativas esperadas forman parte de las
pruebas exitosas de la colección.

## 8. Ejecuciones repetidas

La colección está diseñada para ejecutarse varias veces.

- Reutiliza los usuarios principales de prueba.
- Genera un correo diferente para el usuario temporal.
- Genera nombres de escenarios y eventos mediante un sufijo
  basado en la fecha y hora de ejecución.
- Calcula automáticamente una fecha futura para el evento.
- Genera nuevos identificadores y códigos de boletas.

Cada ejecución debe comenzar desde el módulo 01 Preparacion.

Las ejecuciones crean registros persistentes en las bases de
datos. La colección no realiza una limpieza automática.

Utilizar únicamente entornos de desarrollo o pruebas.

## 9. Consideraciones de auditoría

El registro de auditoría se realiza de manera asíncrona.

Algunas solicitudes incluyen una espera de tres segundos
para permitir que los cambios lleguen a Audit Service.

Si una prueba de auditoría falla, comprobar:

- La disponibilidad de Audit Service.
- La comunicación entre los microservicios.
- La configuración de las credenciales internas.
- Los registros de ejecución de los servicios.
- La existencia de los eventos de auditoría esperados.

La espera configurada no garantiza la entrega de los registros
si existe un problema de comunicación entre los servicios.

## 10. Solución de problemas

| Problema | Posible causa |
| --- | --- |
| Connection refused | Gateway o microservicios no disponibles |
| HTTP 401 inesperado | Token inválido, expirado o credenciales incorrectas |
| HTTP 403 inesperado | Rol incorrecto o permisos insuficientes |
| Variables sin resolver | No se ejecutaron las solicitudes anteriores |
| Reportes con valores diferentes | Se alteró el orden del flujo de prueba |
| Historial incompleto | Retraso o fallo en la publicación de auditoría |
| Minikube no responde | Ingress o túnel no disponibles |

Si una solicitud depende de registros anteriores y falla,
revisar primero la solicitud que genera dichos registros.

## 11. Estado de validación

- Solicitudes disponibles: 93.
- Módulos disponibles: 12.
- Ejecución integral del 7 de diciembre de 2026 con Bruno CLI 4.4.0, mediante el Ingress de Minikube: 93 de 93 solicitudes y 336 de 336 comprobaciones aprobadas.
- Las sondas `/health` se verificaron dentro del clúster. Los endpoints de ingesta de auditoría se ejercitaron mediante la publicación del Gateway y TicketGo.
