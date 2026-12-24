import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import { RadioGroup, Slider, Switch } from '@lotexiu/typescript'
import { activityGrid, categoryTotals, monthlySeries, radarSeries, scatterPoints } from '@lotexiu/atlas/ui/charts/datasets'
import { BarChartView } from '../../ui/charts/bar-chart'
import { GaugeChartView, HeatmapChartView, RadarChartView, RealtimeChartView, ScatterChartView } from '../../ui/charts/other-charts'
import { PieChartView } from '../../ui/charts/pie-chart'
import { SeriesChartView } from '../../ui/charts/series-chart'
import { RadioGroupView, SliderView, SwitchView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import { CHARTS } from '@lotexiu/atlas/apps/graficos/catalog'
import type { TChartEntry } from '@lotexiu/atlas/apps/graficos/catalog'

const GAUGE_LABELS: Readonly<Record<string, { offset: number; label: string }>> = { cpu: { offset: 11, label: 'Processador' }, memory: { offset: 47, label: 'Memória' }, disk: { offset: 83, label: 'Disco' } }

@Component({
	selector: 'lx-charts-lab',
	imports: [BarChartView, GaugeChartView, HeatmapChartView, IconView, PieChartView, RadarChartView, RadioGroupView, RealtimeChartView, ScatterChartView, SeriesChartView, SliderView, SwitchView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: grid; grid-template-columns: 190px minmax(0, 1fr); height: 100%">
			<nav class="grid" style="align-content: start; padding: var(--gap); gap: 4px; border-right: var(--border-width) solid var(--outline); overflow: auto" aria-label="Tipos de gráfico">
				@for (chart of charts; track chart.id) {
					<button type="button" class="btn" [attr.data-kind]="chart.id === entry().id ? 'primary' : null" style="justify-content: flex-start" (click)="chartId.set(chart.id)">
						<lx-icon [name]="chart.icon" [size]="16" />
						{{ chart.title }}
					</button>
				}
			</nav>
			<div class="page" style="overflow: auto; min-width: 0">
				<div>
					<h1>{{ entry().title }}</h1>
					<p class="muted small">{{ entry().summary }}</p>
				</div>
				<div class="row">
					@if (variantKeys().length > 1) {
						@for (identifier of [entry().id]; track identifier) {
							<lx-radio-group [control]="variants()" label="Variação" />
						}
					}
					<label class="row small"><lx-switch [control]="animated" label="Animar" /> animar</label>
					@if (entry().id === 'tempo-real') {
						<button class="btn" data-size="small" (click)="running.set(!running())">{{ running() ? 'pausar' : 'continuar' }}</button>
					} @else {
						<div class="row" style="width: 240px; flex-wrap: nowrap"><span class="small muted">dados</span><lx-slider [control]="seed" label="Semente dos dados" /></div>
					}
				</div>
				<div class="card">
					@switch (entry().id) {
						@case ('linha') {
							<lx-series-chart [series]="monthly()" [mode]="lineMode()" [smooth]="true" [animated]="animatedValue()" />
						}
						@case ('barras') {
							<lx-bar-chart [slices]="categories()" [horizontal]="variant() === 'horizontal'" [animated]="animatedValue()" />
						}
						@case ('pizza') {
							<lx-pie-chart [slices]="categories()" [donut]="variant() === 'donut'" [animated]="animatedValue()" />
						}
						@case ('medidor') {
							<lx-gauge-chart [value]="gaugeValue()" [label]="gauge().label" />
						}
						@case ('radar') {
							<lx-radar-chart [series]="radar()" [animated]="animatedValue()" />
						}
						@case ('dispersao') {
							<lx-scatter-chart [points]="scatter()" [animated]="animatedValue()" />
						}
						@case ('calor') {
							<lx-heatmap-chart [grid]="activity()" [animated]="animatedValue()" />
						}
						@default {
							<lx-realtime-chart [running]="running()" />
						}
					}
				</div>
				<div class="row small">
					@for (library of entry().libraries; track library) {
						<span class="badge">{{ library }}</span>
					}
				</div>
				<pre class="code">{{ entry().code }}</pre>
			</div>
		</div>
	`,
})
export class ChartsLabView {
	readonly charts = CHARTS
	readonly chartId = signal(CHARTS[0].id)
	readonly running = signal(true)
	readonly seed = new Slider({ min: 1, max: 40, step: 1, value: 7 })
	readonly animated = new Switch({ value: true })
	readonly seedValue = fromReactive(this.seed.value)
	readonly animatedValue = fromReactive(this.animated.value)
	readonly entry = computed<TChartEntry>(() => CHARTS.find((chart) => chart.id === this.chartId()) ?? CHARTS[0])
	readonly variantKeys = computed(() => Object.keys(this.entry().variants))
	readonly variants = computed(() => {
		const entry = this.entry()
		const keys = Object.keys(entry.variants)
		return new RadioGroup<string, string>({ items: keys, label: (key) => entry.variants[key], value: keys[0] })
	})
	readonly variantValue = track(this.variants, (group) => group.value())
	readonly variant = computed(() => this.variantValue() ?? this.variantKeys()[0])
	readonly monthly = computed(() => monthlySeries(this.seedValue()))
	readonly categories = computed(() => categoryTotals(this.seedValue()))
	readonly radar = computed(() => radarSeries(this.seedValue()))
	readonly scatter = computed(() => scatterPoints(this.seedValue()))
	readonly activity = computed(() => activityGrid(this.seedValue()))
	readonly gauge = computed(() => GAUGE_LABELS[this.variant()] ?? GAUGE_LABELS['cpu'])
	readonly gaugeValue = computed(() => (this.seedValue() * 37 + this.gauge().offset) % 100)
	readonly lineMode = computed(() => this.variant() as 'line' | 'area' | 'stacked')
}
