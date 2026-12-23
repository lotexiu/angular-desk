import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, input, output, signal, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { LinearScale, LogScale, NumberFieldUtils, PathBuilder } from '@lotexiu/typescript'
import type { EqualizerEngine } from '@lotexiu/atlas/apps/equalizador/engine'
import { activeBands, frequencyRange, responseOf } from '@lotexiu/atlas/apps/equalizador/filters'
import { levelAt } from '@lotexiu/atlas/apps/equalizador/formats'
import { CONTROL_GUIDE, REGIONS, TYPE_GUIDE } from '@lotexiu/atlas/apps/equalizador/guide-texts'
import { bandColor, heatColors } from '@lotexiu/atlas/apps/equalizador/heat'
import { BAND_KIND_KEYS, hasGain, usesControl } from '@lotexiu/atlas/apps/equalizador/kinds'
import type { TBandKind } from '@lotexiu/atlas/apps/equalizador/kinds'
import { LIMITS } from '@lotexiu/atlas/apps/equalizador/limits'
import { FILTER_EXAMPLES, RECIPES } from '@lotexiu/atlas/apps/equalizador/presets'
import type { TRecipe } from '@lotexiu/atlas/apps/equalizador/presets'
import { addBand, equalizerBands, equalizerChosenBand, equalizerComparison, equalizerEnabled, equalizerPreamp, equalizerSelected, formatFrequency, measurementCurve, originalShown, removeBand, selectBand, selectedLineShown, targetCurve, updateBand } from '@lotexiu/atlas/apps/equalizador/state'
import type { TBand } from '@lotexiu/atlas/apps/equalizador/types'
import { whileElementVisible } from '@lotexiu/atlas/ui/while-visible'
import { LxSize } from '../../ui/bindings'

const LEVELS: readonly [number, number] = [-100, -10]

@Component({
	selector: 'lx-spectrum',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<canvas #canvas role="img" aria-label="Espectro do som original e do processado" style="position: absolute; inset: 0; width: 100%; height: 100%"></canvas>`,
})
export class SpectrumView {
	readonly engine = input.required<EqualizerEngine>()
	readonly playing = input.required<boolean>()
	readonly framesPerSecond = input.required<number>()
	readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')

	constructor() {
		effect((onCleanup) => {
			const surface = this.canvas().nativeElement
			const painter = surface.getContext('2d')
			if (painter === null) return
			const engine = this.engine()
			const framesPerSecond = this.framesPerSecond()
			if (!this.playing()) {
				painter.clearRect(0, 0, surface.width, surface.height)
				return
			}
			let frame = 0
			let painted = 0
			let levels = new Float32Array(0)
			const paint = (now: number) => {
				frame = requestAnimationFrame(paint)
				if (now - painted < 1000 / framesPerSecond - 1) return
				painted = now
				const width = surface.clientWidth
				const height = surface.clientHeight
				const ratio = devicePixelRatio
				if (surface.width !== Math.round(width * ratio) || surface.height !== Math.round(height * ratio)) {
					surface.width = Math.round(width * ratio)
					surface.height = Math.round(height * ratio)
				}
				painter.setTransform(ratio, 0, 0, ratio, 0, 0)
				painter.clearRect(0, 0, width, height)
				const analysers = engine.analysers
				if (analysers === null) return
				const style = getComputedStyle(surface)
				const frequencyAxis = new LogScale([LIMITS.frequency.minimum, LIMITS.frequency.maximum], [0, width])
				const levelAxis = new LinearScale(LEVELS, [height, 0], { clamp: true })
				const draw = (analyser: AnalyserNode, color: string, filled: boolean) => {
					if (levels.length !== analyser.frequencyBinCount) levels = new Float32Array(analyser.frequencyBinCount)
					analyser.getFloatFrequencyData(levels)
					const binWidth = analysers.sampleRate / analyser.fftSize
					painter.beginPath()
					for (let pixel = 0; pixel <= width; pixel += 2) {
						const first = Math.floor(frequencyAxis.invert(pixel) / binWidth)
						const end = Math.max(first + 1, Math.floor(frequencyAxis.invert(pixel + 2) / binWidth))
						let loudest = LEVELS[0]
						for (let bin = first; bin < end && bin < levels.length; bin++) loudest = Math.max(loudest, levels[bin])
						if (pixel === 0) painter.moveTo(pixel, levelAxis.map(loudest))
						else painter.lineTo(pixel, levelAxis.map(loudest))
					}
					painter.strokeStyle = color
					painter.lineWidth = 1.5
					painter.stroke()
					if (!filled) return
					painter.lineTo(width, height)
					painter.lineTo(0, height)
					painter.globalAlpha = 0.22
					painter.fillStyle = color
					painter.fill()
					painter.globalAlpha = 1
				}
				draw(analysers.after, style.getPropertyValue('--accent'), true)
				draw(analysers.before, style.getPropertyValue('--muted'), false)
			}
			onCleanup(whileElementVisible(surface, () => {
				frame = requestAnimationFrame(paint)
				return () => cancelAnimationFrame(frame)
			}))
		})
	}
}

const COMPACT_HEIGHT = 170
const MARGIN = { top: 10, right: 10, bottom: 18, left: 34 }
const SAMPLES = 240
const GAIN_TICKS = [-24, -18, -12, -6, 0, 6, 12, 18, 24]
const COMPACT_GAIN_TICKS = [-24, -12, 0, 12, 24]
const LINE_REACH = 14
const DOT_REACH = 20
const DRAG_THRESHOLD = 3
const FREQUENCIES = frequencyRange(SAMPLES)
const QUALITY_WHEEL_STEP = 1.12
const QUALITY_OFFSET = 0.05
const MINIMUM_WHEEL_CEILING = 20
const GAIN_WHEEL_STEP = 0.5

const heightOf = (band: TBand) => (hasGain(band.type) ? band.gain : 0)

@Component({
	selector: 'lx-response-graph',
	imports: [LxSize],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div [lxSize]="size" class="equalizer-plot">
			<svg
				#graph
				[attr.width]="size().width"
				[attr.height]="size().height"
				role="application"
				tabindex="0"
				[attr.aria-label]="description()"
				[style.cursor]="cursor()"
				style="position: absolute; inset: 0; touch-action: none; outline: none"
				(keydown)="steer($event)"
				(focus)="focused.set(true)"
				(blur)="focused.set(false)"
				(pointerdown)="pull($event)"
				(pointermove)="move($event)"
				(pointerup)="release()"
				(pointercancel)="release()"
				(pointerleave)="leave()"
				(dblclick)="doubleClick($event)"
			>
				@for (tick of gainTicks(); track tick) {
					<g>
						<line [attr.x1]="margin.left" [attr.x2]="size().width - margin.right" [attr.y1]="gainAxis().map(tick)" [attr.y2]="gainAxis().map(tick)" stroke="var(--outline)" [attr.stroke-dasharray]="tick === 0 ? null : '3 4'" opacity="0.6" />
						<text [attr.x]="margin.left - 6" [attr.y]="gainAxis().map(tick) + 4" text-anchor="end" font-size="10" fill="var(--muted)">{{ tick }}</text>
					</g>
				}
				@for (tick of frequencyTicks(); track tick) {
					<g>
						<line [attr.x1]="frequencyAxis().map(tick)" [attr.x2]="frequencyAxis().map(tick)" [attr.y1]="margin.top" [attr.y2]="size().height - margin.bottom" stroke="var(--outline)" opacity="0.35" />
						<text [attr.x]="frequencyAxis().map(tick)" [attr.y]="size().height - 5" text-anchor="middle" font-size="10" fill="var(--muted)">{{ tick < 1000 ? tick : tick / 1000 + 'k' }}</text>
					</g>
				}
				@if (wantedPath(); as path) {
					<path [attr.d]="path" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="2 3" />
				}
				@if (showOriginal()) {
					<path [attr.d]="originalPath()" fill="none" stroke="var(--success)" stroke-width="1.5" />
				}
				@if (comparedPath(); as path) {
					<path [attr.d]="path" fill="none" stroke="var(--warning)" stroke-width="2" stroke-dasharray="10 3" />
				}
				@if (showSelected()) {
					<path [attr.d]="singlePath()" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="6 4" />
				}
				<defs>
					<linearGradient [attr.id]="heatIdentifier" gradientUnits="userSpaceOnUse" [attr.x1]="margin.left" [attr.x2]="size().width - margin.right" y1="0" y2="0">
						@for (color of heat(); track $index) {
							<stop [attr.offset]="$index / (heat().length - 1)" [attr.stop-color]="color" />
						}
					</linearGradient>
				</defs>
				<path [attr.d]="totalPath()" fill="none" [attr.stroke]="'url(#' + heatIdentifier + ')'" stroke-width="3" stroke-linejoin="round" [attr.opacity]="enabled() ? 1 : 0.35" />
				@for (band of bands(); track $index; let index = $index) {
					<circle
						[attr.cx]="frequencyAxis().map(band.frequency)"
						[attr.cy]="dotY(band)"
						[attr.r]="index === selected() ? 9 : 7"
						[attr.fill]="index === selected() ? colorOf(band) : 'var(--raised)'"
						[attr.stroke]="isActive(band) ? colorOf(band) : 'var(--muted)'"
						[attr.stroke-width]="index === selected() && focused() ? 4 : 2"
						pointer-events="none"
					/>
				}
				@if (hover(); as point) {
					<g pointer-events="none">
						<circle [attr.cx]="point.x" [attr.cy]="point.y" r="8" fill="var(--raised)" stroke="var(--accent)" stroke-width="2" />
						<path [attr.d]="'M' + (point.x - 4) + ' ' + point.y + 'h8M' + point.x + ' ' + (point.y - 4) + 'v8'" stroke="var(--accent)" stroke-width="2" />
						<text [attr.x]="Math.min(point.x + 12, size().width - 56)" [attr.y]="point.y - 8" font-size="11" fill="var(--text)">{{ format(point.frequency) }}</text>
					</g>
				}
			</svg>
		</div>
	`,
})
export class ResponseGraphView {
	readonly Math = Math
	readonly margin = MARGIN
	readonly heatIdentifier = `equalizer-heat-${Math.random().toString(36).slice(2)}`
	readonly format = formatFrequency
	readonly size = signal({ width: 720, height: 230 })
	readonly graph = viewChild.required<ElementRef<SVGSVGElement>>('graph')
	readonly hover = signal<{ x: number; y: number; frequency: number } | null>(null)
	readonly overDot = signal(false)
	readonly dragging = signal(false)
	readonly focused = signal(false)
	readonly bands = fromReactive(equalizerBands)
	readonly selected = fromReactive(equalizerSelected)
	readonly preamp = fromReactive(equalizerPreamp)
	readonly enabled = fromReactive(equalizerEnabled)
	readonly comparison = fromReactive(equalizerComparison)
	readonly measurement = fromReactive(measurementCurve)
	readonly target = fromReactive(targetCurve)
	readonly showOriginal = fromReactive(originalShown)
	readonly showSelected = fromReactive(selectedLineShown)
	readonly frequencyAxis = computed(() => new LogScale([LIMITS.frequency.minimum, LIMITS.frequency.maximum], [MARGIN.left, this.size().width - MARGIN.right]))
	readonly gainAxis = computed(() => new LinearScale([LIMITS.gain.minimum, LIMITS.gain.maximum], [this.size().height - MARGIN.bottom, MARGIN.top], { clamp: true }))
	readonly gainTicks = computed(() => (this.size().height < COMPACT_HEIGHT ? COMPACT_GAIN_TICKS : GAIN_TICKS))
	readonly activeList = computed(() => activeBands(this.bands()))
	readonly heat = computed(() => heatColors(this.bands(), FREQUENCIES))
	readonly frequencyTicks = computed(() => this.frequencyAxis().ticks())
	readonly measured = computed(() => FREQUENCIES.map((frequency) => levelAt(this.measurement(), frequency)))
	readonly original = computed(() => this.measured().map((level) => level + this.preamp()))
	readonly total = computed(() => responseOf(activeBands(this.bands()), FREQUENCIES).map((value, index) => value + this.original()[index]))
	readonly single = computed(() => responseOf([this.bands()[this.selected()]], FREQUENCIES).map((value, index) => value + this.original()[index]))
	readonly totalPath = computed(() => this.curve(this.total()))
	readonly originalPath = computed(() => this.curve(this.original()))
	readonly singlePath = computed(() => this.curve(this.single()))
	readonly comparedPath = computed(() => {
		const comparison = this.comparison()
		if (comparison === undefined) return undefined
		return this.curve(responseOf(activeBands(comparison.bands), FREQUENCIES).map((value, index) => value + this.measured()[index] + comparison.preamp))
	})
	readonly wantedPath = computed(() => (this.target() === undefined ? undefined : this.curve(FREQUENCIES.map((frequency) => levelAt(this.target(), frequency) + this.preamp()))))
	readonly cursor = computed(() => (this.dragging() ? 'grabbing' : this.overDot() ? 'grab' : this.hover() === null ? 'crosshair' : 'copy'))
	readonly description = computed(() => {
		const band = this.bands()[this.selected()]
		return `Curva do equalizador. Banda ${this.selected() + 1} selecionada: ${formatFrequency(band.frequency)}, ${band.gain} dB. Setas movem, Page Up e Page Down trocam de banda, Delete remove.`
	})
	#dragged: { index: number; startX: number; startY: number; offset: number; moved: boolean } | null = null
	#bandAddedByPress: { index: number; pressesSince: number } | undefined = undefined

	constructor() {
		effect((onCleanup) => {
			const surface = this.graph().nativeElement
			const adjust = (event: WheelEvent) => {
				event.preventDefault()
				const delta = NumberFieldUtils.wheelDelta(event)
				if (delta === 0) return
				const index = equalizerSelected()
				const band = equalizerBands()[index]
				const upward = delta < 0
				if (event.shiftKey) {
					if (!usesControl(band.type, 'gain')) return
					const stepped = Math.round((band.gain + (upward ? GAIN_WHEEL_STEP : -GAIN_WHEEL_STEP)) / GAIN_WHEEL_STEP) * GAIN_WHEEL_STEP
					updateBand(index, { gain: Math.min(Math.max(stepped, LIMITS.gain.minimum), LIMITS.gain.maximum) })
					return
				}
				if (!usesControl(band.type, 'quality')) return
				const stepped = (band.quality + QUALITY_OFFSET) * (upward ? QUALITY_WHEEL_STEP : 1 / QUALITY_WHEEL_STEP) - QUALITY_OFFSET
				updateBand(index, { quality: Math.min(Math.max(stepped, 0), Math.max(MINIMUM_WHEEL_CEILING, band.quality)) })
			}
			surface.addEventListener('wheel', adjust, { passive: false })
			onCleanup(() => surface.removeEventListener('wheel', adjust))
		})
	}

	curve(values: readonly number[]): string {
		const frequencyAxis = this.frequencyAxis()
		const gainAxis = this.gainAxis()
		return PathBuilder.polygon(
			values.map((value, index) => ({ x: frequencyAxis.map(FREQUENCIES[index]), y: gainAxis.map(value) })),
			false,
		)
	}

	colorOf(band: TBand): string {
		return bandColor(this.bands(), band)
	}

	isActive(band: TBand): boolean {
		return this.activeList().includes(band)
	}

	levelOf(frequency: number): number {
		return levelAt(this.measurement(), frequency)
	}

	dotY(band: TBand): number {
		return this.gainAxis().map(heightOf(band) + this.preamp() + this.levelOf(band.frequency))
	}

	lineAt(frequency: number): number {
		return responseOf(activeBands(this.bands()), [frequency])[0] + this.preamp() + this.levelOf(frequency)
	}

	pointOf(event: { clientX: number; clientY: number }) {
		const bounds = this.graph().nativeElement.getBoundingClientRect()
		const { width, height } = this.size()
		const horizontal = ((event.clientX - bounds.left) / bounds.width) * width
		const vertical = ((event.clientY - bounds.top) / bounds.height) * height
		return { horizontal, vertical, frequency: this.frequencyAxis().invert(horizontal), gain: this.gainAxis().invert(vertical) }
	}

	dotNear(horizontal: number, vertical: number): number | undefined {
		const selected = this.selected()
		let nearest: { index: number; distance: number } | undefined
		this.bands().forEach((band, index) => {
			const distance = Math.hypot(horizontal - this.frequencyAxis().map(band.frequency), vertical - this.dotY(band))
			if (distance > DOT_REACH) return
			if (nearest === undefined || distance < nearest.distance || (distance === nearest.distance && index === selected)) nearest = { index, distance }
		})
		return nearest?.index
	}

	lineUnder(event: { clientX: number; clientY: number }) {
		if (this.bands().length >= LIMITS.bands) return null
		const { horizontal, vertical, frequency } = this.pointOf(event)
		if (this.dotNear(horizontal, vertical) !== undefined) return null
		return Math.abs(vertical - this.gainAxis().map(this.lineAt(frequency))) <= LINE_REACH ? { x: horizontal, y: vertical, frequency } : null
	}

	#startDrag(event: PointerEvent, index: number, offset: number): void {
		const surface = this.graph().nativeElement
		surface.setPointerCapture(event.pointerId)
		surface.focus({ preventScroll: true })
		const { horizontal, vertical } = this.pointOf(event)
		this.#dragged = { index, startX: horizontal, startY: vertical, offset, moved: false }
		equalizerChosenBand.set(index)
		this.hover.set(null)
		this.dragging.set(true)
	}

	#drag(event: PointerEvent): void {
		const dragged = this.#dragged
		if (dragged === null) return
		const { horizontal, vertical } = this.pointOf(event)
		if (!dragged.moved && Math.hypot(horizontal - dragged.startX, vertical - dragged.startY) < DRAG_THRESHOLD) return
		dragged.moved = true
		const frequency = this.frequencyAxis().invert(horizontal)
		const gain = this.gainAxis().invert(vertical - dragged.offset)
		const band = equalizerBands()[dragged.index]
		updateBand(dragged.index, hasGain(band.type) ? { frequency, gain: gain - this.preamp() - this.levelOf(frequency) } : { frequency })
	}

	pull(event: PointerEvent): void {
		if (event.button !== 0) return
		if (this.#bandAddedByPress !== undefined) this.#bandAddedByPress.pressesSince += 1
		const { horizontal, vertical } = this.pointOf(event)
		const near = this.dotNear(horizontal, vertical)
		if (near !== undefined) {
			this.#startDrag(event, near, vertical - this.dotY(this.bands()[near]))
			return
		}
		const found = this.lineUnder(event)
		if (found === null) {
			this.graph().nativeElement.focus({ preventScroll: true })
			return
		}
		const index = addBand(found.frequency, 0)
		if (index === undefined) return
		this.#bandAddedByPress = { index, pressesSince: 0 }
		this.#startDrag(event, index, 0)
	}

	move(event: PointerEvent): void {
		if (this.#dragged !== null) {
			this.#drag(event)
			return
		}
		const { horizontal, vertical } = this.pointOf(event)
		this.overDot.set(this.dotNear(horizontal, vertical) !== undefined)
		this.hover.set(this.lineUnder(event))
	}

	release(): void {
		this.#dragged = null
		this.dragging.set(false)
	}

	leave(): void {
		this.hover.set(null)
		this.overDot.set(false)
	}

	doubleClick(event: MouseEvent): void {
		const { horizontal, vertical, frequency, gain } = this.pointOf(event)
		const near = this.dotNear(horizontal, vertical)
		const addedByThisDoubleClick = this.#bandAddedByPress
		this.#bandAddedByPress = undefined
		if (near !== undefined) {
			if (addedByThisDoubleClick?.index === near && addedByThisDoubleClick.pressesSince === 1) return
			removeBand(near)
			return
		}
		if (this.hover() !== null) return
		addBand(frequency, gain - this.preamp() - this.levelOf(frequency))
	}

	steer(event: KeyboardEvent): void {
		const index = this.selected()
		const band = this.bands()[index]
		const moves: Record<string, () => void> = {
			ArrowLeft: () => updateBand(index, { frequency: band.frequency / 1.06 }),
			ArrowRight: () => updateBand(index, { frequency: band.frequency * 1.06 }),
			ArrowUp: () => updateBand(index, { gain: band.gain + 0.5 }),
			ArrowDown: () => updateBand(index, { gain: band.gain - 0.5 }),
			PageUp: () => selectBand(index - 1),
			PageDown: () => selectBand(index + 1),
			Delete: () => removeBand(index),
			Backspace: () => removeBand(index),
		}
		const action = moves[event.key]
		if (action === undefined) return
		event.preventDefault()
		event.stopPropagation()
		action()
	}
}

const SHAPE = { width: 260, height: 70, samples: 80 }
const SHAPE_FREQUENCIES = frequencyRange(SHAPE.samples)
const SHAPE_FREQUENCY_AXIS = new LogScale([LIMITS.frequency.minimum, LIMITS.frequency.maximum], [0, SHAPE.width])
const SHAPE_GAIN_AXIS = new LinearScale([-24, 12], [SHAPE.height, 0], { clamp: true })

@Component({
	selector: 'lx-filter-shape',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<svg [attr.viewBox]="'0 0 ' + shape.width + ' ' + shape.height" role="img" [attr.aria-label]="'Formato do filtro ' + label()" style="width: 100%; display: block">
			<line x1="0" [attr.x2]="shape.width" [attr.y1]="zero" [attr.y2]="zero" stroke="var(--outline)" />
			<path [attr.d]="path()" fill="none" stroke="var(--accent)" stroke-width="3" />
		</svg>
	`,
})
export class FilterShapeView {
	readonly type = input.required<TBandKind>()
	readonly shape = SHAPE
	readonly zero = SHAPE_GAIN_AXIS.map(0)
	readonly label = computed(() => TYPE_GUIDE[this.type()].label)
	readonly path = computed(() => {
		const response = responseOf([FILTER_EXAMPLES[this.type()]], SHAPE_FREQUENCIES)
		return PathBuilder.polygon(
			response.map((value, index) => ({ x: SHAPE_FREQUENCY_AXIS.map(SHAPE_FREQUENCIES[index]), y: SHAPE_GAIN_AXIS.map(value) })),
			false,
		)
	})
}

@Component({
	selector: 'lx-equalizer-guide',
	host: { style: 'display: contents' },
	imports: [FilterShapeView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: grid; gap: var(--gap)">
			<p class="muted small">Um equalizador é uma fila de filtros. Cada banda é um filtro: a frequência diz onde ele atua, o tipo diz o formato, o ganho diz quanto aumenta ou reduz e o Q diz quão estreito ele é.</p>
			<p class="muted small">A curva é calculada com os mesmos filtros analógicos (RLC BT) que processam o som, então o desenho é o que se ouve. Puxe a linha para criar uma banda, role para mudar o Q e use Delete para remover.</p>
			<h3>Tipos de filtro</h3>
			<div class="grid equalizer-cards">
				@for (type of types; track type) {
					<div class="card">
						<h3>{{ guide[type].label }}</h3>
						<lx-filter-shape [type]="type" />
						<p class="small">{{ guide[type].does }}</p>
						<p class="muted small"><b>Lembra:</b> {{ guide[type].reminds }}</p>
						<p class="muted small"><b>Bom para:</b> {{ guide[type].goodFor }}</p>
					</div>
				}
			</div>
			<h3>Receitas para ouvir</h3>
			<p class="muted small">Aplicar uma receita troca todas as bandas. Dá para desfazer em “Desfazer preset”.</p>
			<div class="grid equalizer-cards">
				@for (recipe of recipes; track recipe.name) {
					<div class="card">
						<h3>{{ recipe.name }}</h3>
						<p class="muted small">{{ recipe.description }}</p>
						<button type="button" class="btn" data-size="small" (click)="apply.emit(recipe)">Aplicar</button>
					</div>
				}
			</div>
			<h3>Regiões de frequência</h3>
			<div class="card">
				@for (region of regions; track region.name) {
					<p class="small"><b>{{ region.range }} · {{ region.name }}.</b> {{ region.description }}</p>
				}
			</div>
			<h3>Controles e atalhos</h3>
			<div class="card">
				@for (entry of controls; track entry[0]) {
					<p class="small"><b>{{ entry[0] }}.</b> {{ entry[1] }}</p>
				}
			</div>
		</div>
	`,
})
export class EqualizerGuideView {
	readonly apply = output<TRecipe>()
	readonly guide = TYPE_GUIDE
	readonly types = BAND_KIND_KEYS
	readonly recipes = RECIPES
	readonly regions = REGIONS
	readonly controls = CONTROL_GUIDE
}
