import { format } from 'date-fns';
import { Appointment } from './models'; // solo para tipado si querés

export function calculateEndTime(startTime: string, duration: number): string {
    const [hours, minutes] = startTime.split(':').map(Number);
    const date = new Date(2025, 0, 1, hours, minutes);
    date.setMinutes(date.getMinutes() + duration);
    return format(date, 'HH:mm');
}

//!!
export function getDayName(dateStr: string): string {
    const date = new Date(dateStr);
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[date.getDay()];
}

export function hasOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
    return start1 < end2 && end1 > start2;
}

export function sortAppointments(appointments: any[]) {
    return [...appointments].sort(
        (a, b) => getTimestampFromAppointment(a) - getTimestampFromAppointment(b)
    );
}

export const getTimestampFromAppointment = (element: any): number => {
    const [hh, mm] = element.startTime.split(':').map(Number);
    return new Date(element.date).setHours(hh, mm, 0, 0);
};
