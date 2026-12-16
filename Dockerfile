FROM node:24-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:24-bookworm-slim AS mcp
WORKDIR /app/mcp
COPY mcp/package*.json ./
RUN npm ci --omit=dev
COPY mcp/src/ ./src/

FROM node:24-bookworm-slim AS backend
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci
COPY mcp/src/http.d.mts /app/mcp/src/http.d.mts
COPY backend/ ./
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
ENV NODE_ENV=production PORT=3410 HOST=0.0.0.0 DATA_DIR=/data FRONTEND_DIR=/app/frontend
WORKDIR /app/backend
COPY --from=backend /app/backend/node_modules ./node_modules
COPY LICENSE /app/LICENSE
COPY --from=backend /app/backend/dist ./dist
COPY --from=mcp /app/mcp /app/mcp
COPY --from=frontend /app/frontend/dist /app/frontend
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 3410
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "--env-file-if-exists=/data/.env", "dist/main.js"]
