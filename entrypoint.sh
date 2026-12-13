#!/bin/sh
set -e

# مقادیر اجباری را زودتر بررسی می‌کنیم تا خطا در اولین درخواست دیده نشود.
export DATABASE_URL="${DATABASE_URL:?DATABASE_URL is required (PostgreSQL)}"
export NEXTAUTH_URL="${NEXTAUTH_URL:?NEXTAUTH_URL is required}"
export NEXTAUTH_SECRET="${NEXTAUTH_SECRET:?NEXTAUTH_SECRET is required}"

# خروجی standalone؛ server.js روی HOSTNAME/PORT گوش می‌دهد.
exec node server.js
