import mongoose from 'mongoose';
import { env } from './env.config.js';
export const connectDB = () => mongoose.connect(env.mongoUrl);
