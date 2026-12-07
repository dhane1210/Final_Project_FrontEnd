FROM node:22.22.1-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV VITE_API_BASE_URL=/api \
    VITE_CHAT_SERVER=/ \
    VITE_SIGNALING_SERVER=/ \
    VITE_CHAT_PATH=/chat/socket.io \
    VITE_SIGNALING_PATH=/signaling/socket.io
RUN npm run build

FROM nginx:1.30.8-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
