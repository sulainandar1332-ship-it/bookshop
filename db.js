import mongoose from 'mongoose';
import { config } from './config.js';

export async function connectDatabase() {
  await mongoose.connect(config.mongoUri, { dbName: config.mongoDbName });
  console.log(`Connected to MongoDB database: ${config.mongoDbName}`);
}
