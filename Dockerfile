# syntax=docker/dockerfile:1

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
LABEL org.opencontainers.image.source="https://github.com/lyte/3words" \
      org.opencontainers.image.title="3WORDS" \
      org.opencontainers.image.description="Guess the Bible character, place, event or thing from three words."

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-seed-puzzles.sh /docker-entrypoint.d/40-seed-puzzles.sh
RUN chmod +x /docker-entrypoint.d/40-seed-puzzles.sh
COPY --from=build /app/dist /usr/share/nginx/html
RUN mkdir -p /seed && cp /usr/share/nginx/html/data/puzzles.json /seed/puzzles.json

EXPOSE 7777
