import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { windowSwitcher } from '@lotexiu/atlas/core/desk'
import { focusWindow } from '@lotexiu/atlas/shell/window-element'
import { WindowCardView } from '../ui/window-card'

@Component({
	selector: 'lx-window-switcher',
	imports: [WindowCardView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (windows().length > 0) {
			<div class="window-switcher" role="group" aria-label="Alternar janela">
				@for (managed of windows(); track managed.id) {
					<lx-window-card [managed]="managed" [chosen]="managed.id === chosenId()" (choose)="choose(managed.id)" />
				}
				<span class="visually-hidden" role="status">{{ chosenTitle() }}</span>
			</div>
		}
	`,
})
export class WindowSwitcherView {
	readonly windows = fromReactive(windowSwitcher.windows)
	readonly chosenId = fromReactive(windowSwitcher.chosenId)
	readonly chosenTitle = computed(() => this.windows().find((managed) => managed.id === this.chosenId())?.data.app.title)

	choose(id: string): void {
		windowSwitcher.cancel()
		focusWindow(id)
	}
}
