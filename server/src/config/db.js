import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 8000,
    family: 4,
  });
  console.log(`Connected to MongoDB (${mongoose.connection.name})`);
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
