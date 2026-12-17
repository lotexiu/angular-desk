import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { PathBuilder } from '@lotexiu/typescript'
import type { TSlice } from '../../../atlas/ui/charts/datasets'
import { SERIES_COLORS } from '../../../atlas/ui/charts/palette'
import { ChartLegendView } from './chart-parts'
import { createIntro } from './intro'

const SIZE = 300
const RADIUS = 120
const HOLE_RATIO = 0.58
const FULL_TURN = 360
const GAP_DEGREES = 1.5
const CENTER = { x: SIZE / 2, y: SIZE / 2 }

@Component({
	selector: 'lx-pie-chart',
	imports: [ChartLegendView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="row" style="gap: 24px; justify-content: center">
			<svg [attr.width]="size" [attr.height]="size" role="img" aria-label="Gráfico de pizza">
				@for (arc of arcs(); track arc.name) {
					<path
						[attr.d]="arc.path"
						[attr.fill]="donut() ? 'none' : arc.color"
						[attr.stroke]="donut() ? arc.color : 'var(--surface)'"
						[attr.stroke-width]="donut() ? strokeWidth : 2"
						[attr.opacity]="selected() === undefined || selected() === arc.index ? 1 : 0.4"
						style="cursor: pointer; transition: opacity 120ms"
						role="button"
						tabindex="0"
						[attr.aria-label]="arc.name"
						(click)="toggleSelection(arc.index)"
						(keydown.enter)="toggleSelection(arc.index)"
					/>
				}
				@if (donut()) {
					<g text-anchor="middle">
						<text [attr.x]="center.x" [attr.y]="center.y - 2" font-size="26" font-weight="700" fill="var(--text)">{{ focus() === undefined ? total() : focus()!.value }}</text>
						<text [attr.x]="center.x" [attr.y]="center.y + 18" font-size="11" fill="var(--muted)">{{ focus() === undefined ? 'total' : focus()!.name }}</text>
					</g>
				}
			</svg>
			<div class="grid" style="gap: 6px">
				<lx-chart-legend [names]="names()" />
				<span class="small muted">{{ focus() === undefined ? 'Clique numa fatia para destacar.' : focus()!.name + ': ' + percent() + '% do total' }}</span>
			</div>
		</div>
	`,
})
export class PieChartView {
	readonly slices = input.required<readonly TSlice[]>()
	readonly donut = input.required<boolean>()
	readonly animated = input.required<boolean>()
	readonly size = SIZE
	readonly center = CENTER
	readonly strokeWidth = RADIUS * (1 - HOLE_RATIO)
	readonly selected = signal<number | undefined>(undefined)
	readonly progress = createIntro(
		() => `${this.slices().length}-${this.donut()}`,
		() => this.animated(),
	)
	readonly names = computed(() => this.slices().map((slice) => slice.name))
	readonly total = computed(() => this.slices().reduce((sum, slice) => sum + slice.value, 0))
	readonly focus = computed(() => (this.selected() === undefined ? undefined : this.slices()[this.selected()!]))
	readonly percent = computed(() => Math.round(((this.focus()?.value ?? 0) / this.total()) * 100))
	readonly arcs = computed(() => {
		const sweeps = this.slices().map((slice) => (slice.value / this.total()) * FULL_TURN * this.progress())
		return this.slices().map((slice, index) => {
			const start = sweeps.slice(0, index).reduce((sum, sweep) => sum + sweep, 0)
			const end = start + Math.max(0, sweeps[index] - GAP_DEGREES)
			return { name: slice.name, index, color: SERIES_COLORS[index % SERIES_COLORS.length], path: this.pathOf(index, start, end) }
		})
	})

	pathOf(index: number, start: number, end: number): string {
		const middle = PathBuilder.polar(CENTER, this.selected() === index ? 10 : 0, (start + end) / 2)
		const origin = { x: CENTER.x + (middle.x - CENTER.x), y: CENTER.y + (middle.y - CENTER.y) }
		return this.donut() ? PathBuilder.arc(origin, (RADIUS * (1 + HOLE_RATIO)) / 2, start, end) : PathBuilder.slice(origin, RADIUS, start, end)
	}

	toggleSelection(index: number): void {
		this.selected.set(this.selected() === index ? undefined : index)
	}
}
