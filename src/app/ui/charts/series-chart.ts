import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { LinearScale, PathBuilder, ScaleUtils } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import type { TSeriesData } from '../../../atlas/ui/charts/datasets'
import { MONTH_LABELS, SERIES_COLORS } from '../../../atlas/ui/charts/palette'
import { LxSize } from '../bindings'
import { ChartLegendView, ChartTooltipView } from './chart-parts'
import { createIntro } from './intro'

const MARGIN = { top: 12, right: 14, bottom: 26, left: 40 }
const TICK_COUNT = 5

type TLayer = { readonly entry: TSeriesData; readonly lower: readonly number[]; readonly upper: readonly number[] }

@Component({
	selector: 'lx-series-chart',
	imports: [ChartLegendView, ChartTooltipView, LxSize],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid" style="gap: 8px">
			<lx-chart-legend [names]="names()" [hidden]="hidden()" (toggled)="toggle($event)" />
			<div [lxSize]="size" style="position: relative; width: 100%; min-width: 0">
				<svg [attr.width]="width()" [attr.height]="height()" role="img" aria-label="Gráfico de séries mensais" style="display: block; touch-action: none" (pointermove)="trackPointer($event)" (pointerleave)="hoverIndex.set(undefined)">
					@for (tick of ticks(); track tick.value) {
						<g>
							<line [attr.x1]="margin.left" [attr.x2]="width() - margin.right" [attr.y1]="tick.y" [attr.y2]="tick.y" stroke="var(--outline)" stroke-dasharray="3 4" opacity="0.6" />
							<text [attr.x]="margin.left - 6" [attr.y]="tick.y + 4" text-anchor="end" font-size="10" fill="var(--muted)">{{ tick.value }}</text>
						</g>
					}
					@for (label of labels; track label; let index = $index) {
						<text [attr.x]="horizontal().map(index)" [attr.y]="height() - 8" text-anchor="middle" font-size="10" fill="var(--muted)">{{ label }}</text>
					}
					@for (shape of shapes(); track shape.name) {
						<g>
							@if (mode() !== 'line') {
								<path [attr.d]="shape.fillPath" [attr.fill]="shape.color" [attr.opacity]="stacked() ? 0.7 : 0.18" />
							}
							<path [attr.d]="shape.line" fill="none" [attr.stroke]="shape.color" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
						</g>
					}
					@if (hoverIndex(); as index) {
						<g>
							<line [attr.x1]="horizontal().map(index)" [attr.x2]="horizontal().map(index)" [attr.y1]="margin.top" [attr.y2]="base()" stroke="var(--muted)" stroke-dasharray="4 4" />
							@for (layer of layers(); track layer.entry.name) {
								<circle [attr.cx]="horizontal().map(index)" [attr.cy]="animate(layer.upper[index])" r="5" fill="var(--surface)" [attr.stroke]="colorOf(layer.entry.name)" stroke-width="2.5" />
							}
						</g>
					}
				</svg>
				@if (hoverIndex(); as index) {
					<lx-chart-tooltip [x]="horizontal().map(index)" [y]="margin.top + 40">
						<strong>{{ labels[index] }}</strong>
						@for (layer of layers(); track layer.entry.name) {
							<div><span [style.color]="colorOf(layer.entry.name)">●</span> {{ layer.entry.name }}: {{ layer.entry.values[index] }}</div>
						}
					</lx-chart-tooltip>
				}
			</div>
		</div>
	`,
})
export class SeriesChartView {
	readonly series = input.required<readonly TSeriesData[]>()
	readonly mode = input.required<'line' | 'area' | 'stacked'>()
	readonly smooth = input.required<boolean>()
	readonly animated = input.required<boolean>()
	readonly height = input(300)
	readonly margin = MARGIN
	readonly labels = MONTH_LABELS
	readonly size = signal({ width: 400, height: 0 })
	readonly hidden = signal<ReadonlySet<string>>(new Set())
	readonly hoverIndex = signal<number | undefined>(undefined)
	readonly progress = createIntro(
		() => `${this.mode()}-${this.series().length}`,
		() => this.animated(),
	)
	readonly width = computed(() => Math.max(10, Math.floor(this.size().width)))
	readonly stacked = computed(() => this.mode() === 'stacked')
	readonly names = computed(() => this.series().map((entry) => entry.name))
	readonly layers = computed<TLayer[]>(() => {
		const baselines = MONTH_LABELS.map(() => 0)
		const stacked = this.stacked()
		return this.series()
			.filter((entry) => !this.hidden().has(entry.name))
			.map((entry) => {
				const lower = [...baselines]
				const upper = entry.values.map((value, index) => lower[index] + value)
				if (stacked) upper.forEach((value, index) => (baselines[index] = value))
				return { entry, lower: stacked ? lower : entry.values.map(() => 0), upper: stacked ? upper : [...entry.values] }
			})
	})
	readonly range = computed(() => ScaleUtils.nice(0, Math.max(1, ...this.layers().flatMap((layer) => layer.upper)), TICK_COUNT))
	readonly horizontal = computed(() => new LinearScale([0, MONTH_LABELS.length - 1], [MARGIN.left, this.width() - MARGIN.right]))
	readonly vertical = computed(() => new LinearScale([this.range()[0], this.range()[1]], [this.height() - MARGIN.bottom, MARGIN.top]))
	readonly base = computed(() => this.height() - MARGIN.bottom)
	readonly ticks = computed(() => this.vertical().ticks(TICK_COUNT).map((value) => ({ value, y: this.vertical().map(value) })))
	readonly shapes = computed(() =>
		this.layers().map((layer) => {
			const line = this.smooth() ? PathBuilder.curve(this.pointsOf(layer.upper)) : PathBuilder.polygon(this.pointsOf(layer.upper), false)
			const lowerPoints = this.pointsOf(layer.lower).reverse()
			const closing = this.mode() === 'line' ? '' : `L${lowerPoints.map((point) => `${point.x} ${point.y}`).join('L')}Z`
			return { name: layer.entry.name, color: this.colorOf(layer.entry.name), line, fillPath: line + closing }
		}),
	)

	animate(value: number): number {
		return this.base() - (this.base() - this.vertical().map(value)) * this.progress()
	}

	pointsOf(values: readonly number[]): TPoint[] {
		return values.map((value, index) => ({ x: this.horizontal().map(index), y: this.animate(value) }))
	}

	colorOf(name: string): string {
		return SERIES_COLORS[this.series().findIndex((entry) => entry.name === name) % SERIES_COLORS.length]
	}

	trackPointer(event: PointerEvent): void {
		const bounds = (event.currentTarget as SVGSVGElement).getBoundingClientRect()
		this.hoverIndex.set(Math.max(0, Math.min(MONTH_LABELS.length - 1, Math.round(this.horizontal().invert(event.clientX - bounds.left)))))
	}

	toggle(name: string): void {
		const next = new Set(this.hidden())
		if (next.has(name)) next.delete(name)
		else next.add(name)
		this.hidden.set(next)
	}
}
