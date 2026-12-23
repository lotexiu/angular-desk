import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, effect, ElementRef, input, signal, viewChild } from '@angular/core'
import { fromReactive, LxKeys, LxPart, track } from '@lotexiu/angular'
import { Menu } from '@lotexiu/typescript'
import { closeContextMenu, contextMenu } from '@lotexiu/atlas/core/context-menu'
import type { TContextMenuState } from '@lotexiu/atlas/core/context-menu'
import { bindLayer, bindOutsidePointer } from '../ui/bindings'
import { MenuEntryView } from '../ui/navigation-controls'

const EDGE_GAP = 8

@Component({
	selector: 'lx-open-context-menu',
	imports: [LxPart, LxKeys, MenuEntryView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #root class="popup" tabindex="-1" [lxPart]="control()" partName="menu" [lxKeys]="control()" [style.left.px]="position().x" [style.top.px]="position().y" (contextmenu)="$event.preventDefault()">
			@for (entry of entries(); track entry.key) {
				<lx-menu-entry [control]="control()" [itemKey]="entry.key" [label]="entry.label" />
			}
		</div>
	`,
})
export class OpenContextMenuView {
	readonly state = input.required<TContextMenuState>()
	readonly root = viewChild<ElementRef<HTMLElement>>('root')
	readonly control = computed(() => {
		const state = this.state()
		return new Menu<unknown, string>({
			items: state.actions.map((action, index) => ({ value: String(index), label: action.label, disabled: action.disabled ?? false })),
			onAction: (key) => state.actions[Number(key)]?.run(),
		})
	})
	readonly entries = track(this.control, (control) => control.collection.entries())
	readonly open = track(this.control, (control) => control.value())
	readonly position = signal({ x: 0, y: 0 })

	constructor() {
		effect((onCleanup) => {
			const control = this.control()
			control.show()
			onCleanup(control.value.subscribe((open) => {
				if (!open && contextMenu() === this.state()) closeContextMenu()
			}))
		})
		afterRenderEffect(() => {
			const element = this.root()?.nativeElement
			const state = this.state()
			if (!this.open() || element === undefined) return
			const bounds = element.getBoundingClientRect()
			this.position.set({ x: Math.max(EDGE_GAP, Math.min(state.x, window.innerWidth - bounds.width - EDGE_GAP)), y: Math.max(EDGE_GAP, Math.min(state.y, window.innerHeight - bounds.height - EDGE_GAP)) })
			element.focus()
		})
		bindOutsidePointer(() => [this.root()?.nativeElement], () => this.control().interactOutside(), signal(true))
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
