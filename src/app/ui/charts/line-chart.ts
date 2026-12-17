import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { LinearScale, PathBuilder, ScaleUtils } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import { LxSize } from '../bindings'

const MARGIN = { top: 8, right: 8, bottom: 6, left: 44 }
const TICK_COUNT = 4

@Component({
	selector: 'lx-line-chart',
	imports: [LxSize],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [lxSize]="size" style="width: 100%; min-width: 0; overflow: hidden">
			<svg [attr.width]="width()" [attr.height]="height()" role="img" style="display: block">
				@for (tick of ticks(); track tick.value) {
					<g>
						<line [attr.x1]="margin.left" [attr.x2]="width() - margin.right" [attr.y1]="tick.y" [attr.y2]="tick.y" stroke="var(--outline)" stroke-dasharray="3 4" opacity="0.6" />
						<text [attr.x]="margin.left - 6" [attr.y]="tick.y + 4" text-anchor="end" font-size="10" fill="var(--muted)">{{ formatValue()(tick.value) }}{{ unit() }}</text>
					</g>
				}
				@if (thresholdY(); as y) {
					<line [attr.x1]="margin.left" [attr.x2]="width() - margin.right" [attr.y1]="y" [attr.y2]="y" stroke="var(--danger)" stroke-dasharray="6 4" />
				}
				@if (area() !== '') {
					<path [attr.d]="area()" [attr.fill]="color()" opacity="0.16" />
				}
				<path [attr.d]="line()" fill="none" [attr.stroke]="color()" stroke-width="2" stroke-linejoin="round" />
			</svg>
		</div>
	`,
})
export class LineChartView {
	readonly values = input.required<readonly number[]>()
	readonly height = input(120)
	readonly color = input('var(--accent)')
	readonly minimum = input<number>()
	readonly maximum = input<number>()
	readonly unit = input('')
	readonly smooth = input(true)
	readonly threshold = input<number>()
	readonly formatValue = input<(value: number) => string>((value) => String(Math.round(value * 10) / 10))
	readonly margin = MARGIN
	readonly size = signal({ width: 400, height: 0 })
	readonly width = computed(() => Math.max(10, Math.floor(this.size().width)))
	readonly range = computed(() => {
		const finite = this.values().filter(Number.isFinite)
		return ScaleUtils.nice(this.minimum() ?? Math.min(0, ...finite), this.maximum() ?? Math.max(1, ...finite), TICK_COUNT)
	})
	readonly horizontal = computed(() => new LinearScale([0, Math.max(1, this.values().length - 1)], [MARGIN.left, this.width() - MARGIN.right]))
	readonly vertical = computed(() => new LinearScale([this.range()[0], this.range()[1]], [this.height() - MARGIN.bottom, MARGIN.top], { clamp: true }))
	readonly ticks = computed(() => this.vertical().ticks(TICK_COUNT).map((value) => ({ value, y: this.vertical().map(value) })))
	readonly thresholdY = computed(() => (this.threshold() === undefined ? undefined : this.vertical().map(this.threshold()!)))
	readonly points = computed<TPoint[]>(() => this.values().map((value, index) => ({ x: this.horizontal().map(index), y: this.vertical().map(Number.isFinite(value) ? value : this.range()[0]) })))
	readonly line = computed(() => (this.smooth() ? PathBuilder.curve(this.points()) : PathBuilder.polygon(this.points(), false)))
	readonly area = computed(() => {
		const points = this.points()
		return points.length > 1 ? `${this.line()} L${points.at(-1)!.x} ${this.height() - MARGIN.bottom} L${points[0].x} ${this.height() - MARGIN.bottom} Z` : ''
	})
}
