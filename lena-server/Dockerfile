FROM node:22-alpine AS frontend
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
ARG VITE_NEON_AUTH_URL
ARG VITE_LENA_API_URL=
ENV VITE_NEON_AUTH_URL=${VITE_NEON_AUTH_URL}
ENV VITE_LENA_API_URL=${VITE_LENA_API_URL}
RUN npm run build

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app
COPY lena-server/package.json ./package.json
RUN npm install --omit=dev
COPY lena-server/server.js ./server.js
COPY --from=frontend /app/dist ./dist
EXPOSE 3000
CMD ["node", "server.js"]
