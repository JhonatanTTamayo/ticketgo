# Despliegue de TicketGo en Kubernetes

Esta guía explica cómo desplegar los microservicios de TicketGo en un clúster local de Kubernetes utilizando Minikube.

## 1. Requisitos previos

- Docker Desktop.
- Minikube.
- kubectl.
- Git.
- Node.js para generar claves aleatorias.
- Bruno para las pruebas de la API.

Docker Desktop debe estar ejecutándose antes de iniciar el despliegue.

## 2. Arquitectura del despliegue

El proyecto cuenta con cuatro servicios principales:

| Servicio | Tecnología | Puerto |
|---|---|---|
| Gateway | Spring Boot | 8080 |
| Auth Service | NestJS | 3001 |
| TicketGo Service | NestJS | 3000 |
| Audit Service | NestJS | 3003 |

Auth, TicketGo y Audit cuentan con bases de datos MySQL independientes. Cada base de datos utiliza un volumen persistente para conservar su información.

El Ingress es el punto de entrada externo al sistema y dirige las solicitudes hacia el Gateway.

```text
Cliente
   |
Ingress (NGINX)
   |
Gateway (8080)
   |
   |-- auth-service (3001) -----> auth-mysql (3306)
   |
   |-- ticketgo-service (3000) -> ticketgo-mysql (3306)
   |
   |-- audit-service (3003) ----> audit-mysql (3306)
```

Los microservicios y las bases de datos utilizan servicios internos de tipo ClusterIP.

## 3. Estructura de Kubernetes

```text
k8s/
├── apps/
│   ├── audit-service.yaml
│   ├── auth-service.yaml
│   ├── gateway.yaml
│   └── ticketgo-service.yaml
├── configmaps/
│   ├── audit-config.yaml
│   ├── auth-config.yaml
│   ├── gateway-config.yaml
│   └── ticketgo-config.yaml
├── ingress/
│   └── ingress.yaml
├── mysql/
│   ├── audit-mysql.yaml
│   ├── auth-mysql.yaml
│   └── ticketgo-mysql.yaml
├── secrets/
│   ├── audit-db-secret.example.yaml
│   ├── auth-admin-secret.example.yaml
│   ├── auth-db-secret.example.yaml
│   ├── shared-secret.example.yaml
│   └── ticketgo-db-secret.example.yaml
├── namespace.yaml
└── README.md
```

## 4. Clonar el repositorio

```bash
git clone https://github.com/JhonatanTTamayo/ticketgo.git
cd ticketgo
git switch develop
git pull origin develop
```

Todos los comandos siguientes deben ejecutarse desde la raíz del repositorio, salvo que se indique lo contrario.

Si se desea validar una rama específica antes de integrarla a develop, se debe cambiar a dicha rama antes de construir las imágenes Docker.

## 5. Iniciar Minikube

```bash
minikube start -p ticketgo --driver=docker
minikube -p ticketgo addons enable ingress
kubectl config use-context ticketgo
```

Verificar el estado del clúster:

```powershell
docker build -t gateway:1.0.0 ./gateway
docker build -t auth-service:1.0.0 ./services/auth-service
docker build -t audit-service:1.0.0 ./services/audit-service
docker build -t ticketgo-service:1.0.0 ./services/ticketgo-service
```bash
minikube -p ticketgo status
kubectl get nodes
```

El nodo debe aparecer en estado `Ready`.

En Windows, si Minikube está instalado pero el comando no se reconoce correctamente, verificar su ubicación en el PATH o utilizar `minikube.exe` desde su ubicación correspondiente.

El perfil `ticketgo` permite mantener un entorno independiente para el proyecto.

## 6. Construir las imágenes Docker

Construir las imágenes de los microservicios y del Gateway desde la raíz del repositorio:

```bash
docker build -t auth-service:latest ./services/auth-service
docker build -t ticketgo-service:latest ./services/ticketgo-service
docker build -t audit-service:latest ./services/audit-service
docker build -t gateway:latest ./gateway
```

Verificar las imágenes:

```powershell
minikube image load gateway:1.0.0
minikube image load auth-service:1.0.0
minikube image load audit-service:1.0.0
minikube image load ticketgo-service:1.0.0
```bash
docker images
```

Los nombres y las etiquetas de las imágenes deben coincidir con los definidos en los manifiestos de Kubernetes.

## 7. Cargar las imágenes en Minikube

Cargar las imágenes de las aplicaciones:

```bash
minikube -p ticketgo image load auth-service:latest
minikube -p ticketgo image load ticketgo-service:latest
minikube -p ticketgo image load audit-service:latest
minikube -p ticketgo image load gateway:latest
```

Las imágenes de las aplicaciones se construyen localmente, por lo que se utiliza `imagePullPolicy: Never` en sus despliegues.

### Imágenes de MySQL

Las versiones utilizadas por las bases de datos son:

| Base de datos | Imagen |
|---|---|
| Auth | mysql:8.4.6 |
| TicketGo | mysql:8.4 |
| Audit | mysql:8.4.6 |

La imagen de MySQL de TicketGo debe cargarse previamente en Minikube porque utiliza `imagePullPolicy: Never`.

```bash
docker pull mysql:8.4
minikube -p ticketgo image load mysql:8.4
```

Si la imagen ya se encuentra disponible localmente, no es necesario descargarla nuevamente.

Auth y Audit pueden descargar automáticamente sus imágenes. También se pueden cargar previamente para evitar problemas de conexión durante el despliegue:

```bash
docker pull mysql:8.4.6
minikube -p ticketgo image load mysql:8.4.6
```

Verificar las imágenes disponibles:

```bash
minikube -p ticketgo image ls
```

Las etiquetas de las imágenes deben coincidir con las definidas en los manifiestos de Kubernetes.

## 8. Crear el namespace

```bash
kubectl apply -f k8s/namespace.yaml
```

Verificar:

```bash
kubectl get namespaces
```

Todos los recursos del proyecto se despliegan dentro del namespace `ticketgo`.

## 9. Configurar los Secrets

Crear una copia de cada archivo `.example.yaml`, eliminando `.example` del nombre.

En PowerShell:

```powershell
Get-ChildItem k8s/secrets/*.example.yaml | ForEach-Object {
    $destino = $_.FullName -replace '\.example\.yaml$', '.yaml'
    if (!(Test-Path $destino)) {
        Copy-Item $_.FullName $destino
    }
}
```

Este procedimiento evita sobrescribir archivos de configuración que ya existan.

Modificar los archivos creados y reemplazar los valores de ejemplo por las credenciales correspondientes.

Los Secrets almacenan:

- Contraseñas de las bases de datos.
- Usuarios de las bases de datos.
- Credenciales iniciales del administrador.
- Clave para la firma y validación de tokens JWT.
- Clave para la comunicación con Auditoría.

### Requisitos de las credenciales

| Clave | Requisito |
|---|---|
| jwt-secret | Mínimo 32 caracteres |
| audit-ingest-key | Mínimo 32 caracteres y diferente del JWT |
| admin-password | Mínimo 8 caracteres |
| mysql-root-password | Contraseña segura |
| mysql-password | Contraseña segura |
| mysql-username | Usuario de la base de datos |

Se pueden generar claves aleatorias mediante:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Ejecutar el comando por separado para generar la clave JWT y la clave de Auditoría.

### Aplicar los Secrets

```bash
kubectl apply -f k8s/secrets/shared-secret.yaml
kubectl apply -f k8s/secrets/auth-admin-secret.yaml
kubectl apply -f k8s/secrets/auth-db-secret.yaml
kubectl apply -f k8s/secrets/ticketgo-db-secret.yaml
kubectl apply -f k8s/secrets/audit-db-secret.yaml
```

Verificar:

```bash
kubectl get secrets -n ticketgo
```

Los archivos con credenciales reales no deben subirse al repositorio. Únicamente se versionan los archivos `.example.yaml`.

## 10. Aplicar los ConfigMaps

```bash
kubectl apply -f k8s/configmaps/
```

Los ConfigMaps almacenan las variables de configuración que no contienen información confidencial, como los puertos, nombres de bases de datos y direcciones internas de los servicios.

Verificar:

```bash
kubectl get configmaps -n ticketgo
```

## 11. Desplegar las bases de datos

```bash
kubectl apply -f k8s/mysql/
```

Esperar a que las bases de datos estén disponibles:

```bash
kubectl rollout status deployment/auth-mysql -n ticketgo
kubectl rollout status deployment/ticketgo-mysql -n ticketgo
kubectl rollout status deployment/audit-mysql -n ticketgo
```

Verificar los pods:

```bash
kubectl get pods -n ticketgo
```

Verificar los volúmenes persistentes:

```bash
kubectl get pvc -n ticketgo
```

Los PVC deben aparecer en estado `Bound`.

Cada microservicio cuenta con su propia base de datos, usuario, contraseña y almacenamiento persistente.

| Microservicio | Base de datos | Almacenamiento |
|---|---|---|
| Auth | auth_db | 1 GiB |
| TicketGo | ticketgo_db | 1 GiB |
| Audit | audit_db | 1 GiB |

Los volúmenes persistentes permiten conservar la información cuando los pods son reiniciados o reemplazados.

## 12. Desplegar los microservicios

```bash
kubectl apply -f k8s/apps/auth-service.yaml
kubectl apply -f k8s/apps/audit-service.yaml
kubectl apply -f k8s/apps/ticketgo-service.yaml
kubectl apply -f k8s/apps/gateway.yaml
```

Esperar a que los despliegues estén disponibles:

```bash
kubectl rollout status deployment/auth-service -n ticketgo
kubectl rollout status deployment/audit-service -n ticketgo
kubectl rollout status deployment/ticketgo-service -n ticketgo
kubectl rollout status deployment/gateway -n ticketgo
```

Verificar:

```bash
kubectl get pods -n ticketgo
kubectl get deployments -n ticketgo
kubectl get svc -n ticketgo
```

Los siete pods del proyecto deben alcanzar el estado `1/1 Running`.

| Componente | Puerto |
|---|---|
| Gateway | 8080 |
| Auth Service | 3001 |
| TicketGo Service | 3000 |
| Audit Service | 3003 |
| Auth MySQL | 3306 |
| TicketGo MySQL | 3306 |
| Audit MySQL | 3306 |

## 13. Migraciones de bases de datos

TicketGo utiliza TypeORM para administrar la estructura de su base de datos.

En Kubernetes se utilizan las siguientes variables:

```yaml
NODE_ENV: "production"
DB_SYNC: "false"
DB_MIGRATIONS_RUN: "true"
```

Esto permite ejecutar las migraciones automáticamente al iniciar el microservicio, sin utilizar la sincronización automática de entidades.

Auth y Audit ejecutan su migración inicial al arrancar con `DB_SYNCHRONIZE: "false"`. La migración crea `usuarios` o `audit_events` si la tabla falta. Si la tabla ya existe por un despliegue anterior con sincronización, la migración conserva sus datos. Las migraciones iniciales protegen esas tablas contra una reversión destructiva.

### Verificar las migraciones

Para verificar las tablas de TicketGo:

```bash
kubectl exec -it deployment/ticketgo-mysql -n ticketgo -- sh
```

Dentro del contenedor:

```bash
MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" -D "$MYSQL_DATABASE"
```

Ejecutar:

```sql
SHOW TABLES;
SELECT * FROM migrations;
```

Las tablas esperadas son:

- boletas
- compras
- escenarios
- eventos
- localidades
- migrations
- precios_localidad
- validaciones

La tabla `migrations` registra las migraciones ejecutadas y evita que se apliquen nuevamente. La migración de fechas de TicketGo amplía las columnas del evento a `datetime(3)` para que los milisegundos de las respuestas y de Auditoría coincidan con los datos persistidos.

Para salir de MySQL:

```sql
exit;
```

Para salir del contenedor:

```bash
exit
```

## 14. Configurar el Ingress

```bash
kubectl apply -f k8s/ingress/
```

Verificar:

```bash
kubectl get ingress -n ticketgo
```

En una terminal independiente, ejecutar:

```bash
minikube -p ticketgo tunnel
```

Mantener esta terminal abierta durante las pruebas.

El Ingress permite acceder al sistema mediante el Gateway, sin exponer directamente los microservicios ni las bases de datos.

La URL base esperada en Windows con el driver Docker y el túnel activo es:

```text
http://127.0.0.1
```

Si la URL no responde, verificar el estado del Ingress, el túnel y la configuración de red de Minikube.

## 15. Verificar el funcionamiento

### Health Check del Gateway

```bash
curl -i http://127.0.0.1/actuator/health
```

En Windows PowerShell se puede utilizar:

```powershell
curl.exe -i http://127.0.0.1/actuator/health
```

El resultado esperado es `200 OK`.

### Verificar los endpoints protegidos

En Windows PowerShell:

```powershell
curl.exe -i http://127.0.0.1/api/ticketgo/escenarios
curl.exe -i http://127.0.0.1/api/audit/events
```

El resultado esperado para ambas solicitudes es `401 Unauthorized`, debido a que no se proporciona un token de autenticación.

### Resultados esperados

| Petición | Estado HTTP |
|---|---|
| Health del Gateway | 200 |
| Escenarios sin token | 401 |
| Auditoría sin token | 401 |
| Consulta de auditoría con ADMIN | 200 |
| Consulta de auditoría con CLIENTE | 403 |
| Modificación externa de auditoría | 403 |

### Pruebas de integración con Bruno

Las pruebas funcionales completas se realizan utilizando la colección ubicada en:

```text
bruno/ticketgo/
```

La colección contiene 93 solicitudes organizadas en 12 módulos:

| Módulo | Solicitudes |
|---|---:|
| 01 Preparacion | 7 |
| 02 Gateway | 5 |
| 03 Auditoria | 8 |
| 04 Auth | 15 |
| 05 Escenarios y localidades | 7 |
| 06 Eventos y precios | 8 |
| 07 Compras y boletas | 7 |
| 08 Validacion de boletas | 7 |
| 09 Reportes | 7 |
| 10 Cancelacion del evento | 5 |
| 11 Historial de auditoria | 2 |
| 12 Cobertura de rutas | 15 |
| Total | 93 |

Para ejecutar las pruebas:

1. Abrir Bruno.
2. Abrir la colección `bruno/ticketgo`.
3. Seleccionar el entorno `minikube`.
4. Configurar las credenciales correspondientes.
5. Verificar que la variable `baseUrl` apunte a la dirección del Ingress.
6. Ejecutar los módulos en orden, desde el 01 hasta el 12.
7. Revisar los resultados de las solicitudes y sus assertions.

La colección utiliza variables generadas durante la ejecución para relacionar usuarios, escenarios, localidades, eventos, compras, boletas y validaciones.

```powershell
docker build -t ticketgo-service:1.0.0 ./services/ticketgo-service
minikube image rm docker.io/library/ticketgo-service:1.0.0
minikube image load ticketgo-service:1.0.0
kubectl rollout restart deployment/ticketgo-service -n ticketgo
kubectl rollout status deployment/ticketgo-service -n ticketgo
Los módulos deben ejecutarse en orden para garantizar que las solicitudes dispongan de los datos necesarios.

Consultar la documentación completa de Bruno en:

[Documentación de las pruebas de integración](../bruno/ticketgo/README.md)

## 16. Swagger

Para consultar la documentación de los servicios, ejecuta cada comando en una terminal independiente:

```bash
kubectl port-forward svc/ticketgo-service 3002:3000 -n ticketgo
kubectl port-forward svc/auth-service 3001:3001 -n ticketgo
kubectl port-forward svc/audit-service 3003:3003 -n ticketgo
```

Mantener la terminal abierta mientras se utiliza Swagger.

Abrir en el navegador:

```text
http://localhost:3002/docs
http://localhost:3001/api/auth/docs
http://localhost:3003/api/audit/docs
```

Swagger permite consultar los endpoints de los siguientes módulos:

- Escenarios.
- Localidades.
- Eventos.
- Precios.
- Compras.
- Boletas.
- Validaciones.
- Reportes.

También se puede verificar el Health Check de TicketGo:

```bash
curl http://localhost:3002/health
```

En Windows PowerShell:

```powershell
curl.exe http://localhost:3002/health
```

Respuesta esperada:

```json
{
  "status": "ok",
  "service": "ticketgo-service"
}
```

El port-forward se utiliza únicamente para desarrollo, documentación y diagnóstico. El acceso general al sistema debe realizarse mediante el Ingress y el Gateway.

## 17. Consultar logs

### Logs de los microservicios

```bash
kubectl logs deployment/auth-service -n ticketgo
kubectl logs deployment/ticketgo-service -n ticketgo
kubectl logs deployment/audit-service -n ticketgo
kubectl logs deployment/gateway -n ticketgo
```

### Logs de las bases de datos

```bash
kubectl logs deployment/auth-mysql -n ticketgo
kubectl logs deployment/ticketgo-mysql -n ticketgo
kubectl logs deployment/audit-mysql -n ticketgo
```

### Eventos del namespace

```bash
kubectl get events -n ticketgo --sort-by=.metadata.creationTimestamp
```

Para consultar los logs de TicketGo en tiempo real:

```bash
kubectl logs -f deployment/ticketgo-service -n ticketgo
```

## 18. Actualizar una imagen Docker

Construye y carga una etiqueta nueva cada vez que cambie el código. Kubernetes usará esa etiqueta en el nuevo pod. Ejemplo con TicketGo en PowerShell:

```powershell
$imagen = "ticketgo-service:local-$(Get-Date -Format yyyyMMddHHmmss)"
docker build -t $imagen ./services/ticketgo-service
minikube -p ticketgo image load $imagen
kubectl --context ticketgo -n ticketgo set image deployment/ticketgo-service "ticketgo-service=$imagen"
kubectl --context ticketgo -n ticketgo rollout status deployment/ticketgo-service
```

Verificar el estado del servicio:

```bash
kubectl get pods -n ticketgo
kubectl logs deployment/ticketgo-service -n ticketgo
```

Este procedimiento también se puede realizar con los demás microservicios y el Gateway utilizando sus respectivos nombres y rutas de construcción.

Si se modifican los manifiestos de Kubernetes, aplicar nuevamente los archivos correspondientes.

## 19. Solución de errores frecuentes

### ErrImageNeverPull

La imagen no se encuentra disponible dentro de Minikube y el despliegue utiliza `imagePullPolicy: Never`.

Para TicketGo:

```bash
minikube -p ticketgo image load ticketgo-service:latest
```

Para la base de datos de TicketGo:

```bash
docker pull mysql:8.4
minikube -p ticketgo image load mysql:8.4
```

Verificar que la imagen y su etiqueta coincidan con las definidas en el manifiesto.

### ImagePullBackOff

Kubernetes no puede descargar una imagen.

Verificar:

- La conexión a Internet.
- La disponibilidad de Docker Hub.
- El nombre y la etiqueta de la imagen.
- La disponibilidad de la imagen dentro de Minikube.

```bash
minikube -p ticketgo image ls
kubectl get pods -n ticketgo
```

### CrashLoopBackOff

El contenedor presenta errores durante su ejecución o falla una comprobación de salud.

Revisar:

```bash
kubectl logs deployment/ticketgo-service -n ticketgo
kubectl logs deployment/ticketgo-service -n ticketgo --previous
kubectl describe pod -n ticketgo -l app=ticketgo-service
```

Verificar las variables de entorno, las credenciales, las migraciones y la conexión con la base de datos.

### CreateContainerConfigError

El contenedor no puede iniciar debido a problemas en su configuración.

Verificar que los Secrets y ConfigMaps requeridos existan:

```bash
kubectl get secrets -n ticketgo
kubectl get configmaps -n ticketgo
kubectl get pods -n ticketgo
```

Comprobar que los nombres y las claves coincidan con los definidos en los manifiestos.

### Error de conexión con MySQL

Verificar que la base de datos esté ejecutándose y que las credenciales de los Secrets coincidan con las utilizadas al inicializar MySQL.

```bash
kubectl get pods -n ticketgo
kubectl get svc -n ticketgo
kubectl get pvc -n ticketgo
```

Modificar un Secret no cambia automáticamente las contraseñas de una base de datos que ya fue inicializada.

Si aparece el error `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` en Audit, revisar la variable `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` del ConfigMap correspondiente.

### Problemas con las comprobaciones de salud

Verificar que cada comprobación utilice el puerto y protocolo correspondiente.

MySQL utiliza conexiones TCP en el puerto 3306. TicketGo, Auth y Audit utilizan el endpoint HTTP `/health` en sus puertos 3000, 3001 y 3003. El Gateway utiliza `/actuator/health/readiness` y `/actuator/health/liveness`.

### Error 503

El Gateway o el Ingress no pueden acceder al servicio correspondiente.

Verificar:

```bash
kubectl get pods -n ticketgo
kubectl get svc -n ticketgo
kubectl get endpoints -n ticketgo
kubectl logs deployment/gateway -n ticketgo
```

Comprobar que los microservicios estén disponibles y que las rutas internas del Gateway sean correctas.

### Error de conexión externa

Verificar el estado del Ingress y de Minikube:

```bash
kubectl get ingress -n ticketgo
minikube -p ticketgo status
```

Comprobar que el túnel se encuentre activo:

```bash
minikube -p ticketgo tunnel
```

Mantener la terminal del túnel abierta durante las pruebas.

## 20. Detener el entorno

Para detener Minikube sin eliminar los recursos ni los datos:

```bash
minikube stop -p ticketgo
```

Para iniciar nuevamente:

```bash
minikube start -p ticketgo
kubectl config use-context ticketgo
```

Verificar:

```bash
kubectl get pods -n ticketgo
```

Si se necesita acceder nuevamente mediante el Ingress, iniciar el túnel en una terminal independiente:

```bash
minikube -p ticketgo tunnel
```

No es necesario eliminar el clúster cada vez que se termina de trabajar.

El comando `minikube delete -p ticketgo` elimina el clúster y puede ocasionar la pérdida de los datos almacenados localmente.

## 21. Seguridad y buenas prácticas

- No subir contraseñas ni tokens al repositorio.
- Utilizar Secrets para información confidencial.
- Utilizar ConfigMaps para las variables de configuración.
- Utilizar claves diferentes para JWT y Auditoría.
- Mantener las bases de datos independientes.
- Conservar los datos mediante volúmenes persistentes.
- Utilizar el Ingress y el Gateway como punto de acceso externo.
- Evitar exponer directamente las bases de datos.
- Validar los tokens JWT y los permisos según el rol del usuario.
- Mantener las etiquetas de las imágenes consistentes con los manifiestos.
- Verificar los logs y las comprobaciones de salud después de cada despliegue.
- Utilizar migraciones para administrar la estructura de la base de datos de TicketGo.
- Realizar las pruebas de integración antes de publicar una nueva versión.
- Evitar eliminar los volúmenes persistentes innecesariamente.
- Mantener actualizada la documentación del proyecto.

## 22. Estado de validación

Validación local del 7 de diciembre de 2026 en el perfil `ticketgo`.

| Componente | Compilación | Pruebas aprobadas | Cobertura de líneas de Jest |
|---|---|---:|---:|
| TicketGo | Correcta | 77 | 83,39 % |
| Auth | Correcta | 12 | 17,20 % |
| Audit | Correcta | 4 | 19,12 % |
| Gateway | Paquete Maven correcto | 20 | Sin medición |

- Los siete pods quedaron `1/1 Running`, los tres PVC quedaron `Bound` y los servicios fueron `ClusterIP`. El Gateway respondió HTTP 200 a través del Ingress.
- Las tres aplicaciones NestJS respondieron HTTP 200 en `/health` y en sus endpoints JSON de OpenAPI. Las tres bases registraron sus migraciones. MySQL confirmó precisión de tres decimales para las fechas de eventos.
- Bruno aprobó las 93 solicitudes y las 336 comprobaciones. La primera corrida, con la imagen anterior de TicketGo y los filtros incompletos de Bruno, había aprobado 56 de 78 solicitudes.
- La prueba de concurrencia por Ingress obtuvo una compra aceptada y una rechazada en cada escenario. Con un cupo y dos clientes, se vendió una sola boleta. Con dos compras simultáneas de cuatro boletas del mismo cliente, el límite acumulado rechazó la segunda.
- La consulta de Auditoría confirmó los cambios `CREATE`, `UPDATE` y `DELETE` de un mismo precio, con sus estados anterior y posterior.
