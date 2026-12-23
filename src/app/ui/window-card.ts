import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { track } from '@lotexiu/angular'
import { openContextMenu } from '@lotexiu/atlas/core/context-menu'
import type { TDeskWindow } from '@lotexiu/atlas/core/desk'
import { windowActions } from '@lotexiu/atlas/shell/actions'
import { IconView } from './icon'

@Component({
	selector: 'lx-window-card',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<button type="button" class="window-card" [attr.title]="managed().data.app.title" [attr.data-chosen]="chosen() ? '' : null" [attr.data-minimized]="state() === 'minimized' ? '' : null" (click)="choose.emit()" (contextmenu)="openMenu($event)">
			<lx-icon [name]="managed().data.app.icon" [size]="32" />
			<span>{{ managed().data.app.title }}</span>
		</button>
	`,
})
export class WindowCardView {
	readonly managed = input.required<TDeskWindow>()
	readonly chosen = input(false)
	readonly choose = output<void>()
	readonly state = track(this.managed, (managed) => managed.frame.state())

	openMenu(event: MouseEvent): void {
		openContextMenu(event, windowActions(this.managed()))
	}
}
