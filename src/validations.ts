import { z } from 'zod';

export const ServiceSchema = z.object({
    name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres').trim(),
    description: z.string().optional(),
    price: z.number().positive('El precio debe ser mayor a 0'),
    duration: z.number().min(15, 'Mínimo 15 minutos').max(240, 'Máximo 240 minutos'),
});

export const AppointmentSchema = z.object({
    serviceId: z.string().min(1, 'Servicio requerido'),
    serviceName: z.string().min(1, 'Nombre de servicio requerido'),
    staffId: z.string().min(1, 'Barbero requerido'),
    staffName: z.string().min(1, 'Nombre de barbero requerido'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD)'),
    startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Formato de hora inválido (HH:mm)'),
    clientName: z.string().min(3, 'El nombre debe tener al menos 3 caracteres').trim(),
    clientPhone: z.string().min(8, 'Número de teléfono inválido'),
    serviceDuration: z.number().optional().default(45),
});

export const systemConfigSchema = z.object({
    // Configuración general del sistema
    systemStatus: z.enum(['inactive', 'active', 'maintenance']).default('active'),
    timezone: z.string().default('America/Argentina/Buenos_Aires'),

    // Horarios y reglas de turnos
    defaultSchedule: z.object({
        workingDays: z.array(z.number()).default([1, 2, 3, 4, 5]),
        startMorning: z.string().default("08:00"),
        endMorning: z.string().default("13:00"),
        startAfternoon: z.string().default("17:00"),
        endAfternoon: z.string().default("21:00"),
    }).default({
        workingDays: [1, 2, 3, 4, 5],
        startMorning: "08:00",
        endMorning: "13:00",
        startAfternoon: "17:00",
        endAfternoon: "21:00"
    })
});

export type ServiceInput = z.infer<typeof ServiceSchema>;
export type AppointmentInput = z.infer<typeof AppointmentSchema>;
export type SystemConfig = z.infer<typeof systemConfigSchema>;