import { ChangeDetectionStrategy, Component, computed, effect, input } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import { Popover, Switch } from '@lotexiu/typescript'
import { clearNotifications, dismissToast, doNotDisturb, markNotificationsRead, notificationHistory, toasts, unreadNotifications } from '@lotexiu/atlas/core/notifications'
import { panelPosition } from '@lotexiu/atlas/core/panel'
import type { TPanelPosition } from '@lotexiu/atlas/core/panel'
import { SwitchView } from '../ui/controls'
import { IconView } from '../ui/icon'
import { PopoverView } from '../ui/overlay-controls'

const PLACEMENTS = { bottom: 'top-end', top: 'bottom-end', left: 'right-end', right: 'left-end' } as const

const timeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

@Component({
	selector: 'lx-notification-toasts',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="toasts" [attr.data-corner]="position() === 'top' ? 'bottom' : 'top'" [attr.data-side]="position() === 'right' ? 'left' : 'right'" role="status" aria-live="polite">
			@for (toast of shown(); track toast.id) {
				<div class="popup toast">
					<div class="row" style="flex-wrap: nowrap">
						<strong class="grow small">{{ toast.title }}</strong>
						<button type="button" class="window-button" aria-label="Dispensar notificação" (click)="dismiss(toast.id)"><lx-icon name="X" [size]="14" /></button>
					</div>
					<p class="small muted">{{ toast.body }}</p>
				</div>
			}
		</div>
	`,
})
export class NotificationToastsView {
	readonly shown = fromReactive(toasts)
	readonly position = fromReactive(panelPosition)
	readonly dismiss = dismissToast
}

@Component({
	selector: 'lx-notification-bell',
	imports: [PopoverView, SwitchView, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lx-popover [control]="control()" triggerName="Notificações" triggerClass="btn notification-bell">
			<span triggerLabel style="display: inline-flex; align-items: center">
				<lx-icon [name]="silent() ? 'BellOff' : 'Bell'" />
				@if (unread() > 0) {
					<span class="badge">{{ unread() }}</span>
				}
			</span>
			<div class="notification-history">
				<div class="row"><span class="small grow">Não perturbe</span><lx-switch [control]="silence" label="Não perturbe" /></div>
				@if (history().length === 0) {
					<p class="muted small">Nenhuma notificação.</p>
				}
				@for (notification of history(); track notification.id) {
					<div class="card">
						<div class="row">
							<strong class="grow small">{{ notification.title }}</strong>
							<span class="muted small">{{ formatTime(notification.time) }}</span>
						</div>
						<p class="small muted">{{ notification.body }}</p>
					</div>
				}
				@if (history().length > 0) {
					<button type="button" class="btn" data-size="small" (click)="clear()">Limpar</button>
				}
			</div>
		</lx-popover>
	`,
})
export class NotificationBellView {
	readonly position = input.required<TPanelPosition>()
	readonly history = fromReactive(notificationHistory)
	readonly unread = fromReactive(unreadNotifications)
	readonly silent = fromReactive(doNotDisturb)
	readonly silence = new Switch({ value: doNotDisturb })
	readonly control = computed(() => new Popover({ placement: PLACEMENTS[this.position()], offset: 10 }))
	readonly open = track(this.control, (control) => control.value())
	readonly clear = clearNotifications

	constructor() {
		effect(() => {
			if (this.open() && this.history().length > 0) markNotificationsRead()
		})
	}

	formatTime(time: Date): string {
		return timeFormat.format(time)
	}
}
