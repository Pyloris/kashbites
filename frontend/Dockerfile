FROM node:20-alpine AS build

RUN apk add --no-cache ffmpeg

WORKDIR /app

COPY frontend/package*.json ./frontend/
WORKDIR /app/frontend
RUN npm install && ln -s /app/frontend/node_modules /app/node_modules

WORKDIR /app
COPY frontend ./frontend

WORKDIR /app/frontend
RUN npm run build && \
    for v in dist/assets/videos/*.mp4; do \
      [ -f "$v" ] || continue; \
      ffmpeg -y -i "$v" -c:v libx264 -crf 26 -preset medium -vf "scale='min(1280,iw)':-2" -movflags +faststart -an "${v%.mp4}.opt.mp4" && \
      mv "${v%.mp4}.opt.mp4" "$v" && \
      ffmpeg -y -i "$v" -ss 00:00:00.5 -vframes 1 -c:v libwebp -q:v 80 "${v%.mp4}-poster.webp"; \
    done

FROM nginx:alpine
COPY --from=build /app/frontend/dist /usr/share/nginx/html
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
