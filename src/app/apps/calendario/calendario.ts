import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core'
import { PlainDate } from '@lotexiu/typescript'
import type { TIsoWeekday } from '@lotexiu/typescript'
import { WEEKDAY_NAMES } from '../../../atlas/ui/weekday-names'
import { MonthGridView } from '../../ui/month-grid'
import type { TMonthChoice } from '../../ui/month-grid'
import { PageHeaderView } from '../../ui/page-header'

const WEEK_STARTS: readonly { readonly value: TIsoWeekday; readonly label: string }[] = [{ value: 1, label: 'Segunda' }, { value: 7, label: 'Domingo' }]

@Component({
	selector: 'lx-calendar-lab',
	imports: [PageHeaderView, MonthGridView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<lx-page-header title="Calendário" summary="A grade vem de CalendarUtils.month e as contas de PlainDate: datas exatas, sem fuso. Clique escolhe um dia; Shift + clique escolhe um intervalo." />
			<div class="grid" style="grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); align-items: start">
				<div class="card">
					<lx-month-grid [visible]="visible()" [today]="today" [selected]="selected()" [weekStart]="weekStart()" [range]="range()" (visibleChange)="visible.set($event)" (choose)="choose($event)" />
					<div class="row">
						<button class="btn" data-size="small" (click)="goToday()">Hoje</button>
						<span class="small muted">semana começa em</span>
						@for (option of weekStarts; track option.value) {
							<button class="btn" data-size="small" [attr.data-kind]="weekStart() === option.value ? 'primary' : null" (click)="weekStart.set(option.value)">{{ option.label }}</button>
						}
					</div>
				</div>
				<div class="card">
					<h3>Dia escolhido</h3>
					<strong>{{ selected().toString() }}</strong>
					<div class="grid small" style="gap: 4px">
						<span>dia da semana: <span class="mono">{{ weekdayNames[selected().dayOfWeek] }}</span></span>
						<span>dia do ano: <span class="mono">{{ selected().dayOfYear }}</span> de <span class="mono">{{ selected().daysInYear }}</span></span>
						<span>dias no mês: <span class="mono">{{ selected().daysInMonth }}</span></span>
						<span>ano bissexto: <span class="mono">{{ selected().inLeapYear ? 'sim' : 'não' }}</span></span>
						<span>faltam para hoje: <span class="mono">{{ selected().daysUntil(today) }}</span> dias</span>
						<span>daqui a 1 mês: <span class="mono">{{ selected().add({ months: 1 }).toString() }}</span></span>
						<span>daqui a 100 dias: <span class="mono">{{ selected().add({ days: 100 }).toString() }}</span></span>
						@if (range(); as current) {
							<span>intervalo: <span class="mono">{{ current[0].daysUntil(current[1]) + 1 }}</span> dias</span>
						}
					</div>
				</div>
			</div>
			<pre class="code">{{ code }}</pre>
		</div>
	`,
})
export class CalendarLabView {
	readonly today = PlainDate.today()
	readonly weekStarts = WEEK_STARTS
	readonly weekdayNames = WEEKDAY_NAMES
	readonly code = 'const celulas = CalendarUtils.month(2026, 12, { weekStart: 1 })\nconst hoje = PlainDate.today()\nhoje.add({ months: 1 }).toString()'
	readonly visible = signal(this.today.with({ day: 1 }))
	readonly selected = signal(this.today)
	readonly rangeEnd = signal<PlainDate | undefined>(undefined)
	readonly weekStart = signal<TIsoWeekday>(1)
	readonly range = computed<readonly [PlainDate, PlainDate] | undefined>(() => {
		const end = this.rangeEnd()
		if (end === undefined) return undefined
		const selected = this.selected()
		return PlainDate.compare(selected, end) <= 0 ? [selected, end] : [end, selected]
	})

	choose(choice: TMonthChoice): void {
		if (choice.extend) this.rangeEnd.set(choice.date)
		else {
			this.selected.set(choice.date)
			this.rangeEnd.set(undefined)
		}
	}

	goToday(): void {
		this.visible.set(this.today.with({ day: 1 }))
		this.choose({ date: this.today, extend: false })
	}
}
