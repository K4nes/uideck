FROM mcr.microsoft.com/playwright:v1.66.1-noble

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY server.mjs ./

ENV NODE_ENV=production
ENV PORT=3100
ENV HOST=0.0.0.0

USER pwuser

EXPOSE 3100

CMD ["node", "server.mjs"]
