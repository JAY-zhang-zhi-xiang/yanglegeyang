# 零第三方依赖，只需要 Node 24+
FROM node:24-alpine

WORKDIR /app

# 零依赖：没有 npm install 步骤
COPY package.json ./
COPY server ./server
COPY web ./web
COPY admin ./admin
COPY shared ./shared
COPY scripts ./scripts

ENV NODE_ENV=production \
    PORT=8787 \
    HOST=0.0.0.0 \
    DATA_DIR=/data

RUN mkdir -p /data
VOLUME ["/data"]
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=4s --start-period=8s \
  CMD wget -qO- http://127.0.0.1:8787/api/healthz || exit 1

CMD ["node", "server/index.js"]
