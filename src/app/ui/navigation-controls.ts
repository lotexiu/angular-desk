import { ChangeDetectionStrategy, Component, contentChild, effect, ElementRef, input, TemplateRef, viewChild } from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import { LxKeys, LxPart, track } from '@lotexiu/angular'
import type { Menu, Pagination, Tabs } from '@lotexiu/typescript'
import { bindLayer, bindOutsidePointer } from './bindings'
import { IconView } from './icon'

@Component({
	selector: 'lx-tab-button',
	imports: [LxPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<button #button class="tab" [lxPart]="control()" partName="tab" [partKey]="tabKey()" (click)="control().choose(tabKey())">{{ label() }}</button>`,
})
export class TabButtonView {
	readonly control = input.required<Tabs<unknown, string>>()
	readonly tabKey = input.required<string>()
	readonly label = input.required<string>()
	readonly active = track(this.control, (control) => control.navigation.active())
	readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button')

	constructor() {
		effect(() => {
			const element = this.button().nativeElement
			if (this.active() === this.tabKey() && element.parentElement?.contains(document.activeElement)) element.focus()
		})
	}
}

@Component({
	selector: 'lx-tabs',
	host: { style: 'display: contents' },
	imports: [LxPart, LxKeys, TabButtonView, NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: grid; gap: var(--gap); min-height: 0">
			<div class="tabs-list" [lxPart]="control()" partName="list" [lxKeys]="control()" [attr.aria-label]="label()">
				@for (entry of entries(); track entry.key) {
					<lx-tab-button [control]="control()" [tabKey]="entry.key" [label]="entry.label" />
				}
			</div>
			@if (panelTemplate(); as template) {
				@if (selected(); as current) {
					<div [lxPart]="control()" partName="panel" [partKey]="current">
						<ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ $implicit: current }" />
					</div>
				}
			}
		</div>
	`,
})
export class TabsView {
	readonly control = input.required<Tabs<unknown, string>>()
	readonly label = input.required<string>()
	readonly panelTemplate = contentChild(TemplateRef)
	readonly entries = track(this.control, (control) => control.collection.entries())
	readonly selected = track(this.control, (control) => control.selected())
}

@Component({
	selector: 'lx-menu-entry',
	imports: [LxPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (separated()) {
			<div role="separator" class="menu-separator"></div>
		}
		<div class="option" style="white-space: nowrap" [lxPart]="control()" partName="item" [partKey]="itemKey()" [style.opacity]="disabled() ? 0.45 : 1" (pointerenter)="control().hover(itemKey())" (click)="control().activate(itemKey())">{{ label() }}</div>
	`,
})
export class MenuEntryView<TItem> {
	readonly control = input.required<Menu<TItem, string>>()
	readonly itemKey = input.required<string>()
	readonly label = input.required<string>()
	readonly separated = input<boolean | undefined>(false)
	readonly disabled = track(this.control, (control) => control.parts.item(this.itemKey())['aria-disabled'] === 'true')
}

@Component({
	selector: 'lx-menu',
	imports: [LxPart, MenuEntryView, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #root style="position: relative; display: inline-block">
			<button type="button" class="btn" [lxPart]="control()" partName="trigger" (click)="toggle()" (keydown)="pressKey($event)">
				{{ label() }}
				<lx-icon name="ChevronDown" [size]="14" />
			</button>
			<div #list class="listbox" tabindex="-1" [lxPart]="control()" partName="menu" [hidden]="!open()" style="position: absolute; z-index: 20; top: calc(100% + 4px); left: 0; min-width: 180px" (keydown)="pressKey($event)">
				@for (entry of entries(); track entry.key) {
					<lx-menu-entry [control]="control()" [itemKey]="entry.key" [label]="entry.label" />
				}
			</div>
		</div>
	`,
})
export class MenuView {
	readonly control = input.required<Menu<unknown, string>>()
	readonly label = input.required<string>()
	readonly root = viewChild.required<ElementRef<HTMLElement>>('root')
	readonly list = viewChild.required<ElementRef<HTMLElement>>('list')
	readonly entries = track(this.control, (control) => control.collection.entries())
	readonly open = track(this.control, (control) => control.value())

	constructor() {
		bindOutsidePointer(() => [this.root().nativeElement], () => this.control().interactOutside(), this.open)
		bindLayer(this.control, this.open)
	}

	toggle(): void {
		this.control().toggle()
		this.list().nativeElement.focus()
	}

	pressKey(event: KeyboardEvent): void {
		if (this.control().keydown(event)) this.list().nativeElement.focus()
	}
}

@Component({
	selector: 'lx-page-button',
	imports: [LxPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<button type="button" class="btn" data-size="small" [lxPart]="control()" partName="page" [partKey]="page()" [attr.data-kind]="current() ? 'primary' : null" (click)="control().goTo(page())">{{ page() }}</button>`,
})
export class PageButtonView {
	readonly control = input.required<Pagination>()
	readonly page = input.required<number>()
	readonly current = track(this.control, (control) => control.parts.page(this.page())['aria-current'] === 'page')
}

@Component({
	selector: 'lx-pagination',
	imports: [LxPart, PageButtonView, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav class="row" style="gap: 4px" [attr.aria-label]="label()">
			<button type="button" class="btn" data-size="small" [lxPart]="control()" partName="previous" aria-label="Página anterior" (click)="control().previous()"><lx-icon name="ChevronLeft" [size]="14" /></button>
			@for (item of items(); track $index) {
				@if (item.type === 'page') {
					<lx-page-button [control]="control()" [page]="item.page" />
				} @else {
					<span class="muted">…</span>
				}
			}
			<button type="button" class="btn" data-size="small" [lxPart]="control()" partName="next" aria-label="Próxima página" (click)="control().next()"><lx-icon name="ChevronRight" [size]="14" /></button>
		</nav>
	`,
})
export class PaginationView {
	readonly control = input.required<Pagination>()
	readonly label = input.required<string>()
	readonly items = track(this.control, (control) => control.items())
}
