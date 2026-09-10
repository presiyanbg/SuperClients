FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

ENV NITRO_PRESET=node-server
RUN npm run build

FROM node:22-alpine

WORKDIR /app

COPY --from=build /app/.output ./

ENV PORT=3000
ENV NODE_ENV=production

EXPOSE 3000

CMD ["node", "server/index.mjs"]
