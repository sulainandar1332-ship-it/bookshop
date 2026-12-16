import 'dotenv/config';

const required = ['MONGODB_URI', 'SESSION_SECRET'];

for (const name of required) {
  if (!process.env[name]) {
    throw new Error(`${name} is required. Copy .env.example to .env and fill it in.`);
  }
}

export const config = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI,
  mongoDbName: process.env.MONGODB_DB_NAME || 'bookstore',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  sessionSecret: process.env.SESSION_SECRET
};
