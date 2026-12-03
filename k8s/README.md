# Despliegue en Kubernetes (minikube)

Estos manifiestos despliegan el **API Gateway**, el **microservicio de Auditoría** y la base de datos de Auditoría en el namespace `ticketgo`. Todo el tráfico externo entra por un único Ingress que apunta al Gateway; los demás servicios son `ClusterIP`.

```
Cliente -> Ingress (nginx) -> Gateway (8080) -> auth-service:3001
                                             -> ticketgo-service:3000
                                             -> audit-service:3003 -> audit-mysql:3306
```

> Auth y TicketGo se despliegan con sus propios manifiestos. Mientras no estén desplegados, el Gateway responde `503` en `/api/auth/**` y `/api/ticketgo/**`; es el comportamiento esperado.

## Requisitos

- Docker Desktop abierto (estado "Engine running")
- `minikube` y `kubectl` (`winget install Kubernetes.minikube Kubernetes.kubectl`)

Los comandos son de PowerShell y se ejecutan desde la raíz del repositorio. Si una terminal no reconoce `minikube` o `kubectl` tras instalarlos, ciérrala y ábrela de nuevo.

## 1. Crear el cluster

```powershell
minikube start --driver=docker
minikube addons enable ingress
```

## 2. Construir las imágenes y cargarlas en minikube

`minikube docker-env` no funciona con el runtime por defecto en Windows, así que se construye con el Docker local y se carga la imagen en el cluster. Los manifiestos usan `imagePullPolicy: Never`.

```powershell
docker build -t gateway:latest .\gateway
docker build -t audit-service:latest .\services\audit-service
minikube image load gateway:latest
minikube image load audit-service:latest
```

Si se reconstruye una imagen con el mismo tag, se elimina antes la anterior:

```powershell
minikube image rm docker.io/library/audit-service:latest
minikube image load audit-service:latest
kubectl rollout restart deployment/audit-service -n ticketgo
```

## 3. Crear los secretos

Los archivos reales están ignorados por git. Se copian desde las plantillas y se reemplazan los `CAMBIAR`:

```powershell
Copy-Item k8s\secrets\shared-secret.example.yaml k8s\secrets\shared-secret.yaml
Copy-Item k8s\secrets\audit-db-secret.example.yaml k8s\secrets\audit-db-secret.yaml
```

| Secreto | Clave | Requisito |
|---|---|---|
| `shared-secret` | `jwt-secret` | Mínimo 32 caracteres. Debe ser el mismo que usa Auth para firmar. |
| `shared-secret` | `audit-ingest-key` | Mínimo 32 caracteres, distinta de `jwt-secret`. La usan Gateway y TicketGo para enviar eventos. |
| `audit-db-secret` | `mysql-root-password`, `mysql-password` | Sin restricción. |
| `audit-db-secret` | `mysql-username` | `audit_user` |

Para generar un valor aleatorio:

```powershell
-join ((48..57 + 65..90 + 97..122) | Get-Random -Count 40 | ForEach-Object { [char]$_ })
```

## 4. Aplicar los manifiestos

```powershell
kubectl apply -f k8s\namespace.yaml
kubectl apply -f k8s\secrets\shared-secret.yaml
kubectl apply -f k8s\secrets\audit-db-secret.yaml
kubectl apply -f k8s\configmaps
kubectl apply -f k8s\mysql
kubectl apply -f k8s\apps
kubectl apply -f k8s\ingress
kubectl get pods -n ticketgo -w
```

Esperar a que `audit-mysql`, `audit-service` y `gateway` estén en `1/1 Running`. Es normal que `audit-service` se reinicie una o dos veces mientras MySQL arranca.

## 5. Probar

Abrir el túnel en una terminal aparte y dejarla abierta:

```powershell
minikube tunnel
```

```powershell
curl.exe -i http://127.0.0.1/actuator/health          # 200 {"status":"UP"}
curl.exe -i http://127.0.0.1/api/audit/events         # 401 sin token
```

Para probar Auditoría con un token, se firma un JWT con el `jwt-secret` del cluster. También se puede usar la colección de Bruno en `bruno/ticketgo` (entorno `minikube`).

Resultados esperados con token:

| Petición | Resultado |
|---|---|
| `GET /api/audit/events` con rol `ADMIN` | `200` con los eventos registrados |
| `GET /api/audit/events` con rol `CLIENTE` | `403` (lo rechaza Auditoría) |
| `POST`, `PUT` o `DELETE` a `/api/audit/**` | `403` "La auditoría es de solo lectura" (lo rechaza el Gateway) |

## Problemas conocidos

- **`audit-service` en `CrashLoopBackOff` con `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`:** MySQL 8.4 usa `caching_sha2_password` y `mysql2` no permite pedir la clave pública sin TLS. El ConfigMap `audit-config` activa `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` (tráfico interno del cluster).
- **`ErrImageNeverPull`:** la imagen no está cargada en minikube. Repetir el paso 2 y comprobar con `minikube image ls`.
- **`curl` sin respuesta:** `minikube tunnel` no está en ejecución.
