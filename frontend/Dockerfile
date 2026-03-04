FROM node:20-alpine AS build

WORKDIR /app
ARG VITE_API_URL=http://localhost:3001
ARG VITE_ENABLE_MORADOR_PORTAL=true
ARG VITE_ENABLE_MORADOR_MODULE=true

COPY package*.json ./
RUN npm ci

COPY . .
RUN printf "VITE_API_URL=%s\nVITE_ENABLE_MORADOR_PORTAL=%s\nVITE_ENABLE_MORADOR_MODULE=%s\n" \
  "${VITE_API_URL}" \
  "${VITE_ENABLE_MORADOR_PORTAL}" \
  "${VITE_ENABLE_MORADOR_MODULE}" > .env.production
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
