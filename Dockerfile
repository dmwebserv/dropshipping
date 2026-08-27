FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

# db.json lives here. Don't declare this a Docker VOLUME — Railway rejects
# that instruction outright; mount a persistent volume at this path through
# the host's own UI instead (Railway: Settings -> Volumes; Fly: see fly.toml).
RUN mkdir -p /app/data

ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
