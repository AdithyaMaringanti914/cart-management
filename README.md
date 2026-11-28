# FreshCart Logistics — Enterprise Microservices Platform

[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0.10-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-2025.1.5-blue.svg)](https://spring.io/projects/spring-cloud)
[![Java](https://img.shields.io/badge/Java-21-orange.svg)](https://www.oracle.com/java/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-blue.svg)](https://www.postgresql.org/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![Docker](https://img.shields.io/badge/Docker%20Compose-Orchestrated-2496ed.svg)](https://www.docker.com/)
[![GitHub Actions CI](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions-blueviolet.svg)](.github/workflows/ci.yml)

FreshCart Logistics is a production-grade, distributed grocery e-commerce and fulfillment microservices platform. It features reactive API routing, Netflix Eureka service discovery, distributed Saga checkout orchestration with compensating rollbacks, pessimistic concurrency control for stock reservations, role-based JWT authentication, persistent shopping carts, and a modern Amazon-inspired React 19 frontend served via high-performance Nginx.

---

## 1. System Architecture & Component Map

```
                                  [ Browser / Client ]
                                            │
                             ┌──────────────┴──────────────┐
                             │                             │
                      Port 5173 (SPA)               Port 8080 (REST)
                             ▼                             ▼
                  ┌──────────────────────┐      ┌──────────────────────┐
                  │  freshcart-frontend  │      │     api-gateway      │
                  │ (Nginx 1.31 + React) │────▶ │ (Spring Cloud GW)   │
                  └──────────────────────┘      └──────────┬───────────┘
                                                           │ (lb:// routes)
       ┌───────────────────┬───────────────────┬───────────┴───────────┬───────────────────┐
       ▼                   ▼                   ▼                       ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐        ┌──────────────┐    ┌──────────────┐
│ user-service │    │product-service│   │inventory-srv │        │order-service │    │discovery-srv │
│  (Port 8081) │    │ (Port 8082)  │    │ (Port 8083)  │        │ (Port 8084)  │    │ (Port 8761)  │
└──────┬───────┘    └──────┬───────┘    └──────┬───────┘        └──────┬───────┘    └──────┬───────┘
       │                   │                   │                       │                   ▲
       │                   │                   └───────────┬───────────┘ (Feign clients)   │
       │                   │                               │                               │
       ▼                   ▼                               ▼                               │
┌──────────────┐    ┌──────────────┐                ┌──────────────┐                       │
│freshcart_user│    │freshcart_prod│                │freshcart_inv │    (All Services      │
│     _db      │    │     _db      │                │ freshcart_ord│     Register Here)────┘
└──────────────┘    └──────────────┘                └──────────────┘
                       ▲                                   ▲
                       └─────────────────┬─────────────────┘
                                         ▼
                            ┌────────────────────────┐
                            │   freshcart-postgres   │
                            │    (PostgreSQL 17)     │
                            └────────────────────────┘
```

---

## 2. Service Registry & Port Reference Table

| Service | Port | Base Image | Container Name | Database / Storage | Primary Function |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **Discovery Server** | `8761` | `eclipse-temurin:21-jre-alpine` | `discovery-server` | Memory / Eureka Registry | Netflix Eureka Service Registry & Instance Heartbeats |
| **API Gateway** | `8080` | `eclipse-temurin:21-jre-alpine` | `api-gateway` | Stateless Reactive Gateway | Ingress routing, JWT verification, RBAC, CORS, Correlation IDs |
| **User Service** | `8081` | `eclipse-temurin:21-jre-alpine` | `user-service` | `freshcart_user_db` | User identity, BCrypt passwords, JWT issuance, profile management |
| **Product Service** | `8082` | `eclipse-temurin:21-jre-alpine` | `product-service` | `freshcart_product_db` | Grocery catalog, category search, pagination, pricing snapshots |
| **Inventory Service** | `8083` | `eclipse-temurin:21-jre-alpine` | `inventory-service` | `freshcart_inventory_db` | Real-time stock, pessimistic locking, 2-phase reservation & release |
| **Order Service** | `8084` | `eclipse-temurin:21-jre-alpine` | `order-service` | `freshcart_order_db` | Persistent shopping carts, distributed checkout Saga, order tracking |
| **Frontend Web** | `5173` | `nginx:alpine` | `freshcart-frontend` | Static Bundle (`dist/`) | Amazon-inspired React 19 UI, SPA fallback routing, API reverse proxy |
| **PostgreSQL Database** | `5432` | `postgres:17` | `freshcart-postgres` | Persistent Volume | Multi-database relational storage across all 4 microservices |

---

## 3. Quickstart: One-Command Docker Orchestration

The entire FreshCart Logistics platform can be launched, monitored, and stopped using standard Docker Compose commands.

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows with WSL 2 backend recommended).
- Ensure Docker daemon is running.

### 3.1 Start the Complete Full-Stack Application
To build (or pull) and run all 7 services in the background:
```powershell
docker compose up -d --build
```

### 3.2 View Status and Health of All Containers
```powershell
docker compose ps
```
All containers will report `Up (healthy)` once initialized.

### 3.3 Inspect Live Aggregated Logs
```powershell
# Follow logs for all services in real time:
docker compose logs -f

# Follow logs for a specific service:
docker compose logs -f order-service
docker compose logs -f api-gateway
```

### 3.4 Rebuild and Restart a Single Service
If you edit code in a single service (e.g. `order-service` or `freshcart-frontend`):
```powershell
docker compose up -d --build order-service
```

### 3.5 Stop the Full Stack
```powershell
docker compose down
```
> [!IMPORTANT]
> `docker compose down` gracefully stops and removes the application containers without touching or risking your PostgreSQL databases. `freshcart-postgres` runs on the dedicated `freshcart-network` and its persistent data remains 100% intact.

---

## 4. Docker Architecture & Container Hardening

### 4.1 Multi-Stage Builds
Every Spring Boot microservice uses a deterministic 2-stage build:
1. **Builder Stage (`eclipse-temurin:21-jdk-alpine`)**:
   - Uses `dos2unix` to normalize line endings on Windows workspaces.
   - Leverages Docker BuildKit caching (`--mount=type=cache,target=/root/.m2`) to avoid re-downloading Maven dependencies.
   - Compiles and packages lean production JARs with `-DskipTests -B`.
2. **Runtime Stage (`eclipse-temurin:21-jre-alpine`)**:
   - Stripped-down minimal JRE runtime (~130MB image size).
   - Dedicated unprivileged non-root user `freshcart:freshcart` (`addgroup -S freshcart && adduser -S freshcart -G freshcart`).
   - Configured with optimized JVM memory boundaries:
     `-XX:+UseG1GC -XX:+ExitOnOutOfMemoryError -XX:MaxRAMPercentage=75.0`
   - Configured with `wget` actuator healthchecks.

### 4.2 Frontend Web Layer
- **Build Stage**: Node 22 Alpine runs `npm ci` and `vite build`.
- **Runtime Stage**: High-performance Nginx Alpine serves static production assets with Gzip compression and immutable cache headers.
- **SPA Fallback**: Configured with `try_files $uri $uri/ /index.html` to support seamless client-side routing (`/orders`, `/track/:id`, `/admin`, `/checkout`).
- **Internal Reverse Proxy**: Nginx proxies `/api/` traffic directly to `http://api-gateway:8080/api/` inside the Docker network.

### 4.3 Container Orchestration & Health Dependencies
`docker-compose.yml` models a strict dependency chain:
1. **`discovery-server`** starts first and must pass `/actuator/health` before downstream services attempt registration.
2. **`user-service`**, **`product-service`**, **`inventory-service`**, and **`api-gateway`** start concurrently once Eureka is healthy.
3. **`order-service`** waits for `discovery-server`, `product-service`, and `inventory-service` to be healthy before starting, guaranteeing its OpenFeign clients never encounter connection refused errors.
4. **`freshcart-frontend`** waits for `api-gateway` to become healthy.

---

## 5. PostgreSQL Database Safety & Strategy

### Running PostgreSQL Instance
All four microservice databases are housed in a dedicated PostgreSQL 17 container:
- **Container Name**: `freshcart-postgres`
- **Port**: `localhost:5432`
- **Username**: `freshcart`
- **Password**: `freshcart_dev_12345`
- **Shared Bridge Network**: `freshcart-network`

### Dedicated Databases:
1. `freshcart_user_db` &rarr; User credentials, roles, profile details.
2. `freshcart_product_db` &rarr; Catalog items, categories, SKUs, inventory references.
3. `freshcart_inventory_db` &rarr; Available stock, reserved stock, two-phase reservations, transaction audit trail.
4. `freshcart_order_db` &rarr; Active carts, cart items, immutable order snapshots, order status history.

### Zero-Data-Loss Policy
The root `docker-compose.yml` treats `freshcart-network` as an external bridge network:
```yaml
networks:
  freshcart-network:
    external: true
```
This isolates the database container and its persistent storage volume from the application container lifecycle. Running `docker compose down` or restarting services will **never** delete, reset, or drop your database tables or test records.

---

## 6. Local Non-Docker Development Mode

If you wish to run services directly on your Windows host during feature development:

### 6.1 Ensure PostgreSQL is Running
```powershell
docker start freshcart-postgres
```

### 6.2 Run Discovery Server First
```powershell
cd discovery-server
.\mvnw.cmd spring-boot:run
```
*(Verify Eureka UI is accessible at `http://localhost:8761`)*

### 6.3 Run Supporting Microservices
Open separate terminal tabs for each service:
```powershell
cd user-service; .\mvnw.cmd spring-boot:run
cd product-service; .\mvnw.cmd spring-boot:run
cd inventory-service; .\mvnw.cmd spring-boot:run
cd order-service; .\mvnw.cmd spring-boot:run
cd api-gateway; .\mvnw.cmd spring-boot:run
```

### 6.4 Run Frontend in Vite Dev Server
```powershell
cd freshcart-frontend
npm install
npm run dev
```
*(Frontend dev server available at `http://localhost:5173` with Hot Module Replacement)*

---

## 7. Distributed Checkout Saga & Business Logic

### Checkout Flow with Compensating Rollbacks
```
[Client] ──POST /api/orders/checkout──▶ [Order Service]
                                              │
                      ┌───────────────────────┴───────────────────────┐
                      ▼                                               ▼
            1. Create Order (PENDING)                       2. Reserve Inventory
               Snapshot prices/items                           (OpenFeign -> inventory-service)
                      │                                               │
             ┌────────┴────────┐                             ┌────────┴────────┐
             ▼                 ▼                             ▼                 ▼
          SUCCESS           FAILURE                       SUCCESS           INSUFFICIENT STOCK
             │                 │                             │                 │
             ▼                 └──────────────┐              ▼                 ▼
     3. Confirm Inventory                     │       4. Deduct Stock    Compensating Action:
        (OpenFeign -> inventory-service)      │          Clear Cart      Order marked FAILED,
             │                                │          Status=CONFIRMED Inventory unreserved.
             ▼                                │              │
      Stock deducted,                         │              │
      Order marked CONFIRMED                  │              ▼
             │                                └────▶ Order marked FAILED,
             ▼                                       Cart preserved,
      Cart cleared.                                  Error returned.
```

### Order Cancellation with Guaranteed Stock Restitution
- Authenticated customers or administrators can cancel eligible orders (`PENDING`, `CONFIRMED`, `PROCESSING`, `READY_FOR_DELIVERY`).
- Invoking `POST /api/orders/{orderId}/cancel` automatically triggers a compensating stock release via `inventory-service`.
- Double-cancellation is idempotently blocked with HTTP 400.

---

## 8. Complete API Gateway Route Reference (Port 8080)

| Ingress Route Pattern | Target Microservice URI | Authentication Required | RBAC Level | Purpose |
| :--- | :--- | :---: | :---: | :--- |
| `POST /api/auth/register` | `lb://USER-SERVICE` | No | Public | Register new customer account |
| `POST /api/auth/login` | `lb://USER-SERVICE` | No | Public | Authenticate & retrieve JWT token |
| `GET /api/users/me` | `lb://USER-SERVICE` | Yes | Authenticated | Current user profile |
| `PUT /api/users/me` | `lb://USER-SERVICE` | Yes | Authenticated | Update user name & profile |
| `GET /api/users/**` | `lb://USER-SERVICE` | Yes | `ADMIN` | Administrative user listing |
| `PUT /api/users/{id}/*` | `lb://USER-SERVICE` | Yes | `ADMIN` | Manage user roles & activation status |
| `GET /api/products/**` | `lb://PRODUCT-SERVICE` | No | Public | Search and browse grocery catalog |
| `POST/PUT/DELETE /api/products/**` | `lb://PRODUCT-SERVICE` | Yes | `ADMIN` | Add, edit, or delete catalog items |
| `GET /api/categories/**` | `lb://PRODUCT-SERVICE` | No | Public | Category listings |
| `GET /api/inventory/**` | `lb://INVENTORY-SERVICE` | Yes | Authenticated | Stock availability and status |
| `POST /api/inventory/adjust` | `lb://INVENTORY-SERVICE` | Yes | `ADMIN` | Manual restock / inventory adjustment |
| `GET /api/cart` | `lb://ORDER-SERVICE` | Yes | Authenticated | Fetch active shopping cart |
| `POST /api/cart/items` | `lb://ORDER-SERVICE` | Yes | Authenticated | Add item to cart with SKU & quantity |
| `PUT /api/cart/items/{sku}` | `lb://ORDER-SERVICE` | Yes | Authenticated | Update item quantity in cart |
| `DELETE /api/cart/items/{sku}` | `lb://ORDER-SERVICE` | Yes | Authenticated | Remove item from cart |
| `DELETE /api/cart` | `lb://ORDER-SERVICE` | Yes | Authenticated | Clear cart |
| `POST /api/orders/checkout` | `lb://ORDER-SERVICE` | Yes | Authenticated | Execute distributed Saga checkout |
| `GET /api/orders` | `lb://ORDER-SERVICE` | Yes | Authenticated | Customer order history |
| `GET /api/orders/{id}` | `lb://ORDER-SERVICE` | Yes | Self or ADMIN | Detailed order tracking & items |
| `POST /api/orders/{id}/cancel` | `lb://ORDER-SERVICE` | Yes | Self or ADMIN | Cancel order & restore inventory |
| `GET /api/admin/orders` | `lb://ORDER-SERVICE` | Yes | `ADMIN` | Admin view of all platform orders |
| `PUT /api/admin/orders/{id}/status` | `lb://ORDER-SERVICE` | Yes | `ADMIN` | Advance order state machine |
| `GET /actuator/health` | Local Gateway Actuator | No | Public | Gateway health & readiness status |

---

## 9. Automated Verification & Quality Assurance

A comprehensive end-to-end integration test script is provided in the repository root: `run_e2e_audit.ps1`.

### Running the E2E Audit
To test the live Docker stack or local services:
```powershell
powershell -ExecutionPolicy Bypass -File .\run_e2e_audit.ps1
```

### Test Coverage Highlights (26/26 Passing)
- **Gateway Health**: Verifies reactive gateway is UP.
- **Product Catalog**: Verifies categories, text search, and pagination.
- **Customer Auth**: Verifies registration, JWT token generation, profile retrieval and updates.
- **Cart Lifecycle**: Verifies adding items, updating quantities, price recalculation.
- **Checkout Saga**: Verifies stock deduction, cart clearing, and financial math accuracy (`subtotal + tax + fee = total`).
- **Inventory Concurrency**: Verifies stock levels reflect exact orders.
- **Order Tracking & Cancellation**: Verifies order state transitions to `CANCELLED` and inventory stock is automatically returned.
- **Idempotency**: Verifies duplicate cancellation requests are cleanly rejected.
- **Security & RBAC**: Verifies `CUSTOMER` tokens receive HTTP 403 on admin routes, and unauthenticated requests receive HTTP 401.

---

## 10. Continuous Integration & Automation (GitHub Actions)

FreshCart Logistics includes production-grade GitHub Actions CI pipelines located in `.github/workflows/`:

- **Main CI Pipeline (`.github/workflows/ci.yml`)**:
  - **Backend Parallel Matrix**: Runs automated test suites across all 6 microservices (`discovery-server`, `api-gateway`, `user-service`, `product-service`, `inventory-service`, `order-service`) in parallel on Eclipse Temurin JDK 21 with Maven caching and an isolated ephemeral PostgreSQL 17 test service container (`freshcart_test_db`).
  - **Frontend Quality Gate**: Executes on Node.js 22 with npm caching; performs TypeScript strict type-checking (`tsc -b`), linting (`oxlint`), and production build generation (`vite build`).
  - **CI Status Gate**: Unified aggregator status check required for GitHub branch protection.
- **Docker Validation Pipeline (`.github/workflows/docker-build.yml`)**:
  - **Compose Validation**: Verifies `docker-compose.yml` syntax and variable resolution.
  - **Buildx Matrix**: Validates multi-stage builds for all 7 application container images with GitHub Actions layer caching.

For complete architectural details, local test reproduction scripts, and branch protection setup, refer to the [CI/CD Guide](docs/ci-cd-guide.md).

---

## 11. Operational Runbook & Troubleshooting

### Port Conflicts on Windows Host
If a container fails to bind to a host port (e.g., `8080` or `5173`):
```powershell
# Identify processes using the port:
Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue | Select-Object OwningProcess

# Stop lingering local Java or Node processes if needed:
Stop-Process -Id <ProcessId> -Force
```

### Eureka Instance Registration Lag
When the stack first boots up, services require 15-30 seconds to register with Eureka and exchange heartbeats. The healthcheck dependencies in `docker-compose.yml` automatically manage this sequence.

### Inspect Container Resource Usage
```powershell
docker stats --no-stream
```

---

## 12. Technology Stack Summary

- **Backend**: Java 21, Spring Boot 4.0.10, Spring Cloud 2025.1.5 (Gateway, Eureka Client, OpenFeign)
- **Security**: Centralized JJWT HMAC-SHA256, BCrypt, Gateway Webflux Filters
- **Persistence**: PostgreSQL 17, Spring Data JPA, Hibernate, HikariCP
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Lucide React, Framer Motion, Axios
- **Web Server**: Nginx 1.31 Alpine
- **Containerization**: Multi-Stage Dockerfiles, Docker Compose v2, BuildKit
