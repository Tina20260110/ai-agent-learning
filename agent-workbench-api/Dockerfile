
# Stage 1: Builder
FROM public.ecr.aws/docker/library/node:24-bookworm-slim AS builder

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

# 先安装依赖，利用 Docker 构建缓存
COPY package.json package-lock.json ./
RUN npm ci

# .dockerignore 会排除 .env、node_modules 等文件
COPY . .

# Prisma 7：生成 TypeScript Client
# 使用非真实的占位连接串，不在构建镜像时连接数据库
RUN DATABASE_URL=postgresql://placeholder:placeholder@localhost:5432/placeholder \
    npx prisma generate

# 编译 NestJS 和生成的 Prisma Client
RUN npm run build

# 检查编译产物
RUN test -f dist/main.js \
    && test -f dist/generated/prisma/client.js

# 移除开发依赖，只保留生产依赖
RUN npm prune --omit=dev


# Stage 2: Runner
FROM public.ecr.aws/docker/library/node:24-bookworm-slim AS runner

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production

# 只复制运行所需文件
COPY --from=builder --chown=node:node /app/package.json ./package.json
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist

# 不以 root 身份运行应用
USER node

EXPOSE 3000

CMD ["node", "dist/main.js"]
