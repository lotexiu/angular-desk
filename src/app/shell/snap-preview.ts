import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { desk, windowDesk } from '@lotexiu/atlas/core/desk'

@Component({
	selector: 'lx-snap-preview',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		@if (rectangle(); as area) {
			<div class="snap-preview" [style.translate]="area.x + 'px ' + area.y + 'px'" [style.width.px]="area.width" [style.height.px]="area.height" [style.z-index]="layer()"></div>
		}
	`,
})
export class SnapPreviewView {
	readonly rectangle = fromReactive(windowDesk.previewRect)
	readonly windows = fromReactive(desk.windows)
	readonly layer = computed(() => this.windows().length - 1)
}
