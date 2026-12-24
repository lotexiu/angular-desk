import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, input, model, signal, viewChild } from '@angular/core'
import { IconView } from './icon'

@Component({
	selector: 'lx-password-field',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<span class="password-field">
			<input #field class="field" [type]="visible() ? 'text' : 'password'" [attr.aria-label]="label()" [placeholder]="label()" [attr.autocomplete]="autoComplete()" [value]="value()" (input)="value.set($any($event.target).value)" />
			<div>
				<button type="button" class="window-button" [attr.aria-label]="visible() ? 'Esconder senha' : 'Mostrar senha'" [attr.aria-pressed]="visible()" (click)="visible.set(!visible())"><lx-icon [name]="visible() ? 'EyeOff' : 'Eye'" /></button>
				<ng-content />
			</div>
		</span>
	`,
})
export class PasswordFieldView {
	readonly label = input.required<string>()
	readonly autoComplete = input.required<'current-password' | 'new-password'>()
	readonly focused = input(false)
	readonly value = model.required<string>()
	readonly visible = signal(false)
	readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field')

	constructor() {
		afterNextRender(() => {
			if (this.focused()) this.field().nativeElement.focus()
		})
	}
}
