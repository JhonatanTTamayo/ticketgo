
# Despliegue de TicketGo en Kubernetes

TicketGo utiliza Kubernetes mediante Minikube para desplegar el API Gateway, los tres microservicios y sus respectivas bases de datos MySQL.

Todos los componentes se encuentran en el namespace `ticketgo`.

## Arquitectura

```text
Cliente
   |
Ingress (NGINX)
   |
Gateway (8080)
   |
   |-- auth-service (3001) -----> auth-mysql (3306)
   |-- ticketgo-service (3000) -> ticketgo-mysql (3306)
   |-- audit-service (3003) ----> audit-mysql (3306)
```

El Gateway es el único punto de acceso externo. Los demás servicios utilizan ClusterIP.

## Estructura

```text
k8s/
├── apps/
├── configmaps/
├── ingress/
├── mysql/
├── secrets/
├── namespace.yaml
└── README.md
```

## Requisitos

- Docker Desktop en ejecución.
- Minikube.
- Kubectl.
- Bruno para las pruebas de integración.

Todos los comandos se ejecutan desde la raíz del repositorio utilizando PowerShell.

## 1. Iniciar Minikube

```powershell
minikube start --driver=docker
minikube addons enable ingress
kubectl config current-context
```

## 2. Construir las imágenes

```powershell
docker build -t gateway:latest ./gateway
docker build -t auth-service:latest ./services/auth-service
docker build -t audit-service:latest ./services/audit-service
docker build -t ticketgo-service:latest ./services/ticketgo-service
```

## 3. Cargar las imágenes en Minikube

```powershell
minikube image load gateway:latest
minikube image load auth-service:latest
minikube image load audit-service:latest
minikube image load ticketgo-service:latest
docker pull mysql:8.4
minikube image load mysql:8.4
```

Las imágenes de las aplicaciones se cargan localmente porque utilizan `imagePullPolicy: Never`.

Auth y Auditoría utilizan MySQL 8.4.6. TicketGo utiliza MySQL 8.4.

## 4. Configurar los Secrets

Crear los archivos de configuración a partir de las plantillas:

```powershell
Copy-Item k8s/secrets/shared-secret.example.yaml k8s/secrets/shared-secret.yaml
Copy-Item k8s/secrets/auth-db-secret.example.yaml k8s/secrets/auth-db-secret.yaml
Copy-Item k8s/secrets/auth-admin-secret.example.yaml k8s/secrets/auth-admin-secret.yaml
Copy-Item k8s/secrets/audit-db-secret.example.yaml k8s/secrets/audit-db-secret.yaml
Copy-Item k8s/secrets/ticketgo-db-secret.example.yaml k8s/secrets/ticketgo-db-secret.yaml
```

Reemplazar los valores de ejemplo por credenciales reales antes del despliegue.

| Clave | Requisito |
|---|---|
| jwt-secret | Mínimo 32 caracteres |
| audit-ingest-key | Mínimo 32 caracteres y diferente del JWT |
| admin-password | Mínimo 8 caracteres |
| mysql-root-password | Contraseña segura |
| mysql-password | Contraseña segura |

Para generar una clave aleatoria:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
[Convert]::ToBase64String($bytes)
$rng.Dispose()
```

Los archivos con credenciales reales no deben subirse al repositorio.

## 5. Desplegar en Kubernetes

Crear el namespace:

```powershell
kubectl apply -f k8s/namespace.yaml
```

Aplicar los Secrets:

```powershell
kubectl apply -f k8s/secrets/shared-secret.yaml
kubectl apply -f k8s/secrets/auth-db-secret.yaml
kubectl apply -f k8s/secrets/auth-admin-secret.yaml
kubectl apply -f k8s/secrets/audit-db-secret.yaml
kubectl apply -f k8s/secrets/ticketgo-db-secret.yaml
```

Aplicar los demás manifiestos:

```powershell
kubectl apply -f k8s/configmaps
kubectl apply -f k8s/mysql
kubectl apply -f k8s/apps
kubectl apply -f k8s/ingress
```

## 6. Verificar el despliegue

```powershell
kubectl get pods -n ticketgo
kubectl get services -n ticketgo
kubectl get deployments -n ticketgo
kubectl get pvc -n ticketgo
kubectl get ingress -n ticketgo
```

Los siete pods deben alcanzar el estado `1/1 Running`.

| Componente | Puerto |
|---|---|
| Gateway | 8080 |
| Auth Service | 3001 |
| TicketGo Service | 3000 |
| Audit Service | 3003 |
| Auth MySQL | 3306 |
| TicketGo MySQL | 3306 |
| Audit MySQL | 3306 |

## 7. Acceder a la aplicación

Abrir una terminal independiente y ejecutar:

```powershell
minikube tunnel
```

Mantener la terminal abierta durante las pruebas.

La URL base esperada en Windows es:

```text
http://127.0.0.1
```

## 8. Pruebas

Verificar el estado del Gateway:

```powershell
curl.exe -i http://127.0.0.1/actuator/health
```

Verificar la protección de los endpoints:

```powershell
curl.exe -i http://127.0.0.1/api/audit/events
curl.exe -i http://127.0.0.1/api/ticketgo/escenarios
```

Resultados esperados:

| Petición | Estado HTTP |
|---|---|
| Health del Gateway | 200 |
| Auditoría sin token | 401 |
| Escenarios sin token | 401 |
| Consulta de auditoría con ADMIN | 200 |
| Consulta de auditoría con CLIENTE | 403 |
| Modificación de auditoría | 403 |

Para las pruebas de integración, abrir la colección ubicada en `bruno/ticketgo` y seleccionar el entorno `minikube`.

## 9. Bases de datos

Cada microservicio cuenta con su propia base de datos y almacenamiento persistente.

| Microservicio | Base de datos |
|---|---|
| Auth | auth_db |
| TicketGo | ticketgo_db |
| Auditoría | audit_db |

Auth y Auditoría utilizan la sincronización de TypeORM.

TicketGo utiliza migraciones que se ejecutan automáticamente al iniciar el servicio.

## 10. Actualizar un microservicio

Ejemplo para TicketGo:

```powershell
docker build -t ticketgo-service:latest ./services/ticketgo-service
minikube image rm docker.io/library/ticketgo-service:latest
minikube image load ticketgo-service:latest
kubectl rollout restart deployment/ticketgo-service -n ticketgo
kubectl rollout status deployment/ticketgo-service -n ticketgo
```

## 11. Consultar logs

```powershell
kubectl logs deployment/gateway -n ticketgo
kubectl logs deployment/auth-service -n ticketgo
kubectl logs deployment/ticketgo-service -n ticketgo
kubectl logs deployment/audit-service -n ticketgo
```

## 12. Solución de problemas

| Error | Solución |
|---|---|
| ErrImageNeverPull | Construir y cargar la imagen en Minikube |
| ImagePullBackOff | Revisar la imagen y la conexión a Internet |
| CrashLoopBackOff | Revisar logs y variables de entorno |
| CreateContainerConfigError | Verificar los Secrets y ConfigMaps |
| PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED | Revisar DB_ALLOW_PUBLIC_KEY_RETRIEVAL en audit-config |
| Error 503 | Verificar que el microservicio esté disponible |
| Error de conexión externa | Verificar Ingress y minikube tunnel |

## 13. Detener el entorno

```powershell
minikube stop
```
