import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { connectDB } from './db';
import { env } from './env';

import authRoutes from './routes/auth';
import appointmentsRoutes from './routes/appointments';
import servicesRoutes from './routes/services';
import staffRoutes from './routes/staff';

const app = new Hono();

app.use('*', logger());
app.use(
    '*',
    cors({
        //origin: env.FRONTEND_URL,
        origin: (origin) => origin,
        allowHeaders: ['Content-Type', 'Authorization'],
        allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
);

app.get('/', (c) => c.json({ status: 'ok', service: 'The Salon API' }));

app.route('/api/auth', authRoutes);
app.route('/api/appointments', appointmentsRoutes);
app.route('/api/services', servicesRoutes);
app.route('/api/staff', staffRoutes);

async function start() {
    await connectDB();
    serve({ fetch: app.fetch, port: env.PORT }, () => {
        console.log(`🚀 API corriendo en http://localhost:${env.PORT}`);
    });
}

start();