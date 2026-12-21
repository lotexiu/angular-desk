import { ChangeDetectionStrategy, Component, effect, ElementRef, input, untracked, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { CanvasUtils } from '@lotexiu/dom'
import type { TCanvasMount } from '@lotexiu/dom'
import { reportRender } from '../../atlas/core/threads'
import { PROGRAMS } from '../../atlas/render/programs/registry'
import { deskTheme } from '../../atlas/themes/engine'

@Component({
	selector: 'lx-canvas-layer',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<div #container [class]="className()" [style.opacity]="opacity()"></div>`,
	host: { style: 'display: contents' },
})
export class CanvasLayerView {
	readonly program = input.required<string>()
	readonly layer = input.required<'background' | 'effect'>()
	readonly className = input('canvas-layer')
	readonly interactive = input(false)
	readonly opacity = input<number>()
	readonly container = viewChild.required<ElementRef<HTMLDivElement>>('container')
	readonly adjustments = fromReactive(deskTheme.activeAdjustments)
	readonly mode = fromReactive(deskTheme.mode)
	#renderer: TCanvasMount | undefined

	constructor() {
		effect((onCleanup) => {
			const container = this.container().nativeElement
			const program = this.program()
			const layer = this.layer()
			const interactive = this.interactive()
			const renderer = CanvasUtils.mount({
				container,
				program,
				createWorker: () => new Worker(new URL('../../atlas/render/worker.ts', import.meta.url), { type: 'module' }),
				fallback: PROGRAMS.get(program),
				interactive,
				animated: this.adjustments().animated !== false,
				settings: { mode: untracked(this.mode) },
				onReport: (report) => reportRender.cost(layer, report),
				onThread: (mode) => {
					container.dataset['render'] = mode
					reportRender.start(layer, program, mode)
				},
			})
			this.#renderer = renderer
			onCleanup(() => {
				renderer.dispose()
				this.#renderer = undefined
				reportRender.stop(layer)
			})
		})
		effect(() => {
			this.#renderer?.setAnimated(this.adjustments().animated !== false)
		})
		effect(() => {
			const mode = this.mode()
			untracked(() => this.#renderer?.setSettings({ mode }))
		})
	}
}
