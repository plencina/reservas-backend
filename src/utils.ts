import { format, getDay } from 'date-fns';
import { Staff } from './types';
import { Appointment } from './models'; // solo para tipado si querés

export function calculateEndTime(startTime: string, duration: number): string {
    const [hours, minutes] = startTime.split(':').map(Number);
    const date = new Date(2025, 0, 1, hours, minutes);
    date.setMinutes(date.getMinutes() + duration);
    return format(date, 'HH:mm');
}

export function hasOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
    console.log(start1, end1, start2, end2)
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

// Helpers (los mismos que tenías)
export function getStaffAvailableSlots(staff: Staff, date: string, duration: number): string[] {
    const dayName = formatDisplay(date, 'long').split(',')[0].toLowerCase()
    const daySchedule = staff.defaultSchedule?.get?.(dayName) || staff.defaultSchedule![dayName];
    if (!daySchedule) return [];

    const slots: string[] = [];
    if (daySchedule.startMorning && daySchedule.endMorning) {
        slots.push(...generateSlotsInRange(daySchedule.startMorning, daySchedule.endMorning, duration));
    }
    if (daySchedule.startAfternoon && daySchedule.endAfternoon) {
        slots.push(...generateSlotsInRange(daySchedule.startAfternoon, daySchedule.endAfternoon, duration));
    }
    return slots;
}

export function generateSlotsInRange(start: string, end: string, duration: number): string[] {
    const slots: string[] = [];
    let current = start;
    while (current < end) {
        const slotEnd = calculateEndTime(current, duration);
        if (slotEnd <= end) slots.push(current);
        current = slotEnd;
    }
    return slots;
}

export const formatDisplay = (dateStr: string, type: 'short' | 'long' = 'short') => {
    const date = new Date(dateStr + 'T12:00:00');
    return date.toLocaleDateString('en', {
        weekday: type,
        day: 'numeric',
        month: type,
    });
};