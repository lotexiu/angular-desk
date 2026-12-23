import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { LxHtml } from '../ui/bindings'
import { backdropOf, followParallax } from '@lotexiu/atlas/themes/backdrops'
import type { TCanvasBackdrop, TMarkupBackdrop } from '@lotexiu/atlas/themes/backdrops'
import { deskTheme } from '@lotexiu/atlas/themes/engine'
import type { TStyleInfo } from '@lotexiu/atlas/themes/types'
import { CanvasLayerView } from './canvas-layer'

@Component({
	selector: 'lx-backdrop',
	imports: [CanvasLayerView, LxHtml],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		@if (canvas(); as current) {
			@if (current.wrapperClass) {
				<div [class]="current.wrapperClass">
					<lx-canvas-layer [program]="current.program" layer="background" className="canvas-fill" [interactive]="current.interactive" [opacity]="current.opacity" />
				</div>
			} @else {
				<lx-canvas-layer [program]="current.program" layer="background" className="canvas-fill" [interactive]="current.interactive" [opacity]="current.opacity" />
			}
		}
		@if (markup(); as current) {
			<div #markupHost style="display: contents" [lxHtml]="current.markup"></div>
		}
	`,
})
export class BackdropView {
	readonly info = fromReactive(deskTheme.components)
	readonly mode = fromReactive(deskTheme.mode)
	readonly backdrop = computed(() => backdropOf((this.info() as TStyleInfo).backdrop, this.mode()))
	readonly canvas = computed(() => {
		const current = this.backdrop()
		return current?.kind === 'canvas' ? (current as TCanvasBackdrop) : undefined
	})
	readonly markup = computed(() => {
		const current = this.backdrop()
		return current?.kind === 'markup' ? (current as TMarkupBackdrop) : undefined
	})
	readonly markupHost = viewChild<ElementRef<HTMLElement>>('markupHost')

	constructor() {
		effect((onCleanup) => {
			const host = this.markupHost()
			if (host === undefined || this.markup()?.parallax !== true) return
			onCleanup(followParallax(host.nativeElement))
		})
	}
}
