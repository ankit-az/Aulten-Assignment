# Single-container image used for hosting the live demo (see render.yaml):
# the Express server also serves the built React app. For running locally,
# docker-compose.yml uses two containers instead (nginx client + API server).

# Stage 1: build the React app.
FROM node:24-alpine AS client
WORKDIR /client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: the API server, plus the built app as static files.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server/server.js ./
COPY server/src ./src
COPY --from=client /client/dist ./public
ENV CLIENT_DIR=/app/public

USER node

# Hosts such as Render set PORT themselves; 4000 is the default.
EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-4000}/api/health" > /dev/null || exit 1

CMD ["node", "server.js"]
