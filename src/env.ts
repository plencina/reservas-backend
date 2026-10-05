import { z } from 'zod';
import 'dotenv/config';

const envSchema = z.object({
    MONGODB_URI: z.string().url(),
    JWT_SECRET: z.string().min(32),
    ENCRYPTION_SECRET: z.string().min(32),
    PORT: z.coerce.number().default(3001),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    FRONTEND_URL: z.string().url().default('http://localhost:5173'),
    ADMINUSER: z.string(),
    ADMINPASSWORD: z.string()
});

export const env = envSchema.parse(process.env);