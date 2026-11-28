# FreshCart Logistics — CI/CD Pipeline & GitHub Actions Guide

Welcome to the continuous integration and delivery architecture documentation for **FreshCart Logistics**. This guide details the automated pipeline design, workflows, local verification commands, branch protection policies, and troubleshooting procedures.

---

## 1. Architecture & Pipeline Overview

FreshCart Logistics uses **GitHub Actions** for automated build validation, regression testing, linting, bundle analysis, and Docker image verification.

Because FreshCart Logistics is structured as a monorepo containing **six independent Spring Boot microservices** and **one React frontend**, the CI architecture leverages a parallel matrix execution model. Each backend service is tested in parallel in its own isolated runner environment alongside an ephemeral PostgreSQL test database.

```mermaid
flowchart TD
    subgraph Trigger["Git Event Trigger"]
        P[Push to main or feature/**]
        PR[Pull Request targeting main]
        WD[Manual workflow_dispatch]
    end

    Trigger --> CI[ci.yml Pipeline]
    Trigger --> DB[docker-build.yml Pipeline]

    subgraph CI["Continuous Integration (ci.yml)"]
        direction TB
        subgraph BackendMatrix["Backend Tests Matrix (Java 21 + Maven)"]
            DS["discovery-server"]
            AG["api-gateway"]
            US["user-service"]
            PS["product-service"]
            IS["inventory-service"]
            OS["order-service"]
        end
        subgraph PostgresService["Ephemeral Test DB"]
            PG[(PostgreSQL 17 Container)]
        end
        PostgresService -.-> US
        PostgresService -.-> PS
        PostgresService -.-> IS
        PostgresService -.-> OS

        subgraph FrontendJob["Frontend Validation (Node 22)"]
            F1["TypeScript Type Check (tsc -b)"]
            F2["Linting (oxlint)"]
            F3["Vite Production Build (dist/)"]
        end

        BackendMatrix --> CIStatus{"CI Status Gate"}
        FrontendJob --> CIStatus
    end

    subgraph DB["Docker Image Validation (docker-build.yml)"]
        direction TB
        CV["Validate compose syntax (docker compose config)"]
        subgraph DockerMatrix["Buildx Image Build (Push: false)"]
            B1["discovery-server:ci"]
            B2["api-gateway:ci"]
            B3["user-service:ci"]
            B4["product-service:ci"]
            B5["inventory-service:ci"]
            B6["order-service:ci"]
            B7["frontend:ci"]
        end
        CV --> DockerMatrix
        DockerMatrix --> DockerStatus{"Docker Status Gate"}
    end
```

---

## 2. GitHub Actions Workflows

The CI pipeline consists of two primary workflow files located in `.github/workflows/`:

### A. `.github/workflows/ci.yml` (Main CI Pipeline)
- **Triggers**:
  - `push` to `main` and `feature/**` branches.
  - `pull_request` targeting `main`.
  - `workflow_dispatch` (manual one-click trigger).
- **Concurrency**:
  - `group: ${{ github.workflow }}-${{ github.ref }}` with `cancel-in-progress: true` to prevent resource waste on superseded commits.
- **Permissions**:
  - Restricted to `contents: read` following the principle of least privilege.
- **Jobs**:
  1. `backend-tests` (Matrix: 6 services):
     - Sets up Eclipse Temurin JDK 21.
     - Caches Maven repository (`~/.m2/repository`).
     - Spins up an ephemeral `postgres:17-alpine` service container with test-only credentials (`test_user`/`test_password`).
     - Executes `./mvnw clean test package -B` for the targeted service.
     - Saves surefire XML test reports as pipeline artifacts on failure.
  2. `frontend-validation`:
     - Sets up Node.js 22 with npm cache.
     - Runs `npm ci` for clean, deterministic dependency installation.
     - Runs `npx tsc -b` for strict type checking without emitting files.
     - Runs `npm run lint` (`oxlint`).
     - Runs `npm run build` and uploads production bundle statistics.
  3. `ci-status`:
     - Acts as an aggregator gate required by GitHub Branch Protection rules.
     - Fails if any backend service test fails or if the frontend build fails.

### B. `.github/workflows/docker-build.yml` (Container Validation)
- **Triggers**:
  - `push` to `main` and `feature/**` branches.
  - `pull_request` targeting `main`.
  - `workflow_dispatch`.
- **Jobs**:
  1. `compose-validate`:
     - Verifies `docker-compose.yml` syntax using `docker compose config`.
  2. `docker-image-build` (Matrix: 7 images):
     - Sets up Docker Buildx.
     - Builds all 6 backend services and the frontend Nginx image with `push: false`.
     - Uses GitHub Actions cache (`type=gha`) for multi-stage layer caching, speeding up incremental builds.
  3. `docker-status`:
     - Aggregator gate confirming all 7 application container images build cleanly.

---

## 3. Database Isolation Strategy in CI

A critical design requirement of FreshCart Logistics is that **CI runs must never connect to or affect development/production databases**.

| Metric | Local Development | GitHub Actions CI |
|---|---|---|
| **Host** | Host machine / `freshcart-postgres` container | Ephemeral GitHub Runner container |
| **Port** | 5432 (mapped to localhost) | Dynamic runner port mapped to 5432 |
| **Databases** | `freshcart_user_db`, `freshcart_product_db`, etc. | `freshcart_test_db` |
| **Username** | `postgres` | `test_user` |
| **Password** | Stored in local `.env` | `test_password` (ephemeral) |
| **Lifecycle** | Persistent volume `postgres-data` | Disposed immediately when job finishes |

---

## 4. Local Execution & Reproduction Commands

Developers can run the exact verification checks performed by GitHub Actions on their local machines prior to pushing code:

### Backend Tests (All Services)
```bash
# Discovery Server
./mvnw clean test -f discovery-server/pom.xml

# API Gateway
./mvnw clean test -f api-gateway/pom.xml

# User Service
./mvnw clean test -f user-service/pom.xml

# Product Service
./mvnw clean test -f product-service/pom.xml

# Inventory Service
./mvnw clean test -f inventory-service/pom.xml

# Order Service
./mvnw clean test -f order-service/pom.xml
```

### Frontend Checks
```bash
cd frontend

# Install clean dependencies
npm ci

# Type checking
npx tsc -b

# Linting
npm run lint

# Production build
npm run build
```

### Docker Compose Validation
```bash
# Verify syntax and variable resolution
docker compose config --quiet
```

---

## 5. GitHub Branch Protection Setup

To enforce the CI pipeline before code can be merged into `main`, configure GitHub Branch Protection as follows:

1. Navigate to **Settings > Branches** in your GitHub repository.
2. Click **Add rule** or edit the rule for `main`.
3. Check **Require a pull request before merging**.
4. Check **Require status checks to pass before merging**.
5. Check **Require branches to be up to date before merging**.
6. Search for and select the following status check gates:
   - `Continuous Integration Status Gate` (from `ci.yml`)
   - `Docker Validation Status Gate` (from `docker-build.yml`)
7. Click **Save changes**.

---

## 6. Troubleshooting CI Failures

| Failure Symptom | Likely Cause | Resolution |
|---|---|---|
| `backend-tests` fails with `Connection refused` | Spring Boot context load failed to reach PostgreSQL container | Ensure `SPRING_DATASOURCE_URL` points to `localhost:5432/freshcart_test_db` in the CI runner environment. |
| `frontend-validation` fails on `tsc -b` | Unresolved TypeScript types or missing interfaces | Run `npx tsc -b` locally in `frontend/` to view exact compiler line numbers and repair definitions. |
| `docker-image-build` fails on backend build | Missing or corrupted Maven wrapper or dependencies | Ensure `./mvnw` has execution permissions and Dockerfile uses multi-stage build caching. |
| `compose-validate` fails with missing variables | Undefined environment variable in `docker-compose.yml` | Ensure required variables have defaults (`${VAR:-default}`) in compose file. |
