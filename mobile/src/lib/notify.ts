// Web sürümü: bildirim yok. Telefon sürümü notify.native.ts içindedir; iki dosyanın imzası aynıdır.
import type { PlannedNotification } from '@/src/engine';

export const notificationsSupported: boolean = false;
export type Permission = 'granted' | 'denied' | 'undetermined';
export const getPermission = async (): Promise<Permission> => 'denied';
export const requestPermission = async (): Promise<boolean> => false;
export const scheduleNotification = async (_item: PlannedNotification): Promise<void> => {};
export const cancelNotification = async (_id: string): Promise<void> => {};
export const cancelByPrefix = async (_prefix: string): Promise<void> => {};
export const listenNotificationTaps = (_open: (path: string) => void): (() => void) => () => {};
