# --- Stage 1: Build ---
FROM node:20-slim AS builder

WORKDIR /app

# Копіюємо весь код
COPY . .

# Встановлюємо dev-залежності
RUN npm install

# Встановлюємо ncc глобально
RUN npm install -g @vercel/ncc


# Збираємо код у один бандл
RUN ncc build ./src/index.ts -o dist

# --- Stage 2: Runtime ---
FROM node:20-alpine

WORKDIR /app

# Копіюємо бандл з першого етапу
COPY --from=builder /app/dist /app/dist

