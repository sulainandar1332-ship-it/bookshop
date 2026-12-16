import cors from 'cors';
import express from 'express';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import { config } from './config.js';
import { adminCatalogRouter } from './routes/adminCatalogRoutes.js';
import { authRouter } from './routes/authRoutes.js';
import { catalogRouter } from './routes/catalogRoutes.js';
import { orderRouter } from './routes/orderRoutes.js';

export const app = express();

app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json());
app.use(session({
  name: 'papertrail.sid',
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: config.mongoUri, dbName: config.mongoDbName }),
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 7
  }
}));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api', catalogRouter);
app.use('/api', authRouter);
app.use('/api', adminCatalogRouter);
app.use('/api', orderRouter);

app.use((error, _request, response, _next) => {
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  response.status(status).json({ message: error.message || 'Unexpected server error.' });
});
