import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import type { Type } from '@angular/core'
import { NgComponentOutlet } from '@angular/common'
import { fromReactive, track } from '@lotexiu/angular'
import { Select, signal as reactiveSignal, Switch, Tabs } from '@lotexiu/typescript'
import type { TManagedWindow } from '@lotexiu/typescript'
import { BENCHMARKS, measureOperationsPerSecond } from '@lotexiu/atlas/apps/monitor/benchmarks'
import type { TBenchmarkMessage } from '@lotexiu/atlas/apps/monitor/benchmarks.worker'
import { METRICS_REFRESH_CHOICES } from '@lotexiu/atlas/core/declarations'
import { desk } from '@lotexiu/atlas/core/desk'
import { backgroundCost, domNodes, effectCost, frameTime, framesPerSecond, heapMegabytes, longFrames, longTaskMilliseconds, longTasks, memorySupported, metricsRefresh, totalFrames } from '@lotexiu/atlas/core/metrics'
import { profileSnapshot } from '@lotexiu/atlas/core/profiles'
import type { TRenderProfile } from '@lotexiu/atlas/core/profiles'
import { liveBlurLimit } from '@lotexiu/atlas/core/quality'
import { reportRender, threadCostOf, threads } from '@lotexiu/atlas/core/threads'
import type { TThreadInfo } from '@lotexiu/atlas/core/threads'
import { EFFECT_CHOICE_BY_ID, mouseEffect } from '@lotexiu/atlas/effects/registry'
import { deskTheme, styleInfos } from '@lotexiu/atlas/themes/engine'
import type { TAppWindowData } from '@lotexiu/atlas/core/types'
import { LineChartView } from '../../ui/charts/line-chart'
import { SelectView } from '../../ui/choice-controls'
import { SwitchView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import { TabsView } from '../../ui/navigation-controls'
import { createBenchmarksWorker } from '@lotexiu/atlas/apps/monitor/create-benchmarks-worker'

const FRAME_BUDGET = 16.7
const BACKGROUND_BUDGET = 4
const COST_BUDGET = 4
const WORKER_KIND = 'worker'
const MILLION = 1e6
const THOUSAND = 1e3
const THREAD_LABELS: Readonly<Record<string, string>> = { worker: 'thread separada (Worker)', main: 'thread principal' }

const formatMilliseconds = (value: number) => (Number.isNaN(value) ? '—' : `${value.toFixed(2)} ms`)
const formatRate = (value: number) => (value >= MILLION ? `${(value / MILLION).toFixed(1)} M` : value >= THOUSAND ? `${(value / THOUSAND).toFixed(0)} k` : value.toFixed(0))

@Component({
	selector: 'lx-monitor-overview',
	imports: [LineChartView, SelectView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<div class="row" style="justify-content: flex-end">
				<span class="small muted">Gráficos atualizam a cada</span>
				<div style="width: 220px"><lx-select [control]="refreshControl" label="Taxa de atualização dos gráficos" /></div>
			</div>
			<div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(120px, 1fr))">
				<div class="card stat"><span class="muted small">Quadros/s</span><strong>{{ rate() === undefined ? '—' : roundedRate() }}</strong></div>
				<div class="card stat"><span class="muted small">Tempo do quadro (p95)</span><strong>{{ summaryText() }}</strong></div>
				<div class="card stat"><span class="muted small">Quadros longos</span><strong>{{ longCount() }} <span class="muted small">/ {{ total() }}</span></strong></div>
				<div class="card stat"><span class="muted small">Janelas</span><strong>{{ windows().length }}</strong></div>
			</div>
			<div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(340px, 1fr))">
			<div class="card"><h3>Tempo de cada quadro (ms) — meta {{ budget }} ms</h3><lx-line-chart [values]="times()" [minimum]="0" [maximum]="50" unit=" ms" [threshold]="budget" [smooth]="false" color="var(--warning)" /></div>
			<div class="card"><h3>Quadros por segundo</h3><lx-line-chart [values]="rates()" [minimum]="0" [maximum]="70" color="var(--success)" /></div>
			<div class="card">
				<h3>Memória do JavaScript (MB)</h3>
				@if (supported()) {
					<lx-line-chart [values]="heap()" unit=" MB" />
				} @else {
					<p class="muted small">Este navegador não expõe <span class="mono">performance.memory</span> (só o Chromium expõe).</p>
				}
			</div>
			</div>
		</div>
	`,
})
export class MonitorOverviewView {
	readonly budget = FRAME_BUDGET
	readonly times = fromReactive(frameTime.values)
	readonly rates = fromReactive(framesPerSecond.values)
	readonly heap = fromReactive(heapMegabytes.values)
	readonly summary = fromReactive(frameTime.summary)
	readonly rate = fromReactive(framesPerSecond.latest)
	readonly longCount = fromReactive(longFrames)
	readonly total = fromReactive(totalFrames)
	readonly supported = fromReactive(memorySupported)
	readonly windows = fromReactive(desk.windows)
	readonly refreshControl = new Select<unknown, string>({ items: METRICS_REFRESH_CHOICES.map((choice) => ({ value: choice.value, label: choice.label })), value: metricsRefresh })
	readonly roundedRate = computed(() => Math.round(this.rate() ?? 0))
	readonly summaryText = computed(() => (Number.isNaN(this.summary().p95) ? '—' : `${this.summary().p95.toFixed(1)} ms`))
}

type TProcessRow = { readonly managed: TManagedWindow<TAppWindowData>; readonly profile: TRenderProfile | undefined; readonly share: number }

@Component({
	selector: 'tr[lxProcessRow]',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<td><strong>{{ row().managed.data.app.title }}</strong></td>
		<td class="mono">{{ row().profile?.renders ?? 0 }}</td>
		<td class="mono">{{ lastText() }}</td>
		<td class="mono">{{ averageText() }}</td>
		<td class="mono">{{ totalText() }}</td>
		<td style="min-width: 80px"><div style="height: 8px; background: var(--outline); border-radius: 999px"><div [style.width.%]="row().share" style="height: 100%; background: var(--accent); border-radius: 999px"></div></div></td>
		<td class="small muted">{{ row().managed.data.app.libraries.length }}</td>
	`,
})
export class ProcessRowView {
	readonly row = input.required<TProcessRow>()
	readonly lastText = computed(() => (this.row().profile === undefined ? '—' : `${this.row().profile!.lastMilliseconds.toFixed(1)} ms`))
	readonly averageText = computed(() => {
		const profile = this.row().profile
		return profile === undefined || profile.renders === 0 ? '—' : `${(profile.totalMilliseconds / profile.renders).toFixed(1)} ms`
	})
	readonly totalText = computed(() => (this.row().profile === undefined ? '—' : `${this.row().profile!.totalMilliseconds.toFixed(0)} ms`))
}

@Component({
	selector: 'lx-monitor-processes',
	imports: [ProcessRowView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<p class="muted small">Cada janela é observada pelas mudanças que o Angular aplica no DOM dela: quantas atualizações recebeu e quanto custou o recálculo de layout de cada uma. Quem atualiza demais aparece no topo.</p>
			<div class="card" style="overflow: auto">
				<table style="width: 100%; border-collapse: collapse; font-size: 12px">
					<thead><tr class="muted" style="text-align: left"><th>Janela</th><th>Atualizações</th><th>Última</th><th>Média</th><th>Total</th><th>Parte</th><th>Libs</th></tr></thead>
					<tbody>
						@for (row of rows(); track row.managed.id) {
							<tr lxProcessRow [row]="row"></tr>
						}
					</tbody>
				</table>
			</div>
		</div>
	`,
})
export class MonitorProcessesView {
	readonly windows = fromReactive(desk.windows)
	readonly profiles = fromReactive(profileSnapshot)
	readonly rows = computed<TProcessRow[]>(() => {
		const profiles = this.profiles()
		const withProfile = this.windows().map((managed) => ({ managed, profile: profiles.get(managed.data.app.id) }))
		const grandTotal = withProfile.reduce((sum, entry) => sum + (entry.profile?.totalMilliseconds ?? 0), 0)
		return withProfile
			.map((entry) => ({ ...entry, share: grandTotal === 0 ? 0 : ((entry.profile?.totalMilliseconds ?? 0) / grandTotal) * 100 }))
			.sort((left, right) => (right.profile?.totalMilliseconds ?? 0) - (left.profile?.totalMilliseconds ?? 0))
	})
}

@Component({
	selector: 'lx-monitor-resources',
	imports: [LineChartView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<div class="card">
				<h3>Em uso agora</h3>
				<div class="row small">
					<span class="badge">estilo: {{ info()?.label ?? style().name }}</span>
					<span class="badge">modo: {{ mode() }}</span>
					<span class="badge">efeito: {{ effectLabel() }}</span>
					<span class="badge">{{ tokenCount() }} variáveis CSS</span>
					<span class="badge">fundo desenhado em: {{ threadLabel('background') }}</span>
					<span class="badge">efeito desenhado em: {{ threadLabel('effect') }}</span>
					<span class="badge">janelas com desfoque ao vivo: {{ liveLimit() }} (ajusta sozinho conforme o fps)</span>
					<span class="badge">animações: {{ adjustments().animated ? 'ligadas' : 'desligadas' }}</span>
				</div>
			</div>
			<div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(130px, 1fr))">
				<div class="card stat"><span class="muted small">Fundo (p95)</span><strong>{{ format(backgroundSummary().p95) }}</strong></div>
				<div class="card stat"><span class="muted small">Efeito do mouse (p95)</span><strong>{{ format(effectSummary().p95) }}</strong></div>
				<div class="card stat"><span class="muted small">Elementos no DOM</span><strong>{{ lastNodes() }}</strong></div>
				<div class="card stat"><span class="muted small">Tarefas longas</span><strong>{{ longCount() }}</strong><span class="muted small">pior {{ format(longSummary().maximum) }}</span></div>
			</div>
			<div class="card">
				<h3>Custo de desenhar o fundo animado (ms por quadro, medido onde ele roda)</h3>
				<lx-line-chart [values]="backgroundValues()" [minimum]="0" [maximum]="backgroundMaximum()" unit=" ms" [threshold]="budget" [smooth]="false" />
			</div>
			<div class="card">
				<h3>Custo do efeito do mouse (ms por quadro, medido onde ele roda)</h3>
				@if (effectValues().length === 0) {
					<p class="muted small">Nenhum efeito ligado. Ative um no botão de brilhos da barra de tarefas.</p>
				} @else {
					<lx-line-chart [values]="effectValues()" [minimum]="0" [maximum]="effectMaximum()" unit=" ms" [threshold]="budget" [smooth]="false" color="var(--success)" />
				}
			</div>
			<div class="card"><h3>Elementos no DOM</h3><lx-line-chart [values]="nodes()" [formatValue]="formatCount" color="var(--warning)" /></div>
			<p class="small muted">Fundo e efeito são desenhados num Worker, com OffscreenCanvas: o custo mostrado acontece em outra thread e não trava a interface. Sem suporte do navegador, o desenho volta para a thread principal e o selo acima avisa.</p>
		</div>
	`,
})
export class MonitorResourcesView {
	readonly budget = BACKGROUND_BUDGET
	readonly style = fromReactive(deskTheme.style)
	readonly mode = fromReactive(deskTheme.mode)
	readonly tokens = fromReactive(deskTheme.tokens)
	readonly adjustments = fromReactive(deskTheme.activeAdjustments)
	readonly effectId = fromReactive(mouseEffect)
	readonly backgroundValues = fromReactive(backgroundCost.values)
	readonly backgroundSummary = fromReactive(backgroundCost.summary)
	readonly effectValues = fromReactive(effectCost.values)
	readonly effectSummary = fromReactive(effectCost.summary)
	readonly running = fromReactive(threads)
	readonly liveLimit = fromReactive(liveBlurLimit)
	readonly nodes = fromReactive(domNodes.values)
	readonly longCount = fromReactive(longTasks)
	readonly longSummary = fromReactive(longTaskMilliseconds.summary)
	readonly info = computed(() => styleInfos.find((entry) => entry.id === this.style().name))
	readonly effectLabel = computed(() => EFFECT_CHOICE_BY_ID.get(this.effectId())?.label ?? 'nenhum')
	readonly tokenCount = computed(() => Object.keys(this.tokens()).length)
	readonly lastNodes = computed(() => this.nodes().at(-1) ?? '—')
	readonly backgroundMaximum = computed(() => Math.max(BACKGROUND_BUDGET, this.backgroundSummary().maximum || 0))
	readonly effectMaximum = computed(() => Math.max(BACKGROUND_BUDGET, this.effectSummary().maximum || 0))
	readonly formatCount = (value: number) => String(Math.round(value))

	threadLabel(layer: string): string {
		return THREAD_LABELS[this.running()[layer]?.kind] ?? 'desligado'
	}

	format(value: number): string {
		return formatMilliseconds(value)
	}
}

@Component({
	selector: 'lx-thread-card',
	imports: [LineChartView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="card">
			<div class="row">
				<h3 class="grow">{{ info().label }}</h3>
				<span class="badge" [attr.data-tone]="isWorker() ? 'success' : 'warning'">{{ isWorker() ? 'Worker (thread própria)' : 'thread principal' }}</span>
			</div>
			<p class="muted small">{{ info().role }}. Programa: <span class="mono">{{ info().program }}</span></p>
			<div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(110px, 1fr))">
				<div class="stat"><span class="muted small">Quadros/s</span><strong>{{ info().framesPerSecond === 0 ? '—' : roundedRate() }}</strong></div>
				<div class="stat"><span class="muted small">Custo médio</span><strong>{{ format(info().averageMilliseconds) }}</strong></div>
				<div class="stat"><span class="muted small">Custo (p95)</span><strong>{{ format(summary().p95) }}</strong></div>
				<div class="stat"><span class="muted small">Mensagens enviadas</span><strong>{{ info().messagesSent }}</strong></div>
			</div>
			@if (costs().length > 0) {
				<lx-line-chart [values]="costs()" [minimum]="0" [maximum]="maximum()" unit=" ms" [threshold]="budget" [smooth]="false" [height]="80" />
			}
		</div>
	`,
})
export class ThreadCardView {
	readonly info = input.required<TThreadInfo>()
	readonly budget = COST_BUDGET
	readonly series = computed(() => threadCostOf(this.info().id))
	readonly costs = track(this.series, (series) => series.values())
	readonly summary = track(this.series, (series) => series.summary())
	readonly isWorker = computed(() => this.info().kind === WORKER_KIND)
	readonly roundedRate = computed(() => Math.round(this.info().framesPerSecond))
	readonly maximum = computed(() => Math.max(COST_BUDGET, this.summary().maximum || 0))

	format(value: number): string {
		return formatMilliseconds(value)
	}
}

@Component({
	selector: 'lx-monitor-threads',
	imports: [LineChartView, ThreadCardView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<div class="row small">
				<span class="badge">núcleos lógicos: {{ cores ?? '—' }}</span>
				<span class="badge">threads de trabalho ativas: {{ workerCount() }}</span>
				<span class="badge">OffscreenCanvas: {{ offscreen }}</span>
			</div>
			<div class="card">
				<div class="row"><h3 class="grow">Thread principal</h3><span class="badge">interface, Angular, DOM, eventos</span></div>
				<div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(120px, 1fr))">
					<div class="stat"><span class="muted small">Quadros/s</span><strong>{{ rate() === undefined ? '—' : roundedRate() }}</strong></div>
					<div class="stat"><span class="muted small">Quadro (p95)</span><strong>{{ format(frameSummary().p95) }}</strong></div>
					<div class="stat"><span class="muted small">Tarefas longas</span><strong>{{ longCount() }}</strong><span class="muted small">pior {{ format(longSummary().maximum) }}</span></div>
				</div>
				<lx-line-chart [values]="rateValues()" [minimum]="0" [maximum]="150" color="var(--success)" [height]="80" />
			</div>
			@if (entries().length === 0) {
				<p class="muted small">Nenhum fundo animado ou efeito ligado agora; só a thread principal trabalha.</p>
			}
			@for (entry of entries(); track entry.id) {
				<lx-thread-card [info]="entry" />
			}
			<div class="card">
				<h3>Como as threads conversam</h3>
				<p class="small muted">A thread principal cria o <span class="mono">&lt;canvas&gt;</span>, entrega o controle dele ao Worker (<span class="mono">transferControlToOffscreen</span>, sem cópia) e depois só manda objetos pequenos por <span class="mono">postMessage</span>: posição do mouse, clique, cor do tema, novo tamanho. O Worker desenha sozinho e devolve a cada meio segundo o custo médio e os quadros por segundo. O programa a desenhar vai só pelo nome, porque o código dele já está dentro do arquivo do Worker.</p>
			</div>
		</div>
	`,
})
export class MonitorThreadsView {
	readonly cores = typeof navigator === 'undefined' ? undefined : navigator.hardwareConcurrency
	readonly offscreen = typeof OffscreenCanvas === 'undefined' ? 'indisponível' : 'disponível'
	readonly running = fromReactive(threads)
	readonly rate = fromReactive(framesPerSecond.latest)
	readonly frameSummary = fromReactive(frameTime.summary)
	readonly longCount = fromReactive(longTasks)
	readonly longSummary = fromReactive(longTaskMilliseconds.summary)
	readonly rateValues = fromReactive(framesPerSecond.values)
	readonly entries = computed(() => Object.values(this.running()))
	readonly workerCount = computed(() => this.entries().filter((entry) => entry.kind === WORKER_KIND).length)
	readonly roundedRate = computed(() => Math.round(this.rate() ?? 0))

	format(value: number): string {
		return formatMilliseconds(value)
	}
}

@Component({
	selector: 'lx-monitor-benchmarks',
	imports: [IconView, SwitchView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<div class="row">
				<p class="muted grow small">Cada operação roda por ~100 ms; o número é quantas vezes por segundo ela cabe. Medido neste navegador, agora. Num Worker a interface continua fluida durante a medição; na thread principal o fps cai a cada operação (e os números ficam menores, pois competem com a interface).</p>
				<div class="row small"><lx-switch [control]="workerSwitch" label="Executar num Worker" /> Worker</div>
				<button class="btn" data-kind="primary" [disabled]="running()" (click)="run()"><lx-icon name="Play" [size]="14" /> {{ running() ? 'Medindo…' : 'Executar' }}</button>
			</div>
			<div class="card">
				@for (benchmark of benchmarks; track benchmark.id) {
					<div class="row" style="gap: 8px">
						<span class="mono small" style="width: 130px">{{ benchmark.library }}</span>
						<span class="small grow">{{ benchmark.label }}</span>
						<div style="width: 120px; height: 8px; background: var(--outline); border-radius: 999px"><div [style.width.%]="barWidth(measured()[benchmark.id])" style="height: 100%; background: var(--accent); border-radius: 999px"></div></div>
						<span class="mono small" style="width: 70px; text-align: right">{{ measured()[benchmark.id] === undefined ? '—' : formatRate(measured()[benchmark.id]) + '/s' }}</span>
					</div>
				}
			</div>
		</div>
	`,
})
export class MonitorBenchmarksView {
	readonly benchmarks = BENCHMARKS
	readonly formatRate = formatRate
	readonly results = reactiveSignal<Readonly<Record<string, number>>>({})
	readonly workerSwitch = new Switch({ value: true })
	readonly useWorker = fromReactive(this.workerSwitch.value)
	readonly measured = fromReactive(this.results)
	readonly running = signal(false)
	readonly fastest = computed(() => Math.max(1, ...Object.values(this.measured())))

	barWidth(value: number | undefined): number {
		return value === undefined ? 0 : Math.max(2, (Math.log10(value) / Math.log10(this.fastest())) * 100)
	}

	run(): void {
		this.running.set(true)
		if (this.useWorker() && typeof Worker !== 'undefined') this.runInWorker()
		else void this.runInMainThread()
	}

	async runInMainThread(): Promise<void> {
		for (const benchmark of BENCHMARKS) {
			await new Promise((resolve) => setTimeout(resolve, 0))
			this.results.set({ ...this.results(), [benchmark.id]: measureOperationsPerSecond(benchmark) })
		}
		this.running.set(false)
	}

	runInWorker(): void {
		const worker = createBenchmarksWorker()
		reportRender.start('benchmarks', 'benchmarks.worker.ts', 'worker')
		worker.onmessage = (event: MessageEvent<TBenchmarkMessage>) => {
			if (event.data.kind === 'result') {
				this.results.set({ ...this.results(), [event.data.id]: event.data.rate })
				return
			}
			worker.terminate()
			reportRender.stop('benchmarks')
			this.running.set(false)
		}
		worker.postMessage('run')
	}
}

const SECTIONS: Readonly<Record<string, Type<unknown>>> = {
	overview: MonitorOverviewView,
	processes: MonitorProcessesView,
	resources: MonitorResourcesView,
	threads: MonitorThreadsView,
	benchmarks: MonitorBenchmarksView,
}

@Component({
	selector: 'lx-monitor',
	imports: [NgComponentOutlet, TabsView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 0 var(--gap)">
			<lx-tabs [control]="sections" label="Seções do monitor">
				<ng-template let-key>
					<ng-container *ngComponentOutlet="sectionOf(key)" />
				</ng-template>
			</lx-tabs>
		</div>
	`,
})
export class MonitorView {
	readonly sections = new Tabs<unknown, string>({
		items: [
			{ value: 'overview', label: 'Desempenho' },
			{ value: 'processes', label: 'Janelas' },
			{ value: 'resources', label: 'Recursos' },
			{ value: 'threads', label: 'Threads' },
			{ value: 'benchmarks', label: 'Benchmarks da lib' },
		],
	})

	sectionOf(key: string): Type<unknown> {
		return SECTIONS[key]
	}
}
