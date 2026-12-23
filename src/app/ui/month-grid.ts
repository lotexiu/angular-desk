import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { CalendarUtils } from '@lotexiu/typescript'
import type { PlainDate, TIsoWeekday } from '@lotexiu/typescript'
import { WEEKDAY_NAMES } from '@lotexiu/atlas/ui/weekday-names'
import { IconView } from './icon'

const MONTH_NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export type TMonthChoice = { readonly date: PlainDate; readonly extend: boolean }

@Component({
	selector: 'lx-month-grid',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="row" style="justify-content: space-between">
			<button type="button" class="btn" data-size="small" data-icon aria-label="Mês anterior" (click)="visibleChange.emit(visible().subtract({ months: 1 }))"><lx-icon name="ChevronLeft" [size]="14" /></button>
			<strong>{{ monthName() }} de {{ visible().year }}</strong>
			<button type="button" class="btn" data-size="small" data-icon aria-label="Próximo mês" (click)="visibleChange.emit(visible().add({ months: 1 }))"><lx-icon name="ChevronRight" [size]="14" /></button>
		</div>
		<div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px" role="grid" aria-label="Dias do mês">
			@for (weekday of weekdays(); track weekday) {
				<span class="small muted" style="text-align: center">{{ weekdayNames[weekday] }}</span>
			}
			@for (cell of cells(); track cell.date.toString()) {
				<button
					type="button"
					role="gridcell"
					class="btn"
					data-size="small"
					style="padding: 0"
					[attr.aria-selected]="cell.date.equals(selected())"
					[attr.data-kind]="cell.date.equals(selected()) ? 'primary' : null"
					[style.opacity]="cell.inMonth ? 1 : 0.4"
					[style.background]="withinRange(cell.date) && !cell.date.equals(selected()) ? 'var(--accent-soft)' : null"
					[style.border-color]="cell.date.equals(today()) ? 'var(--accent)' : null"
					(click)="choose.emit({ date: cell.date, extend: $event.shiftKey })"
				>
					{{ cell.date.day }}
				</button>
			}
		</div>
	`,
})
export class MonthGridView {
	readonly visible = input.required<PlainDate>()
	readonly today = input.required<PlainDate>()
	readonly selected = input.required<PlainDate>()
	readonly weekStart = input.required<TIsoWeekday>()
	readonly range = input<readonly [PlainDate, PlainDate]>()
	readonly visibleChange = output<PlainDate>()
	readonly choose = output<TMonthChoice>()
	readonly weekdayNames = WEEKDAY_NAMES
	readonly monthName = computed(() => MONTH_NAMES[this.visible().month - 1])
	readonly weekdays = computed(() => CalendarUtils.weekdays(this.weekStart()))
	readonly cells = computed(() => CalendarUtils.month(this.visible().year, this.visible().month, { weekStart: this.weekStart() }))

	withinRange(date: PlainDate): boolean {
		const range = this.range()
		return range !== undefined && CalendarUtils.inRange(date, range[0], range[1])
	}
}
