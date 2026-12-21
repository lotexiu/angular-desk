import { ChangeDetectionStrategy, Component, effect, ElementRef, input, viewChild } from '@angular/core'
import { LxPart, track } from '@lotexiu/angular'
import { PointerUtils } from '@lotexiu/dom'
import { Checkbox, NumberField, RadioGroup, Select, Slider, Switch, TextField } from '@lotexiu/typescript'
import { LxKeys } from './bindings'
import { SelectView } from './choice-controls'

const ERROR_MESSAGES: Readonly<Record<string, string>> = {
	required: 'Obrigatório',
	pattern: 'Formato incompleto',
	tooLong: 'Texto longo demais',
}

@Component({
	selector: 'lx-slider',
	imports: [LxPart, LxKeys],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="row" style="width: 100%" [lxPart]="control()" partName="root">
			<div
				#trackElement
				class="slider-track grow"
				style="min-width: 80px"
				(pointerdown)="pressTrack($event)"
				(pointermove)="control().pointerMove(...offsetOf($event))"
				(pointerup)="control().pointerUp()"
				(pointercancel)="control().pointerUp()"
			>
				<div class="slider-range" [style.width.%]="ratio() * 100"></div>
				<div class="slider-thumb" [lxPart]="control()" partName="thumb" [lxKeys]="control()" [attr.aria-label]="label()" [style.left.%]="ratio() * 100"></div>
			</div>
			<span class="mono small" style="min-width: 44px; text-align: right">{{ text() }}</span>
		</div>
	`,
})
export class SliderView {
	readonly control = input.required<Slider>()
	readonly label = input.required<string>()
	readonly ratio = track(this.control, (control) => control.ratio())
	readonly text = track(this.control, (control) => control.text())
	readonly trackElement = viewChild.required<ElementRef<HTMLElement>>('trackElement')

	offsetOf(event: PointerEvent): [number, number] {
		return PointerUtils.offset(event, this.trackElement().nativeElement, this.control().orientation)
	}

	pressTrack(event: PointerEvent): void {
		;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
		this.control().pointerDown(...this.offsetOf(event))
	}
}

@Component({
	selector: 'lx-switch',
	imports: [LxPart, LxKeys],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button class="switch" [lxPart]="control()" partName="root" [lxKeys]="control()" [attr.aria-label]="label()" (click)="control().toggle()">
			<span class="switch-thumb" [lxPart]="control()" partName="thumb"></span>
		</button>
	`,
})
export class SwitchView {
	readonly control = input.required<Switch>()
	readonly label = input.required<string>()
}

@Component({
	selector: 'lx-checkbox',
	imports: [LxPart, LxKeys],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button class="btn" data-size="small" [lxPart]="control()" partName="root" [lxKeys]="control()" [attr.aria-label]="label()" (click)="control().toggle()">
			{{ symbol() }} {{ label() }}
		</button>
	`,
})
export class CheckboxView {
	readonly control = input.required<Checkbox>()
	readonly label = input.required<string>()
	readonly symbol = track(this.control, (control) => {
		const checked = control.value()
		return checked === true ? '☑' : checked === 'mixed' ? '▣' : '☐'
	})
}

@Component({
	selector: 'lx-radio-item',
	imports: [LxPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button class="btn" data-size="small" [lxPart]="control()" partName="item" [partKey]="choice()" [attr.data-kind]="checked() ? 'primary' : null" (click)="control().choose(choice())">{{ label() }}</button>
	`,
})
export class RadioItemView {
	readonly control = input.required<RadioGroup<string, string>>()
	readonly choice = input.required<string>()
	readonly label = track(this.control, (control) => control.collection.get(this.choice())?.label ?? this.choice())
	readonly checked = track(this.control, (control) => control.value() === this.choice())
}

@Component({
	selector: 'lx-radio-group',
	imports: [LxPart, LxKeys, RadioItemView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="row" style="gap: 4px" [lxPart]="control()" partName="root" [lxKeys]="control()" [attr.aria-label]="label()">
			@for (key of keys(); track key) {
				<lx-radio-item [control]="control()" [choice]="key" />
			}
		</div>
	`,
})
export class RadioGroupView {
	readonly control = input.required<RadioGroup<string, string>>()
	readonly label = input<string>()
	readonly keys = track(this.control, (control) => control.collection.keys())
}

@Component({
	selector: 'lx-text-field',
	imports: [LxPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span style="display: grid; gap: 2px; width: 100%">
			<input
				#inputElement
				class="field"
				[lxPart]="control()"
				partName="input"
				[attr.aria-label]="label()"
				[attr.placeholder]="placeholder()"
				[value]="value()"
				[style.border-color]="invalid() ? 'var(--danger)' : null"
				(input)="typeInto(inputElement)"
				(focus)="control().focus()"
				(blur)="control().blur()"
			/>
			<span class="small" style="color: var(--danger); min-height: 16px" [lxPart]="control()" partName="error">{{ message() }}</span>
		</span>
	`,
})
export class TextFieldView {
	readonly control = input.required<TextField<unknown>>()
	readonly label = input.required<string>()
	readonly placeholder = input<string>()
	readonly value = track(this.control, (control) => control.value())
	readonly invalid = track(this.control, (control) => control.showError())
	readonly message = track(this.control, (control) => {
		const error = control.error()
		return error === undefined ? '' : (ERROR_MESSAGES[error] ?? error)
	})

	typeInto(element: HTMLInputElement): void {
		const control = this.control()
		const { caret } = control.input(element.value, element.selectionStart ?? undefined)
		element.value = control.value()
		element.setSelectionRange(caret, caret)
	}
}

@Component({
	selector: 'lx-form-control',
	imports: [SliderView, SwitchView, CheckboxView, RadioGroupView, TextFieldView, SelectView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@switch (kind()) {
			@case ('slider') {
				<lx-slider [control]="asSlider()" [label]="label()" />
			}
			@case ('switch') {
				<lx-switch [control]="asSwitch()" [label]="label()" />
			}
			@case ('checkbox') {
				<lx-checkbox [control]="asCheckbox()" [label]="label()" />
			}
			@case ('radio') {
				<lx-radio-group [control]="asRadioGroup()" [label]="label()" />
			}
			@case ('text') {
				<lx-text-field [control]="asTextField()" [label]="label()" />
			}
			@case ('select') {
				<lx-select [control]="asSelect()" [label]="label()" />
			}
			@default {
				<span class="muted small">sem visualização para este controle</span>
			}
		}
	`,
})
export class FormControlView {
	readonly control = input.required<unknown>()
	readonly label = input.required<string>()

	kind(): string {
		const control = this.control()
		if (control instanceof Slider) return 'slider'
		if (control instanceof Switch) return 'switch'
		if (control instanceof Checkbox) return 'checkbox'
		if (control instanceof RadioGroup) return 'radio'
		if (control instanceof TextField) return 'text'
		if (control instanceof Select) return 'select'
		return 'unknown'
	}

	asSlider = () => this.control() as Slider
	asSwitch = () => this.control() as Switch
	asCheckbox = () => this.control() as Checkbox
	asRadioGroup = () => this.control() as RadioGroup<string, string>
	asTextField = () => this.control() as TextField<unknown>
	asSelect = () => this.control() as Select<unknown, string>
}

@Component({
	selector: 'lx-number-input',
	imports: [LxPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input
			#element
			[class]="className()"
			[lxPart]="control()"
			partName="input"
			[attr.aria-label]="label()"
			[value]="text()"
			[style.border-color]="invalid() ? 'var(--danger)' : null"
			(input)="control().input(element.value)"
			(keydown)="control().keydown($event)"
			(focus)="control().focus()"
			(blur)="control().blur()"
		/>
	`,
})
export class NumberInputView {
	readonly control = input.required<NumberField>()
	readonly label = input.required<string>()
	readonly className = input('field')
	readonly element = viewChild.required<ElementRef<HTMLInputElement>>('element')
	readonly text = track(this.control, (control) => control.text())
	readonly invalid = track(this.control, (control) => control.invalid())

	constructor() {
		effect((onCleanup) => {
			const element = this.element().nativeElement
			const control = this.control()
			element.addEventListener('wheel', control.wheel, { passive: false })
			onCleanup(() => element.removeEventListener('wheel', control.wheel))
		})
	}
}
