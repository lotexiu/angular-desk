import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { EFFECT_BY_ID, mouseEffect } from '../../atlas/effects/registry'
import { CanvasLayerView } from './canvas-layer'

@Component({
	selector: 'lx-physics-layer',
	imports: [CanvasLayerView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (program(); as current) {
			<lx-canvas-layer [program]="current" layer="effect" className="physics-layer" [interactive]="true" />
		}
	`,
})
export class PhysicsLayerView {
	readonly effectIdentifier = fromReactive(mouseEffect)
	readonly program = computed(() => (EFFECT_BY_ID.has(this.effectIdentifier()) ? `effect:${this.effectIdentifier()}` : undefined))
}
