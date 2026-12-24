import { ChangeDetectionStrategy, Component, effect, ElementRef, signal, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { Matrix, Random, Series, Signal, Slider, signal as reactiveSignal, ticker } from '@lotexiu/typescript'
import { LineChartView } from '../../ui/charts/line-chart'
import { SliderView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import { PageHeaderView } from '../../ui/page-header'

const COLUMNS = 56
const ROWS = 34
const CELL = 12
const GLIDER: readonly (readonly [number, number])[] = [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]
const NEIGHBORS = [-1, 0, 1]
const SPEEDS = [800, 400, 200, 100, 50]

function countNeighbors(cells: ArrayLike<number>, column: number, row: number): number {
	let alive = 0
	for (const deltaRow of NEIGHBORS) {
		for (const deltaColumn of NEIGHBORS) {
			if (deltaRow === 0 && deltaColumn === 0) continue
			const neighborColumn = (column + deltaColumn + COLUMNS) % COLUMNS
			const neighborRow = (row + deltaRow + ROWS) % ROWS
			alive += cells[neighborColumn * ROWS + neighborRow]
		}
	}
	return alive
}

@Component({
	selector: 'lx-life-lab',
	imports: [IconView, LineChartView, PageHeaderView, SliderView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<lx-page-header title="Jogo da vida" summary="O mundo é um Matrix (grade em um único buffer). Clique e arraste para desenhar células; cada geração muda só o que precisa mudar e a população vira uma Series." />
			<div class="row">
				<button class="btn" data-kind="primary" (click)="running.set(!running())"><lx-icon [name]="running() ? 'Pause' : 'Play'" [size]="14" /> {{ running() ? 'Pausar' : 'Rodar' }}</button>
				<button class="btn" data-size="small" (click)="step()"><lx-icon name="StepForward" [size]="14" /> Passo</button>
				<button class="btn" data-size="small" (click)="fillRandom()"><lx-icon name="Shuffle" [size]="14" /> Aleatório</button>
				<button class="btn" data-size="small" (click)="placeGlider()">Planador</button>
				<button class="btn" data-size="small" (click)="clear()"><lx-icon name="Eraser" [size]="14" /> Limpar</button>
				<div class="row" style="flex-wrap: nowrap">
					<span class="small muted">intervalo</span>
					<div style="width: 160px"><lx-slider [control]="speed" label="Intervalo entre gerações" /></div>
				</div>
				<span class="badge">geração {{ generationValue() }}</span>
				<span class="badge" data-tone="success">{{ latestPopulation() ?? 0 }} vivas</span>
			</div>
			<div class="card" style="padding: 0; overflow: hidden">
				<canvas
					#canvas
					[width]="width"
					[height]="height"
					aria-label="Mundo do jogo da vida"
					style="width: 100%; display: block; cursor: crosshair; touch-action: none"
					(pointerdown)="startPainting($event)"
					(pointermove)="continuePainting($event)"
					(pointerup)="painting = undefined"
				></canvas>
			</div>
			<div class="card"><h3>População por geração</h3><lx-line-chart [values]="populationValues()" [height]="90" [minimum]="0" [smooth]="false" /></div>
		</div>
	`,
})
export class LifeLabView {
	readonly width = COLUMNS * CELL
	readonly height = ROWS * CELL
	readonly world = new Matrix<number>([COLUMNS, ROWS], Uint8Array as never, 0)
	readonly random = new Random(4)
	readonly generation = reactiveSignal(0)
	readonly population = new Series(120)
	readonly speed = new Slider({ min: 0, max: SPEEDS.length - 1, step: 1, value: 2, format: (index) => `${SPEEDS[index]} ms` })
	readonly speedIndex = fromReactive(this.speed.value)
	readonly generationValue = fromReactive(this.generation)
	readonly populationValues = fromReactive(this.population.values)
	readonly latestPopulation = fromReactive(this.population.latest)
	readonly running = signal(false)
	readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')
	painting: number | undefined

	constructor() {
		effect((onCleanup) => {
			this.draw()
			onCleanup(this.world.data.subscribe(() => this.draw()))
		})
		effect((onCleanup) => {
			if (!this.running()) return
			const clock = ticker(SPEEDS[this.speedIndex()])
			const stopListening = clock.count.subscribe(() => this.step())
			clock.start()
			onCleanup(() => {
				stopListening()
				clock.stop()
			})
		})
	}

	countPopulation(): number {
		const cells = this.world.data() as ArrayLike<number>
		let alive = 0
		for (let index = 0; index < cells.length; index++) alive += cells[index]
		return alive
	}

	draw(): void {
		const canvas = this.canvas().nativeElement
		const context = canvas.getContext('2d')
		if (context === null) return
		const cells = this.world.data() as ArrayLike<number>
		const style = getComputedStyle(canvas)
		context.fillStyle = style.getPropertyValue('--surface') || '#111'
		context.fillRect(0, 0, COLUMNS * CELL, ROWS * CELL)
		context.fillStyle = style.getPropertyValue('--accent') || '#7c5cff'
		for (let column = 0; column < COLUMNS; column++) for (let row = 0; row < ROWS; row++) if (cells[column * ROWS + row] === 1) context.fillRect(column * CELL + 1, row * CELL + 1, CELL - 2, CELL - 2)
	}

	step(): void {
		const cells = this.world.data() as ArrayLike<number>
		const next = Uint8Array.from(cells)
		for (let column = 0; column < COLUMNS; column++) {
			for (let row = 0; row < ROWS; row++) {
				const neighbors = countNeighbors(cells, column, row)
				const alive = cells[column * ROWS + row] === 1
				next[column * ROWS + row] = neighbors === 3 || (alive && neighbors === 2) ? 1 : 0
			}
		}
		Signal.batch(() => {
			for (let column = 0; column < COLUMNS; column++) for (let row = 0; row < ROWS; row++) if (next[column * ROWS + row] !== cells[column * ROWS + row]) this.world.set(next[column * ROWS + row], column, row)
		})
		this.generation.update((value) => value + 1)
		this.population.push(this.countPopulation())
	}

	cellAt(event: PointerEvent): [number, number] {
		const bounds = (event.currentTarget as HTMLCanvasElement).getBoundingClientRect()
		return [Math.min(COLUMNS - 1, Math.max(0, Math.floor(((event.clientX - bounds.left) / bounds.width) * COLUMNS))), Math.min(ROWS - 1, Math.max(0, Math.floor(((event.clientY - bounds.top) / bounds.height) * ROWS)))]
	}

	paint(event: PointerEvent, value: number): void {
		const [column, row] = this.cellAt(event)
		if (this.world.get(column, row) !== value) this.world.set(value, column, row)
	}

	startPainting(event: PointerEvent): void {
		;(event.currentTarget as HTMLCanvasElement).setPointerCapture(event.pointerId)
		this.painting = this.world.get(...this.cellAt(event)) === 1 ? 0 : 1
		this.paint(event, this.painting)
	}

	continuePainting(event: PointerEvent): void {
		if (this.painting !== undefined) this.paint(event, this.painting)
	}

	fillRandom(): void {
		Signal.batch(() => {
			for (let column = 0; column < COLUMNS; column++) for (let row = 0; row < ROWS; row++) this.world.set(this.random.chance(0.28) ? 1 : 0, column, row)
		})
		this.generation.set(0)
		this.population.clear()
		this.population.push(this.countPopulation())
	}

	clear(): void {
		Signal.batch(() => {
			for (let column = 0; column < COLUMNS; column++) for (let row = 0; row < ROWS; row++) this.world.set(0, column, row)
		})
		this.generation.set(0)
		this.population.clear()
	}

	placeGlider(): void {
		for (const [column, row] of GLIDER) this.world.set(1, column + 2, row + 2)
	}
}
