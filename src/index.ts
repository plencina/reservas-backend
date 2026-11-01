import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { connectDB } from './db';
import { env } from './env';
import { Env } from './types'

import authRoutes from './routes/auth';
import appointmentsRoutes from './routes/appointments';
import servicesRoutes from './routes/services';
import staffRoutes from './routes/staff';
import ConfigRoutes from './routes/config'
import ServiceStats from './routes/stats'

const app = new Hono<Env>();

app.use('*', logger());
app.use(
    '*',
    cors({
        //origin: env.FRONTEND_URL,
        origin: (origin) => origin,
        allowHeaders: ['Content-Type', 'Authorization', 'X-Client-ID'],
        allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
);

app.use('*', async (c, next) => {
    const clientId = c.req.header()['x-client-id']
    if (!clientId) return c.json({ error: 'Error obteniendo el identificador de cliente' }, 400)
    c.set('clientId', clientId)
    await next()
})

app.get('/', (c) => c.json({ status: 'ok', service: 'The Salon API', time: Date.now() }));

app.route('/api/auth', authRoutes);
app.route('/api/appointments', appointmentsRoutes);
app.route('/api/services', servicesRoutes);
app.route('/api/staff', staffRoutes);
app.route('/api/config', ConfigRoutes)
app.route('/api/servicestats', ServiceStats)

async function start() {
    await connectDB();
    serve({ fetch: app.fetch, port: env.PORT }, () => {
        console.log(`# online: http://localhost:${env.PORT}`);
    });
}

start();