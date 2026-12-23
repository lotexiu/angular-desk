import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { FrameUtils, PathBuilder, signal as reactiveSignal, StopWatch, ticker } from '@lotexiu/typescript'
import { whileElementVisible } from '@lotexiu/atlas/ui/while-visible'
import { IconView } from '../../ui/icon'
import { PageHeaderView } from '../../ui/page-header'

const SIZE = 220
const CENTER = { x: SIZE / 2, y: SIZE / 2 }
const RADIUS = 100
const DEGREES_PER_HOUR = 30
const DEGREES_PER_MINUTE = 6
const REFRESH_MILLISECONDS = 33
const SECONDS_PER_MINUTE = 60
const MILLISECONDS = 1000

function formatDuration(milliseconds: number): string {
	if (!Number.isFinite(milliseconds)) return '—'
	const minutes = Math.floor(milliseconds / MILLISECONDS / SECONDS_PER_MINUTE)
	const seconds = (milliseconds / MILLISECONDS) % SECONDS_PER_MINUTE
	return `${String(minutes).padStart(2, '0')}:${seconds.toFixed(2).padStart(5, '0')}`
}

type TMark = { readonly index: number; readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number; readonly width: number }
type TLabel = { readonly text: number; readonly x: number; readonly y: number }

const MINUTE_MARKS: readonly TMark[] = Array.from({ length: 60 }, (_unused, index) => {
	const outer = PathBuilder.polar(CENTER, RADIUS, index * DEGREES_PER_MINUTE)
	const inner = PathBuilder.polar(CENTER, RADIUS - (index % 5 === 0 ? 10 : 4), index * DEGREES_PER_MINUTE)
	return { index, x1: outer.x, y1: outer.y, x2: inner.x, y2: inner.y, width: index % 5 === 0 ? 2 : 1 }
})

const HOUR_LABELS: readonly TLabel[] = Array.from({ length: 12 }, (_unused, index) => {
	const position = PathBuilder.polar(CENTER, RADIUS - 22, index * DEGREES_PER_HOUR)
	return { text: index === 0 ? 12 : index, x: position.x, y: position.y + 4 }
})

@Component({
	selector: 'lx-analog-clock',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<svg [attr.width]="size" [attr.height]="size" role="img" aria-label="Relógio analógico">
			<circle [attr.cx]="center.x" [attr.cy]="center.y" [attr.r]="radius + 8" fill="var(--raised)" stroke="var(--outline)" stroke-width="2" />
			@for (mark of marks; track mark.index) {
				<line [attr.x1]="mark.x1" [attr.y1]="mark.y1" [attr.x2]="mark.x2" [attr.y2]="mark.y2" stroke="var(--muted)" [attr.stroke-width]="mark.width" />
			}
			@for (label of labels; track label.text) {
				<text [attr.x]="label.x" [attr.y]="label.y" text-anchor="middle" font-size="12" fill="var(--text)">{{ label.text }}</text>
			}
			<line [attr.x1]="center.x" [attr.y1]="center.y" [attr.x2]="hourTip().x" [attr.y2]="hourTip().y" stroke="var(--text)" stroke-width="5" stroke-linecap="round" />
			<line [attr.x1]="center.x" [attr.y1]="center.y" [attr.x2]="minuteTip().x" [attr.y2]="minuteTip().y" stroke="var(--text)" stroke-width="3.5" stroke-linecap="round" />
			<line [attr.x1]="center.x" [attr.y1]="center.y" [attr.x2]="secondTip().x" [attr.y2]="secondTip().y" stroke="var(--accent)" stroke-width="1.5" stroke-linecap="round" />
			<circle [attr.cx]="center.x" [attr.cy]="center.y" r="5" fill="var(--accent)" />
		</svg>
	`,
})
export class AnalogClockView {
	readonly size = SIZE
	readonly center = CENTER
	readonly radius = RADIUS
	readonly marks = MINUTE_MARKS
	readonly labels = HOUR_LABELS
	readonly now = signal(new Date())
	readonly seconds = computed(() => this.now().getSeconds() + this.now().getMilliseconds() / 1000)
	readonly minutes = computed(() => this.now().getMinutes() + this.seconds() / 60)
	readonly hours = computed(() => (this.now().getHours() % 12) + this.minutes() / 60)
	readonly hourTip = computed(() => PathBuilder.polar(CENTER, 52, this.hours() * DEGREES_PER_HOUR))
	readonly minuteTip = computed(() => PathBuilder.polar(CENTER, 76, this.minutes() * DEGREES_PER_MINUTE))
	readonly secondTip = computed(() => PathBuilder.polar(CENTER, 88, this.seconds() * DEGREES_PER_MINUTE))

	constructor() {
		const stop = whileElementVisible(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => {
			let cancel = () => {}
			const frame = () => {
				this.now.set(new Date())
				cancel = FrameUtils.schedule(frame)
			}
			cancel = FrameUtils.schedule(frame)
			return () => cancel()
		})
		inject(DestroyRef).onDestroy(stop)
	}
}

@Component({
	selector: 'lx-stopwatch-panel',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="card">
			<h3>Cronômetro</h3>
			<strong class="mono" style="font-size: 34px">{{ format(total()) }}</strong>
			<span class="small muted">volta atual {{ format(current()) }}</span>
			<div class="row">
				@if (status() === 'idle') {
					<button class="btn" data-kind="primary" (click)="start()"><lx-icon name="Play" [size]="14" /> Iniciar</button>
				}
				@if (status() === 'running') {
					<button class="btn" (click)="pause()"><lx-icon name="Pause" [size]="14" /> Pausar</button>
				}
				@if (status() === 'paused') {
					<button class="btn" data-kind="primary" (click)="resume()"><lx-icon name="Play" [size]="14" /> Continuar</button>
				}
				<button class="btn" [disabled]="status() !== 'running'" (click)="stopwatch.lap()"><lx-icon name="Flag" [size]="14" /> Volta</button>
				<button class="btn" [disabled]="status() === 'idle'" (click)="reset()"><lx-icon name="RotateCcw" [size]="14" /> Zerar</button>
			</div>
			<div class="row small">
				<span class="badge">média {{ averageText() }}</span>
				<span class="badge" data-tone="success">melhor {{ bestText() }}</span>
			</div>
			<ol class="small" style="margin: 0; padding-left: 20px; max-height: 110px; overflow: auto">
				@for (lap of reversedLaps(); track $index) {
					<li class="mono">{{ format(lap) }}</li>
				}
			</ol>
		</div>
	`,
})
export class StopwatchPanelView {
	readonly stopwatch = new StopWatch()
	readonly state = reactiveSignal<'idle' | 'running' | 'paused'>('idle')
	readonly refresh = ticker(REFRESH_MILLISECONDS)
	readonly status = fromReactive(this.state)
	readonly laps = fromReactive(this.stopwatch.laps)
	readonly average = fromReactive(this.stopwatch.average)
	readonly tick = fromReactive(this.refresh.count)
	readonly current = computed(() => {
		this.tick()
		return this.status() === 'idle' ? 0 : this.stopwatch.current()
	})
	readonly total = computed(() => this.laps().reduce((sum, lap) => sum + lap, 0) + this.current())
	readonly averageText = computed(() => (Number.isNaN(this.average()) ? '—' : formatDuration(this.average())))
	readonly bestText = computed(() => (this.laps().length === 0 ? '—' : formatDuration(Math.min(...this.laps()))))
	readonly reversedLaps = computed(() => [...this.laps()].reverse())
	readonly format = formatDuration

	constructor() {
		const stop = whileElementVisible(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => {
			this.refresh.start()
			return this.refresh.stop
		})
		inject(DestroyRef).onDestroy(stop)
	}

	start(): void {
		this.stopwatch.start()
		this.state.set('running')
	}

	pause(): void {
		this.stopwatch.pause()
		this.state.set('paused')
	}

	resume(): void {
		this.stopwatch.resume()
		this.state.set('running')
	}

	reset(): void {
		this.stopwatch.start()
		this.stopwatch.pause()
		this.state.set('idle')
	}
}

@Component({
	selector: 'lx-clock-lab',
	imports: [PageHeaderView, AnalogClockView, StopwatchPanelView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<lx-page-header title="Relógio e cronômetro" summary="Os ponteiros usam PathBuilder.polar e o quadro de animação da lib; o cronômetro é o StopWatch, com pausa, voltas, média e melhor volta." />
			<div class="grid" style="grid-template-columns: auto minmax(0, 1fr); align-items: start">
				<div class="card" style="justify-items: center"><lx-analog-clock /></div>
				<lx-stopwatch-panel />
			</div>
			<pre class="code">{{ code }}</pre>
		</div>
	`,
})
export class ClockLabView {
	readonly code = 'const cronometro = new StopWatch()\ncronometro.start()\ncronometro.lap()\ncronometro.pause()\ncronometro.average()'
}
