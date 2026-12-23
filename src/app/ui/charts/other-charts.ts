import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { LinearScale, PathBuilder, ScaleUtils, Series, Spring, ValueNoise } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import { RADAR_AXIS_NAMES } from '@lotexiu/atlas/ui/charts/datasets'
import type { TPoint2D, TSeriesData } from '@lotexiu/atlas/ui/charts/datasets'
import { SERIES_COLORS, WEEKDAY_LABELS } from '@lotexiu/atlas/ui/charts/palette'
import { whileElementVisible } from '@lotexiu/atlas/ui/while-visible'
import { LxSize } from '../bindings'
import { ChartLegendView, ChartTooltipView } from './chart-parts'
import { createIntro } from './intro'
import { LineChartView } from './line-chart'

const GAUGE = { width: 320, height: 220, startAngle: -120, endAngle: 120, radius: 110 }
const GAUGE_CENTER = { x: GAUGE.width / 2, y: GAUGE.height / 2 + 20 }
const GAUGE_ZONES = [
	{ from: 0, until: 0.6, color: 'var(--success)' },
	{ from: 0.6, until: 0.85, color: 'var(--warning)' },
	{ from: 0.85, until: 1, color: 'var(--danger)' },
]

@Component({
	selector: 'lx-gauge-chart',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<svg [attr.width]="gauge.width" [attr.height]="gauge.height" role="img" [attr.aria-label]="label() + ': ' + rounded()" style="max-width: 100%">
			@for (zone of zones; track zone.until) {
				<path [attr.d]="arcBetween(zone.from, zone.until)" fill="none" [attr.stroke]="zone.color" stroke-width="14" opacity="0.35" />
			}
			<path [attr.d]="arcBetween(0, minimumRatio())" fill="none" stroke="var(--accent)" stroke-width="14" stroke-linecap="round" />
			<line [attr.x1]="center.x" [attr.y1]="center.y" [attr.x2]="needleTip().x" [attr.y2]="needleTip().y" stroke="var(--text)" stroke-width="3" stroke-linecap="round" />
			<circle [attr.cx]="center.x" [attr.cy]="center.y" r="8" fill="var(--text)" />
			<text [attr.x]="center.x" [attr.y]="center.y + 44" text-anchor="middle" font-size="28" font-weight="700" fill="var(--text)">{{ currentRounded() }}</text>
			<text [attr.x]="center.x" [attr.y]="center.y + 62" text-anchor="middle" font-size="11" fill="var(--muted)">{{ label() }}</text>
		</svg>
	`,
})
export class GaugeChartView {
	readonly value = input.required<number>()
	readonly maximum = input(100)
	readonly label = input.required<string>()
	readonly gauge = GAUGE
	readonly center = GAUGE_CENTER
	readonly zones = GAUGE_ZONES
	readonly spring = new Spring(0, { stiffness: 90, damping: 9 })
	readonly springValue = fromReactive(this.spring.value)
	readonly ratio = computed(() => Math.max(0, Math.min(1, this.springValue() / this.maximum())))
	readonly minimumRatio = computed(() => Math.max(0.001, this.ratio()))
	readonly rounded = computed(() => Math.round(this.value()))
	readonly currentRounded = computed(() => Math.round(this.springValue()))
	readonly needleTip = computed(() => PathBuilder.polar(GAUGE_CENTER, GAUGE.radius - 18, this.angleOf(this.ratio())))

	constructor() {
		effect(() => this.spring.set(this.value()))
	}

	angleOf(fraction: number): number {
		return GAUGE.startAngle + (GAUGE.endAngle - GAUGE.startAngle) * fraction
	}

	arcBetween(from: number, until: number): string {
		return PathBuilder.arc(GAUGE_CENTER, GAUGE.radius, this.angleOf(from), this.angleOf(until))
	}
}

const HEAT = { top: 8, left: 36, bottom: 22, gap: 3, hours: 24, height: 240 }

@Component({
	selector: 'lx-heatmap-chart',
	imports: [LxSize],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid" style="gap: 6px">
			<div [lxSize]="size" style="width: 100%; min-width: 0; overflow: hidden">
				<svg [attr.width]="width()" [attr.height]="heat.height" role="img" aria-label="Mapa de calor de atividade">
					@for (row of grid(); track $index; let day = $index) {
						<g>
							<text [attr.x]="heat.left - 8" [attr.y]="heat.top + cellHeight() * (day + 0.5) + 4" text-anchor="end" font-size="10" fill="var(--muted)">{{ weekdays[day] }}</text>
							@for (value of row; track $index; let hour = $index) {
								<path
									[attr.d]="cellPath(day, hour)"
									fill="var(--accent)"
									[attr.opacity]="(0.08 + value * 0.92) * progress()"
									[attr.stroke]="hovered()?.day === day && hovered()?.hour === hour ? 'var(--text)' : 'none'"
									role="presentation"
									(pointerenter)="hovered.set({ day, hour })"
									(pointerleave)="hovered.set(undefined)"
								/>
							}
						</g>
					}
					@for (hour of hourLabels; track hour) {
						<text [attr.x]="heat.left + cellWidth() * (hour + 0.5)" [attr.y]="heat.height - 6" text-anchor="middle" font-size="10" fill="var(--muted)">{{ hour }}h</text>
					}
				</svg>
			</div>
			<span class="small muted">{{ description() }}</span>
		</div>
	`,
})
export class HeatmapChartView {
	readonly grid = input.required<readonly (readonly number[])[]>()
	readonly animated = input.required<boolean>()
	readonly heat = HEAT
	readonly weekdays = WEEKDAY_LABELS
	readonly hourLabels = [0, 6, 12, 18, 23]
	readonly size = signal({ width: 400, height: 0 })
	readonly hovered = signal<{ day: number; hour: number } | undefined>(undefined)
	readonly progress = createIntro(
		() => this.grid().length,
		() => this.animated(),
	)
	readonly width = computed(() => Math.max(10, Math.floor(this.size().width)))
	readonly cellWidth = computed(() => (this.width() - HEAT.left - 8) / HEAT.hours)
	readonly cellHeight = computed(() => (HEAT.height - HEAT.top - HEAT.bottom) / this.grid().length)
	readonly description = computed(() => {
		const cell = this.hovered()
		return cell === undefined ? 'Passe o mouse sobre uma célula.' : `${WEEKDAY_LABELS[cell.day]} às ${cell.hour}h: ${Math.round(this.grid()[cell.day][cell.hour] * 100)}% de atividade`
	})

	cellPath(day: number, hour: number): string {
		return PathBuilder.roundedRect(HEAT.left + this.cellWidth() * hour + HEAT.gap / 2, HEAT.top + this.cellHeight() * day + HEAT.gap / 2, this.cellWidth() - HEAT.gap, this.cellHeight() - HEAT.gap, 4)
	}
}

const RADAR = { size: 340, radius: 110, rings: 4, fullTurn: 360 }
const RADAR_CENTER = { x: RADAR.size / 2, y: RADAR.size / 2 }

@Component({
	selector: 'lx-radar-chart',
	imports: [ChartLegendView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid" style="justify-items: center; gap: 8px">
			<lx-chart-legend [names]="names()" />
			<svg [attr.width]="radar.size" [attr.height]="radar.size" role="img" aria-label="Gráfico de radar">
				@for (ring of rings; track ring) {
					<path [attr.d]="ringPath((ring + 1) / radar.rings)" fill="none" stroke="var(--outline)" opacity="0.7" />
				}
				@for (axis of axes(); track axis.name) {
					<g>
						<line [attr.x1]="center.x" [attr.y1]="center.y" [attr.x2]="axis.edge.x" [attr.y2]="axis.edge.y" stroke="var(--outline)" opacity="0.7" />
						<text [attr.x]="axis.label.x" [attr.y]="axis.label.y + 4" text-anchor="middle" font-size="11" fill="var(--text)">{{ axis.name }}</text>
					</g>
				}
				@for (shape of shapes(); track shape.name) {
					<g>
						<path [attr.d]="shape.path" [attr.fill]="shape.color" opacity="0.22" />
						<path [attr.d]="shape.path" fill="none" [attr.stroke]="shape.color" stroke-width="2.5" stroke-linejoin="round" />
						@for (point of shape.points; track $index) {
							<circle [attr.cx]="point.x" [attr.cy]="point.y" r="3.5" [attr.fill]="shape.color" />
						}
					</g>
				}
			</svg>
		</div>
	`,
})
export class RadarChartView {
	readonly series = input.required<readonly TSeriesData[]>()
	readonly animated = input.required<boolean>()
	readonly radar = RADAR
	readonly center = RADAR_CENTER
	readonly rings = Array.from({ length: RADAR.rings }, (_unused, index) => index)
	readonly progress = createIntro(
		() => this.series().length,
		() => this.animated(),
	)
	readonly names = computed(() => this.series().map((entry) => entry.name))
	readonly axes = computed(() =>
		RADAR_AXIS_NAMES.map((name, index) => ({ name, edge: PathBuilder.polar(RADAR_CENTER, RADAR.radius, this.angleOf(index)), label: PathBuilder.polar(RADAR_CENTER, RADAR.radius + 24, this.angleOf(index)) })),
	)
	readonly shapes = computed(() =>
		this.series().map((entry, index) => {
			const points: TPoint[] = entry.values.map((value, axis) => PathBuilder.polar(RADAR_CENTER, ((RADAR.radius * value) / 100) * this.progress(), this.angleOf(axis)))
			return { name: entry.name, color: SERIES_COLORS[index % SERIES_COLORS.length], points, path: PathBuilder.polygon(points) }
		}),
	)

	angleOf(index: number): number {
		return (RADAR.fullTurn / RADAR_AXIS_NAMES.length) * index
	}

	ringPath(fraction: number): string {
		return PathBuilder.polygon(RADAR_AXIS_NAMES.map((_name, index) => PathBuilder.polar(RADAR_CENTER, RADAR.radius * fraction, this.angleOf(index))))
	}
}

const SCATTER = { top: 12, right: 14, bottom: 28, left: 40, ticks: 5 }

@Component({
	selector: 'lx-scatter-chart',
	imports: [ChartTooltipView, LxSize],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [lxSize]="size" style="position: relative; width: 100%; min-width: 0">
			<svg [attr.width]="width()" [attr.height]="height()" role="img" aria-label="Gráfico de dispersão" style="display: block">
				@for (tick of verticalTicks(); track tick.value) {
					<g>
						<line [attr.x1]="scatter.left" [attr.x2]="width() - scatter.right" [attr.y1]="tick.position" [attr.y2]="tick.position" stroke="var(--outline)" stroke-dasharray="3 4" opacity="0.6" />
						<text [attr.x]="scatter.left - 6" [attr.y]="tick.position + 4" text-anchor="end" font-size="10" fill="var(--muted)">{{ tick.value }}</text>
					</g>
				}
				@for (tick of horizontalTicks(); track tick.value) {
					<text [attr.x]="tick.position" [attr.y]="height() - 8" text-anchor="middle" font-size="10" fill="var(--muted)">{{ tick.value }}</text>
				}
				@for (point of points(); track $index; let index = $index) {
					<circle
						[attr.cx]="horizontal().map(point.x)"
						[attr.cy]="vertical().map(point.y)"
						[attr.r]="point.size * progress() * (hovered() === index ? 1.4 : 1)"
						fill="var(--accent)"
						[attr.opacity]="hovered() === undefined || hovered() === index ? 0.75 : 0.3"
						stroke="var(--surface)"
						role="presentation"
						(pointerenter)="hovered.set(index)"
						(pointerleave)="hovered.set(undefined)"
					/>
				}
			</svg>
			@if (hovered(); as index) {
				<lx-chart-tooltip [x]="horizontal().map(points()[index].x)" [y]="vertical().map(points()[index].y) - 8">x {{ points()[index].x.toFixed(1) }} · y {{ points()[index].y.toFixed(1) }}</lx-chart-tooltip>
			}
		</div>
	`,
})
export class ScatterChartView {
	readonly points = input.required<readonly TPoint2D[]>()
	readonly animated = input.required<boolean>()
	readonly height = input(300)
	readonly scatter = SCATTER
	readonly size = signal({ width: 400, height: 0 })
	readonly hovered = signal<number | undefined>(undefined)
	readonly progress = createIntro(
		() => this.points().length,
		() => this.animated(),
	)
	readonly width = computed(() => Math.max(10, Math.floor(this.size().width)))
	readonly horizontalRange = computed(() => ScaleUtils.nice(Math.min(...this.points().map((point) => point.x)), Math.max(...this.points().map((point) => point.x)), SCATTER.ticks))
	readonly verticalRange = computed(() => ScaleUtils.nice(Math.min(...this.points().map((point) => point.y)), Math.max(...this.points().map((point) => point.y)), SCATTER.ticks))
	readonly horizontal = computed(() => new LinearScale([this.horizontalRange()[0], this.horizontalRange()[1]], [SCATTER.left, this.width() - SCATTER.right]))
	readonly vertical = computed(() => new LinearScale([this.verticalRange()[0], this.verticalRange()[1]], [this.height() - SCATTER.bottom, SCATTER.top]))
	readonly horizontalTicks = computed(() => this.horizontal().ticks(SCATTER.ticks).map((value) => ({ value, position: this.horizontal().map(value) })))
	readonly verticalTicks = computed(() => this.vertical().ticks(SCATTER.ticks).map((value) => ({ value, position: this.vertical().map(value) })))
}

const SAMPLE_INTERVAL = 120
const SAMPLES_KEPT = 90

@Component({
	selector: 'lx-realtime-chart',
	imports: [LineChartView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<lx-line-chart [values]="values()" [height]="260" [minimum]="0" [maximum]="100" unit="%" [threshold]="85" />
			<div class="row small">
				<span class="badge">mín {{ summary().minimum.toFixed(1) }}</span>
				<span class="badge">média {{ summary().mean.toFixed(1) }}</span>
				<span class="badge">máx {{ summary().maximum.toFixed(1) }}</span>
				<span class="badge" data-tone="success">p95 {{ summary().p95.toFixed(1) }}</span>
			</div>
		</div>
	`,
})
export class RealtimeChartView {
	readonly running = input.required<boolean>()
	readonly series = new Series(SAMPLES_KEPT)
	readonly noise = new ValueNoise(11)
	readonly values = fromReactive(this.series.values)
	readonly summary = fromReactive(this.series.summary)
	readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
	#step = 0

	constructor() {
		effect((onCleanup) => {
			if (!this.running()) return
			onCleanup(whileElementVisible(this.#element, () => {
				const handle = window.setInterval(() => {
					this.#step += 1
					this.series.push(40 + this.noise.fractal(this.#step * 0.08, 0.5, { octaves: 3 }) * 50)
				}, SAMPLE_INTERVAL)
				return () => window.clearInterval(handle)
			}))
		})
	}
}
