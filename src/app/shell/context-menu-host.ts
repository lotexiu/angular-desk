import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, effect, ElementRef, forwardRef, input, signal, viewChild } from '@angular/core'
import { fromReactive, LxPart, track } from '@lotexiu/angular'
import { contextMenu, createContextMenu, followContextMenu, menuPosition } from '@lotexiu/atlas/core/context-menu'
import type { TContextMenu, TContextMenuState } from '@lotexiu/atlas/core/context-menu'
import { bindLayer, LxPortal } from '../ui/bindings'
import { MenuEntryView } from '../ui/navigation-controls'

@Component({
	selector: 'lx-context-menu-level',
	imports: [LxPart, LxPortal, MenuEntryView, forwardRef(() => ContextMenuLevelView)],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #root lxPortal class="popup" [lxPart]="control()" partName="menu" [style.left.px]="position().x" [style.top.px]="position().y" (keydown)="pressKey($event)" (contextmenu)="$event.preventDefault()">
			@for (entry of entries(); track entry.key) {
				<lx-menu-entry [control]="control()" [itemKey]="entry.key" [label]="entry.label" [separated]="entry.item.separated" />
			}
		</div>
		@for (submenu of submenus(); track submenu.menuId) {
			<lx-context-menu-level [control]="submenu" [state]="state()" />
		}
	`,
})
export class ContextMenuLevelView {
	readonly control = input.required<TContextMenu>()
	readonly state = input.required<TContextMenuState>()
	readonly root = viewChild<ElementRef<HTMLElement>>('root')
	readonly entries = track(this.control, (control) => control.collection.entries())
	readonly open = track(this.control, (control) => control.value())
	readonly submenus = track(this.control, (control): readonly TContextMenu[] => {
		const submenu = control.openSubmenu()
		return submenu === undefined ? [] : [submenu]
	})
	readonly position = signal({ x: 0, y: 0 })

	constructor() {
		afterRenderEffect(() => {
			const element = this.root()?.nativeElement
			if (!this.open() || element === undefined) return
			this.position.set(menuPosition(this.control(), this.state(), element))
			if (this.control().parent === undefined) element.focus()
		})
	}

	pressKey(event: KeyboardEvent): void {
		if (this.control().parent === undefined) this.control().keydown(event)
	}
}

@Component({
	selector: 'lx-open-context-menu',
	imports: [ContextMenuLevelView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<lx-context-menu-level [control]="control()" [state]="state()" />`,
})
export class OpenContextMenuView {
	readonly state = input.required<TContextMenuState>()
	readonly control = computed(() => createContextMenu(this.state()))
	readonly open = track(this.control, (control) => control.value())

	constructor() {
		effect((onCleanup) => {
			this.control().show()
			onCleanup(followContextMenu(this.control(), this.state()))
		})
		bindLayer(this.control, this.open)
	}
}

@Component({
	selector: 'lx-context-menu-host',
	imports: [OpenContextMenuView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (state(); as current) {
			@for (key of [keyOf(current)]; track key) {
				<lx-open-context-menu [state]="current" />
			}
		}
	`,
})
export class ContextMenuHostView {
	readonly state = fromReactive(contextMenu)

	keyOf(state: TContextMenuState): string {
		return `${state.x}-${state.y}-${state.actions.length}`
	}
}
