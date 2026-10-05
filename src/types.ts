// types/index.ts
export interface Service {
    _id: string;
    name: string;
    description?: string;
    price: number;
    duration: number;
}

export interface Staff {
    _id: string;
    name: string;
    username?: string;
    role: 'admin' | 'empleado';
    defaultSchedule?: Record<string, any>;
    servicesProvided?: Service[];
    availableSlots?: string[];
}

export interface Appointment {
    _id?: string;
    serviceId: string;
    serviceName: string;
    staffId: string;
    staffName: string;
    date: string;
    startTime: string;
    endTime?: string;
    clientName: string;
    clientPhone: string;
    status: 'pending' | 'confirmed' | 'canceled' | 'paid' | 'expired';
    createdAt?: Date;
    by?: {
        name?: string;
        role?: string;
        moment?: Date;
    };
}

export interface BookingForm {
    clientName: string;
    clientPhone: string;
}

export interface BookingState {
    selectedService: Service | null;
    selectedDate: string | null;
    selectedStaff: Staff | null;
    selectedTime: string | null;
    formData: BookingForm;

    setService: (service: Service | null) => void;
    setDate: (date: string | null) => void;
    setStaff: (staff: Staff | null) => void;
    setTime: (time: string | null) => void;
    setFormData: (data: Partial<BookingForm>) => void;
    reset: () => void;

}

export interface Schedule {
    _id: string;
    startMorning: string;
    endMorning: string;
    startAfternoon: string;
    endAfternoon: string;
}

export interface SystemConfig {
    // Configuración general del sistema
    systemStatus: string[];
    timezone: string;
    // Horarios y reglas de turnos
    defaultSchedule: {
        workingDays: number[]; // 1: Lunes, 5: Viernes
        startMorning: string;
        endMorning: string;
        startAfternoon: string;
        endAfternoon: string;
    }
}

export type Env = {
    Variables: {
        staff: { id: string; email: string; role: string },
        clientId: string
    }
}