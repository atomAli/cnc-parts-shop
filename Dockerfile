# مسیر جایگزین وقتی پلتفرم پارس‌پک نسخهٔ Node موردنیاز (۲۰.۱۹+ / ۲۲) را
# ارائه نمی‌دهد. از این Dockerfile در سرویس «Docker Container» استفاده شود.
# نکته: `next build` این پروژه به دیتابیس وصل می‌شود، پس DATABASE_URL را
# در مرحلهٔ build (Build Args) ست کنید.

FROM node:24-bookworm-slim AS deps
WORKDIR /app
ENV PRISMA_SKIP_POSTINSTALL_GENERATE=1
COPY package.json package-lock.json ./
# نصب بدون اجرای اسکریپت‌ها (شامل better-sqlite3 و غیره) تا بیلد Docker سریع و بدون ابزار native انجام شود.
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund

FROM node:24-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    PRISMA_SKIP_POSTINSTALL_GENERATE=1
ARG DATABASE_URL
ENV DATABASE_URL=$DATABASE_URL
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# تولید کلاینت Prisma (اسکریپت postinstall معمولاً نادیده گرفته شد)
RUN npx prisma generate
RUN BUILD_STANDALONE=1 npm run build

FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    TZ=Asia/Tehran
COPY --from=builder /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh
USER node
EXPOSE 3000
CMD ["/usr/local/bin/entrypoint.sh"]
