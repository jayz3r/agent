FROM node:24-bookworm-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm install -g pnpm@11.25.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && chown -R node:node .next
ENV NODE_ENV=production
USER node
CMD ["sh", "-c", "npm run db:migrate && node_modules/.bin/tsx scripts/bootstrap.ts && exec node_modules/.bin/next start -H 0.0.0.0 -p \"$PORT\""]
