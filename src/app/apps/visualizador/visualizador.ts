import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input, signal, viewChild } from '@angular/core'
import { LxKeys, LxPart, fromReactive, track } from '@lotexiu/angular'
import { PanZoom, Random, Slider } from '@lotexiu/typescript'
import { MAP_HEIGHT, MAP_WIDTH, drawTerrain } from '@lotexiu/atlas/apps/visualizador/terrain'
import { LxPanZoom } from '../../ui/bindings'
import { SliderView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import { createTerrainRequester } from '@lotexiu/atlas/apps/visualizador/terrain-client'
import { whenElementFirstVisible } from '@lotexiu/atlas/ui/while-visible'

const PLACE_NAMES = ['Aurora', 'Brisa', 'Cânion', 'Delta', 'Eclipse', 'Faro', 'Geleira', 'Horizonte', 'Ilhota', 'Jardim', 'Karst', 'Lago', 'Mirante', 'Névoa', 'Oásis', 'Pico']
const PLACE_COUNT = 16
const ZOOM_CENTER_FALLBACK = { x: 300, y: 200 }
const REPAINT_DELAY = 180
const MINIMAP_WIDTH = 180
const MINIMAP_SCALE = MINIMAP_WIDTH / MAP_WIDTH

@Component({
	selector: 'lx-minimap',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			role="img"
			aria-label="Minimapa"
			[style.width.px]="width"
			[style.height.px]="height"
			style="position: absolute; right: 12px; bottom: 12px; border: var(--border-width) solid var(--outline); border-radius: var(--radius); overflow: hidden; background: var(--surface); touch-action: none; cursor: crosshair"
			(pointerdown)="press($event)"
			(pointermove)="centerOn($event)"
		>
			<canvas #minimap [width]="width" [height]="height" style="display: block"></canvas>
			@if (visible(); as box) {
				<div [style.left.px]="box.left" [style.top.px]="box.top" [style.width.px]="box.width" [style.height.px]="box.height" style="position: absolute; border: 2px solid var(--accent); background: var(--accent-soft); box-sizing: border-box"></div>
			}
		</div>
	`,
})
export class MinimapView {
	readonly view = input.required<PanZoom>()
	readonly source = input.required<HTMLCanvasElement | null>()
	readonly width = MINIMAP_WIDTH
	readonly height = MAP_HEIGHT * MINIMAP_SCALE
	readonly minimap = viewChild.required<ElementRef<HTMLCanvasElement>>('minimap')
	readonly current = track(this.view, (view) => view.value())
	readonly viewport = track(this.view, (view) => view.viewportSize())
	readonly visible = computed(() => {
		const current = this.current()
		const viewport = this.viewport()
		if (viewport === undefined) return undefined
		return {
			left: (-current.x / current.scale) * MINIMAP_SCALE,
			top: (-current.y / current.scale) * MINIMAP_SCALE,
			width: (viewport.width / current.scale) * MINIMAP_SCALE,
			height: (viewport.height / current.scale) * MINIMAP_SCALE,
		}
	})

	constructor() {
		effect(() => {
			const source = this.source()
			if (source === null) return
			this.minimap().nativeElement.getContext('2d')!.drawImage(source, 0, 0, this.width, this.height)
		})
	}

	press(event: PointerEvent): void {
		;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
		this.centerOn(event)
	}

	centerOn(event: PointerEvent): void {
		const view = this.view()
		const viewport = view.viewportSize()
		if (viewport === undefined || event.buttons === 0) return
		const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
		const contentX = (event.clientX - bounds.left) / MINIMAP_SCALE
		const contentY = (event.clientY - bounds.top) / MINIMAP_SCALE
		const current = view.value()
		view.set({ x: viewport.width / 2 - contentX * current.scale, y: viewport.height / 2 - contentY * current.scale, scale: current.scale })
	}
}

@Component({
	selector: 'lx-viewer-lab',
	imports: [IconView, LxKeys, LxPanZoom, LxPart, MinimapView, SliderView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: grid; grid-template-rows: auto 1fr; height: 100%">
			<div class="page" style="padding-bottom: 0">
				<div class="row">
					<div class="grow">
						<h1>Visualizador</h1>
						<p class="muted small">Roda do mouse dá zoom no ponto sob o cursor, arrastar move, setas e + − 0 1 funcionam com o foco aqui. O PanZoom só guarda a posição e a escala.</p>
					</div>
					<span class="badge">{{ percent() }}%</span>
				</div>
				<div class="row">
					<button class="btn" data-size="small" data-icon (click)="zoomFromCenter(view.stepFactor)" aria-label="Aproximar"><lx-icon name="Plus" [size]="16" /></button>
					<button class="btn" data-size="small" data-icon (click)="zoomFromCenter(1 / view.stepFactor)" aria-label="Afastar"><lx-icon name="Minus" [size]="16" /></button>
					<button class="btn" data-size="small" (click)="fitMap()"><lx-icon name="Maximize" [size]="14" /> ajustar</button>
					<button class="btn" data-size="small" (click)="view.actualSize()"><lx-icon name="ScanSearch" [size]="14" /> 100%</button>
					<span class="small muted">mapa</span>
					<div style="width: 200px"><lx-slider [control]="seed" label="Mapa" /></div>
				</div>
			</div>
			<div style="position: relative; margin: var(--gap); min-height: 0; border: var(--border-width) solid var(--outline); border-radius: var(--radius); overflow: hidden; background: var(--surface)">
				<div #viewport role="application" aria-label="Mapa" [lxPanZoom]="view" [lxPart]="view" partName="root" [lxKeys]="view" style="position: absolute; inset: 0; overflow: hidden; cursor: grab; outline: none">
					<div [style.width.px]="mapWidth" [style.height.px]="mapHeight" [style.transform]="transformText()" style="transform-origin: 0 0; position: absolute; will-change: transform">
						<canvas #terrain [style.width.px]="mapWidth" [style.height.px]="mapHeight" style="display: block"></canvas>
						@for (place of places(); track place.name) {
							<div [style.left.px]="place.x" [style.top.px]="place.y" [style.transform]="'scale(' + 1 / transform().scale + ')'" style="position: absolute; transform-origin: 0 0; pointer-events: none; display: flex; align-items: center; gap: 4px">
								<span style="width: 10px; height: 10px; border-radius: 50%; background: var(--accent); border: 2px solid #fff"></span>
								<span class="badge" style="background: rgba(0, 0, 0, 0.6); color: #fff">{{ place.name }}</span>
							</div>
						}
					</div>
				</div>
				<lx-minimap [view]="view" [source]="source()" />
			</div>
		</div>
	`,
})
export class ViewerLabView {
	readonly mapWidth = MAP_WIDTH
	readonly mapHeight = MAP_HEIGHT
	readonly view = new PanZoom({ minimumScale: 0.2, maximumScale: 8 })
	readonly seed = new Slider({ min: 1, max: 30, step: 1, value: 5 })
	readonly requestTerrain = createTerrainRequester()
	readonly seedValue = fromReactive(this.seed.value)
	readonly transform = fromReactive(this.view.value)
	readonly viewport = fromReactive(this.view.viewportSize)
	readonly viewportElement = viewChild.required<ElementRef<HTMLDivElement>>('viewport')
	readonly terrain = viewChild.required<ElementRef<HTMLCanvasElement>>('terrain')
	readonly source = signal<HTMLCanvasElement | null>(null)
	readonly percent = computed(() => Math.round(this.transform().scale * 100))
	readonly transformText = computed(() => `translate(${this.transform().x}px, ${this.transform().y}px) scale(${this.transform().scale})`)
	readonly places = computed(() => {
		const random = new Random(this.seedValue())
		return PLACE_NAMES.slice(0, PLACE_COUNT).map((name) => ({ name, x: random.int(60, MAP_WIDTH - 60), y: random.int(60, MAP_HEIGHT - 60) }))
	})

	constructor() {
		effect((onCleanup) => {
			const seed = this.seedValue()
			let discarded = false
			const timer = setTimeout(async () => {
				const pixels = await this.requestTerrain(seed)
				if (discarded || pixels === null) return
				const canvas = this.terrain().nativeElement
				drawTerrain(canvas, pixels)
				this.source.set(canvas)
			}, REPAINT_DELAY)
			onCleanup(() => {
				discarded = true
				clearTimeout(timer)
			})
		})
		const destroyed = inject(DestroyRef)
		afterNextRender(() => {
			destroyed.onDestroy(whenElementFirstVisible(this.viewportElement().nativeElement, () => this.fitMap()))
		})
	}

	fitMap(): void {
		const element = this.viewportElement().nativeElement
		this.view.fit({ width: MAP_WIDTH, height: MAP_HEIGHT }, { width: element.clientWidth, height: element.clientHeight })
	}

	zoomFromCenter(factor: number): void {
		const viewport = this.viewport()
		this.view.zoomAt(factor, viewport === undefined ? ZOOM_CENTER_FALLBACK : { x: viewport.width / 2, y: viewport.height / 2 })
	}
}
