# مسیر جایگزین وقتی پلتفرم پارس‌پک نسخهٔ Node موردنیاز (۲۰.۱۹+ / ۲۲) را
# ارائه نمی‌دهد. روی پلتفرم Next.js پارس‌پک نیازی به این فایل نیست.
#
# ساخت:
#   docker build --build-arg DATABASE_URL="postgresql://..." -t shik .
# اجرا:
#   docker run -p 3000:3000 --env-file .env.production shik
#
# نکته: `next build` این پروژه به دیتابیس وصل می‌شود (خانه و وبلاگ در زمان
# بیلد ساخته می‌شوند)، پس DATABASE_URL باید در زمان build هم در دسترس باشد.

FROM node:24-bookworm-slim AS deps
WORKDIR /app
# تولید Prisma را به مرحلهٔ build موکول می‌کنیم تا لایهٔ نصب سریع بماند.
ENV PRISMA_SKIP_POSTINSTALL_GENERATE=1
COPY package.json package-lock.json ./
# وابستگی‌های dev فقط برای بیلد/ابزار لازم نیستند (مثل better-sqlite3 native).
RUN npm ci --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ARG DATABASE_URL
ENV DATABASE_URL=$DATABASE_URL
# پکیج‌های dev برای prisma generate و بیلد Next لازم‌اند.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --from=deps /app/node_modules ./node_modules
COPY . .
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
