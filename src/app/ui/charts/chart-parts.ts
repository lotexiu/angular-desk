import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { SERIES_COLORS } from '../../../atlas/ui/charts/palette'

@Component({
	selector: 'lx-chart-legend',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="row small" style="gap: 12px">
			@for (name of names(); track name; let index = $index) {
				<button type="button" class="help-link" style="color: inherit; text-decoration: none; display: inline-flex; align-items: center; gap: 6px" [style.opacity]="hidden().has(name) ? 0.35 : 1" (click)="toggled.emit(name)">
					<span [style.background]="colors[index % colors.length]" style="width: 10px; height: 10px; border-radius: 3px"></span>
					{{ name }}
				</button>
			}
		</div>
	`,
})
export class ChartLegendView {
	readonly names = input.required<readonly string[]>()
	readonly hidden = input<ReadonlySet<string>>(new Set())
	readonly toggled = output<string>()
	readonly colors = SERIES_COLORS
}

@Component({
	selector: 'lx-chart-tooltip',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="card" [style.left.px]="x()" [style.top.px]="y()" style="position: absolute; pointer-events: none; padding: 6px 10px; font-size: 12px; z-index: 5; white-space: nowrap; transform: translate(-50%, -110%)">
			<ng-content />
		</div>
	`,
})
export class ChartTooltipView {
	readonly x = input.required<number>()
	readonly y = input.required<number>()
}
