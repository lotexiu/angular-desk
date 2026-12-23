import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { LENS_ID } from '@lotexiu/atlas/effects/info'
import { EFFECT_BY_ID, mouseEffect } from '@lotexiu/atlas/effects/registry'
import { CanvasLayerView } from './canvas-layer'
import { LensLayerView } from './lens-layer'

@Component({
	selector: 'lx-physics-layer',
	imports: [CanvasLayerView, LensLayerView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (effectIdentifier() === lensIdentifier) {
			<lx-lens-layer />
		} @else if (program(); as current) {
			<lx-canvas-layer [program]="current" layer="effect" className="physics-layer" [interactive]="true" />
		}
	`,
})
export class PhysicsLayerView {
	readonly lensIdentifier = LENS_ID
	readonly effectIdentifier = fromReactive(mouseEffect)
	readonly program = computed(() => (EFFECT_BY_ID.has(this.effectIdentifier()) ? `effect:${this.effectIdentifier()}` : undefined))
}
