import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core'
import { LxKeys, LxPart, track } from '@lotexiu/angular'
import type { Combobox, Listbox, Select } from '@lotexiu/typescript'
import { bindLayer, bindOutsidePointer } from './bindings'
import { IconView } from './icon'

type TChoiceControl = Select<unknown, string> | Combobox<unknown, string> | Listbox<unknown, string>

@Component({
	selector: 'lx-choice-option',
	imports: [LxPart, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="option" [lxPart]="control()" partName="option" [partKey]="optionKey()" (pointerdown)="$event.preventDefault()" (pointerenter)="control().hover(optionKey())" (click)="choose.emit($event)">
			<span class="row" style="gap: 8px">
				<span style="width: 14px; display: inline-grid">
					@if (selected()) {
						<lx-icon name="Check" [size]="14" />
					}
				</span>
				{{ label() }}
			</span>
		</div>
	`,
})
export class ChoiceOptionView {
	readonly control = input.required<TChoiceControl>()
	readonly optionKey = input.required<string>()
	readonly label = input.required<string>()
	readonly choose = output<MouseEvent>()
	readonly selected = track(this.control, (control) => control.parts.option(this.optionKey())['aria-selected'] === 'true')
}

@Component({
	selector: 'lx-select',
	imports: [LxPart, LxKeys, ChoiceOptionView, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="position: relative; width: 100%">
			<span [lxPart]="control()" partName="label" hidden>{{ label() }}</span>
			<div
				class="field row"
				style="justify-content: space-between; cursor: pointer; flex-wrap: nowrap"
				[lxPart]="control()"
				partName="trigger"
				[lxKeys]="control()"
				(click)="control().toggleOpen()"
				(blur)="control().hide()"
			>
				<span>{{ selectedLabel() ?? placeholder() }}</span>
				<lx-icon name="ChevronDown" />
			</div>
			<div
				class="listbox"
				[lxPart]="control()"
				partName="listbox"
				[hidden]="!open()"
				style="position: absolute; z-index: 20; left: 0; right: 0"
				[style.top]="opensUpward() ? null : 'calc(100% + 4px)'"
				[style.bottom]="opensUpward() ? 'calc(100% + 4px)' : null"
			>
				@for (entry of entries(); track entry.key) {
					<lx-choice-option [control]="control()" [optionKey]="entry.key" [label]="entry.label" (choose)="control().choose(entry.key)" />
				}
			</div>
		</div>
	`,
})
export class SelectView {
	readonly control = input.required<Select<unknown, string>>()
	readonly label = input.required<string>()
	readonly placeholder = input('Selecione…')
	readonly opensUpward = input(false)
	readonly entries = track(this.control, (control) => control.collection.entries())
	readonly selectedLabel = track(this.control, (control) => control.selectedLabel())
	readonly open = track(this.control, (control) => control.open())

	constructor() {
		bindLayer(this.control, this.open)
	}
}

@Component({
	selector: 'lx-combobox',
	imports: [LxPart, LxKeys, ChoiceOptionView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #root style="position: relative; width: 100%">
			<input
				class="field"
				[lxPart]="control()"
				partName="input"
				[lxKeys]="control()"
				[attr.aria-label]="label()"
				[value]="text()"
				placeholder="Digite para buscar…"
				(input)="control().input($any($event.target).value)"
				(blur)="control().commit()"
				(click)="control().show()"
			/>
			<div class="listbox" [lxPart]="control()" partName="listbox" [hidden]="!open()" style="position: absolute; z-index: 20; top: calc(100% + 4px); left: 0; right: 0">
				@if (empty()) {
					<div class="muted small" style="padding: 8px">Nenhum resultado.</div>
				}
				@for (entry of entries(); track entry.key) {
					<lx-choice-option [control]="control()" [optionKey]="entry.key" [label]="entry.label" (choose)="control().choose(entry.key)" />
				}
			</div>
		</div>
	`,
})
export class ComboboxView {
	readonly control = input.required<Combobox<unknown, string>>()
	readonly label = input.required<string>()
	readonly root = viewChild.required<ElementRef<HTMLElement>>('root')
	readonly text = track(this.control, (control) => control.inputValue())
	readonly entries = track(this.control, (control) => control.collection.entries())
	readonly empty = track(this.control, (control) => control.empty())
	readonly open = track(this.control, (control) => control.open())

	constructor() {
		bindOutsidePointer(() => [this.root().nativeElement], () => this.control().interactOutside(), this.open)
		bindLayer(this.control, this.open)
	}
}

@Component({
	selector: 'lx-listbox',
	imports: [LxPart, LxKeys, ChoiceOptionView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #root class="listbox" tabindex="-1" [lxPart]="control()" partName="root" [lxKeys]="control()" [attr.aria-label]="label()" style="width: 100%">
			@if (entries().length === 0) {
				<span class="muted small" style="padding: 8px">Nada por aqui.</span>
			}
			@for (entry of entries(); track entry.key) {
				<lx-choice-option [control]="control()" [optionKey]="entry.key" [label]="entry.label" (choose)="press(entry.key, $event)" />
			}
		</div>
	`,
})
export class ListboxView {
	readonly control = input.required<Listbox<unknown, string>>()
	readonly label = input.required<string>()
	readonly root = viewChild.required<ElementRef<HTMLElement>>('root')
	readonly entries = track(this.control, (control) => control.collection.entries())

	press(key: string, event: MouseEvent): void {
		this.root().nativeElement.focus()
		this.control().press(key, { extend: event.shiftKey })
	}
}
