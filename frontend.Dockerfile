FROM node:20-slim AS builder

WORKDIR /app

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./
RUN npm run build

FROM nginx:stable-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
# Default nginx config is usually fine, but you might need a custom one for SPA routing
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
