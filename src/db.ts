import mongoose from 'mongoose';
import { env } from './env';

let isConnected = false;

export async function connectDB() {
    if (isConnected) return;

    try {
        await mongoose.connect(env.MONGODB_URI);
        isConnected = true;
        console.log('✅ Conectado a MongoDB');
    } catch (error) {
        console.error('❌ Error conectando a MongoDB:', error);
        throw error;
    }
}