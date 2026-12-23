import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { PlainDate, Popover } from '@lotexiu/typescript'
import { APP_BY_ID } from '@lotexiu/atlas/apps/registry'
import { now } from '@lotexiu/atlas/core/clock'
import { openApp } from '@lotexiu/atlas/core/desk'
import type { TPanelPosition } from '@lotexiu/atlas/core/panel'
import { MonthGridView } from '../ui/month-grid'
import type { TMonthChoice } from '../ui/month-grid'
import { PopoverView } from '../ui/overlay-controls'

const PLACEMENTS = { bottom: 'top-end', top: 'bottom-end', left: 'right-end', right: 'left-end' } as const

const timeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
const shortTimeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const shortDateFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' })
const dateFormat = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

@Component({
	selector: 'lx-clock-popup',
	imports: [PopoverView, MonthGridView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lx-popover [control]="control()" triggerName="Relógio e calendário" triggerClass="task clock-button">
			<span triggerLabel class="clock-label">
				<span>{{ label() }}</span>
				<span class="muted">{{ shortDate() }}</span>
			</span>
			<div class="calendar-popup">
				<strong style="font-size: 28px" class="mono">{{ fullTime() }}</strong>
				<span class="small muted">{{ fullDate() }}</span>
				<lx-month-grid [visible]="visible()" [today]="today" [selected]="selected()" [weekStart]="7" (visibleChange)="visible.set($event)" (choose)="choose($event)" />
				<div class="row" style="justify-content: space-between">
					<button type="button" class="btn" data-size="small" (click)="backToToday()">Hoje</button>
					<button type="button" class="btn" data-size="small" (click)="openCalendar()">Abrir calendário</button>
				</div>
			</div>
		</lx-popover>
	`,
})
export class ClockPopupView {
	readonly position = input.required<TPanelPosition>()
	readonly today = PlainDate.today()
	readonly visible = signal(this.today.with({ day: 1 }))
	readonly selected = signal(this.today)
	readonly time = fromReactive(now)
	readonly control = computed(() => new Popover({ placement: PLACEMENTS[this.position()], offset: 10 }))
	readonly compact = computed(() => this.position() === 'left' || this.position() === 'right')
	readonly label = computed(() => (this.compact() ? shortTimeFormat : timeFormat).format(this.time()))
	readonly shortDate = computed(() => shortDateFormat.format(this.time()))
	readonly fullTime = computed(() => timeFormat.format(this.time()))
	readonly fullDate = computed(() => dateFormat.format(this.time()))

	choose(choice: TMonthChoice): void {
		this.selected.set(choice.date)
	}

	backToToday(): void {
		this.visible.set(this.today.with({ day: 1 }))
		this.selected.set(this.today)
	}

	openCalendar(): void {
		const calendar = APP_BY_ID.get('calendario')
		if (calendar !== undefined) openApp(calendar)
	}
}
