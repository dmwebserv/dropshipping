FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

# db.json lives here — mount a volume at this path on any host that supports
# one (Fly.io, Railway) so orders survive restarts/redeploys.
RUN mkdir -p /app/data
VOLUME /app/data

ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
