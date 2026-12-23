import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { LinearScale, PathBuilder, ScaleUtils } from '@lotexiu/typescript'
import type { TSlice } from '@lotexiu/atlas/ui/charts/datasets'
import { SERIES_COLORS } from '@lotexiu/atlas/ui/charts/palette'
import { LxSize } from '../bindings'
import { ChartTooltipView } from './chart-parts'
import { createIntro } from './intro'

const MARGIN = { top: 12, right: 14, bottom: 28, left: 40 }
const TICK_COUNT = 5
const BAR_RATIO = 0.62

@Component({
	selector: 'lx-bar-chart',
	imports: [ChartTooltipView, LxSize],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [lxSize]="size" style="position: relative; width: 100%; min-width: 0">
			<svg [attr.width]="width()" [attr.height]="height()" role="img" aria-label="Gráfico de barras" style="display: block">
				@for (tick of ticks(); track tick.value) {
					@if (horizontal()) {
						<g>
							<line [attr.x1]="tick.position" [attr.x2]="tick.position" [attr.y1]="margin.top" [attr.y2]="height() - margin.bottom" stroke="var(--outline)" stroke-dasharray="3 4" opacity="0.6" />
							<text [attr.x]="tick.position" [attr.y]="height() - 10" text-anchor="middle" font-size="10" fill="var(--muted)">{{ tick.value }}</text>
						</g>
					} @else {
						<g>
							<line [attr.x1]="margin.left" [attr.x2]="width() - margin.right" [attr.y1]="tick.position" [attr.y2]="tick.position" stroke="var(--outline)" stroke-dasharray="3 4" opacity="0.6" />
							<text [attr.x]="margin.left - 6" [attr.y]="tick.position + 4" text-anchor="end" font-size="10" fill="var(--muted)">{{ tick.value }}</text>
						</g>
					}
				}
				@for (bar of bars(); track bar.name; let index = $index) {
					<g role="presentation" (pointerenter)="hovered.set(index)" (pointerleave)="hovered.set(undefined)">
						<path [attr.d]="bar.path" [attr.fill]="colors[index % colors.length]" [attr.opacity]="hovered() === undefined || hovered() === index ? 1 : 0.45" style="transition: opacity 120ms" />
						@if (horizontal()) {
							<text [attr.x]="margin.left + 30" [attr.y]="bar.start + bar.thickness / 2 + 4" text-anchor="end" font-size="11" fill="var(--text)">{{ bar.name }}</text>
						} @else {
							<text [attr.x]="bar.start + bar.thickness / 2" [attr.y]="height() - 10" text-anchor="middle" font-size="11" fill="var(--text)">{{ bar.name }}</text>
						}
					</g>
				}
			</svg>
			@if (hovered(); as index) {
				@if (!horizontal()) {
					<lx-chart-tooltip [x]="margin.left + categoryLength() * (index + 0.5)" [y]="valueScale().map(slices()[index].value)"><strong>{{ slices()[index].name }}</strong>: {{ slices()[index].value }}</lx-chart-tooltip>
				}
			}
		</div>
	`,
})
export class BarChartView {
	readonly slices = input.required<readonly TSlice[]>()
	readonly horizontal = input.required<boolean>()
	readonly animated = input.required<boolean>()
	readonly height = input(300)
	readonly margin = MARGIN
	readonly colors = SERIES_COLORS
	readonly size = signal({ width: 400, height: 0 })
	readonly hovered = signal<number | undefined>(undefined)
	readonly progress = createIntro(
		() => `${this.slices().length}-${this.horizontal()}`,
		() => this.animated(),
	)
	readonly width = computed(() => Math.max(10, Math.floor(this.size().width)))
	readonly high = computed(() => ScaleUtils.nice(0, Math.max(1, ...this.slices().map((slice) => slice.value)), TICK_COUNT)[1])
	readonly valueScale = computed(() => new LinearScale([0, this.high()], this.horizontal() ? [MARGIN.left + 36, this.width() - MARGIN.right] : [this.height() - MARGIN.bottom, MARGIN.top]))
	readonly categoryLength = computed(() => (this.horizontal() ? this.height() - MARGIN.top - MARGIN.bottom : this.width() - MARGIN.left - MARGIN.right) / this.slices().length)
	readonly ticks = computed(() => this.valueScale().ticks(TICK_COUNT).map((value) => ({ value, position: this.valueScale().map(value) })))
	readonly bars = computed(() => {
		const horizontal = this.horizontal()
		const scale = this.valueScale()
		const progress = this.progress()
		return this.slices().map((slice, index) => {
			const start = (horizontal ? MARGIN.top : MARGIN.left) + this.categoryLength() * (index + (1 - BAR_RATIO) / 2)
			const thickness = this.categoryLength() * BAR_RATIO
			const length = horizontal ? (scale.map(slice.value) - scale.map(0)) * progress : (scale.map(0) - scale.map(slice.value)) * progress
			const path = horizontal ? PathBuilder.roundedRect(scale.map(0), start, Math.max(0, length), thickness, 6) : PathBuilder.roundedRect(start, scale.map(0) - length, thickness, Math.max(0, length), 6)
			return { name: slice.name, start, thickness, path }
		})
	})
}
