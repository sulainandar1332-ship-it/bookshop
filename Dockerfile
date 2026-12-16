FROM node:22-slim

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5000 5173

CMD ["npx", "concurrently", "-n", "server,client", "-c", "blue,green", "node server/src/index.js", "vite --config client/vite.config.js --host"]