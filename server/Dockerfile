FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=production

# Dependencies first: this layer stays cached until package*.json change.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server.js ./
COPY src ./src

# Run as the unprivileged user that ships with the official Node image.
USER node

EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-4000}/api/health" > /dev/null || exit 1

CMD ["node", "server.js"]
