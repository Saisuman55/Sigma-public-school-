FROM node:20-alpine

RUN apk add --no-cache git curl bash

WORKDIR /app

# Clone youpi-pg/YouPI-PG (Node.js v20+ self-hosted UPI gateway)
RUN git clone --depth 1 https://github.com/youpi-pg/YouPI-PG.git . \
    && rm -rf .git

RUN npm ci --omit=dev || npm install --omit=dev

EXPOSE 7000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:7000/ || exit 1

CMD ["npm", "start"]
