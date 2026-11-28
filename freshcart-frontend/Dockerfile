# ==============================================================================
# FRESHCART FRONTEND - DOCKERFILE
# ==============================================================================
# Stage 1: Build React 19 + TypeScript + Vite Application
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . ./
# Build production bundle using Vite
RUN npm run build

# Stage 2: Serve via High-Performance Nginx Alpine
FROM nginx:alpine
WORKDIR /usr/share/nginx/html

# Clean default nginx website
RUN rm -rf ./*

# Copy production build artifacts
COPY --from=builder /app/dist ./

# Copy custom Nginx configuration with SPA fallback & API proxying
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

# Built-in healthcheck
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
