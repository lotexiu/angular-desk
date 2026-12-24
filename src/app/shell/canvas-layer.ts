import { ChangeDetectionStrategy, Component, effect, ElementRef, input, untracked, viewChild } from '@angular/core'
import { mountCanvasLayer } from '@lotexiu/atlas/render/canvas-layer'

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

	constructor() {
		effect((onCleanup) => {
			const container = this.container().nativeElement
			const options = { program: this.program(), layer: this.layer(), interactive: this.interactive() }
			onCleanup(untracked(() => mountCanvasLayer(container, options)))
		})
	}
}
