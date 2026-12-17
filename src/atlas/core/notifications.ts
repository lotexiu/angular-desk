import { IdUtils, signal, Subscription } from '@lotexiu/typescript'
import { isBoolean, persistedSignal } from './persisted'

export type TNotification = { readonly id: string; readonly title: string; readonly body: string; readonly time: Date }

const KEPT_IN_HISTORY = 20
const TOAST_MILLISECONDS = 4500
const TOASTS_AT_ONCE = 3

export const notificationHistory = signal<readonly TNotification[]>([])
export const toasts = signal<readonly TNotification[]>([])
export const doNotDisturb = persistedSignal('atlas.notifications.silent', false, isBoolean)
export const notificationShown = new Subscription<TNotification>()

export function notify(title: string, body: string): void {
	const notification = { id: IdUtils.short(), title, body, time: new Date() }
	notificationHistory.set([notification, ...notificationHistory()].slice(0, KEPT_IN_HISTORY))
	if (doNotDisturb()) return
	toasts.set([...toasts(), notification].slice(-TOASTS_AT_ONCE))
	notificationShown.notify(notification)
	setTimeout(() => dismissToast(notification.id), TOAST_MILLISECONDS)
}

export function dismissToast(id: string): void {
	const remaining = toasts().filter((toast) => toast.id !== id)
	if (remaining.length !== toasts().length) toasts.set(remaining)
}

export function clearNotifications(): void {
	notificationHistory.set([])
	toasts.set([])
}
