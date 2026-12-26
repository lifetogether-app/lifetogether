FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/db/package.json packages/db/

FROM base AS build
RUN pnpm install --frozen-lockfile --filter "@lifetogether/api..."
COPY tsconfig.base.json ./
COPY packages/db/ packages/db/
COPY apps/api/ apps/api/
RUN pnpm --filter "@lifetogether/api..." build

FROM base
RUN pnpm install --frozen-lockfile --prod --filter "@lifetogether/api..."
COPY packages/db/migrations/ packages/db/migrations/
COPY --from=build /app/packages/db/dist/ packages/db/dist/
COPY --from=build /app/apps/api/dist/ apps/api/dist/

ENV NODE_ENV=production
USER node
EXPOSE 3000

CMD ["sh", "-c", "node packages/db/dist/migrate-cli.js && exec node apps/api/dist/index.js"]
