import { ChangeDetectionStrategy, Component } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { calculation, calculationPreview, calculationProblem, calculations, CALCULATOR_KEYS, handleCalculatorKey, pressCalculatorKey, typeCalculation } from '@lotexiu/atlas/apps/calculadora/state'
import { LxAutofocus } from '../../ui/bindings'

@Component({
	selector: 'lx-calculator',
	imports: [LxAutofocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div class="calculator">
			<div class="calculator-history">
				@for (entry of history(); track entry.id) {
					<button type="button" title="Usar este resultado" (click)="type(entry.plain)"><span class="muted small">{{ entry.expression }}</span><strong>{{ entry.result }}</strong></button>
				} @empty {
					<p class="muted small">Digite ou use os botões. O resultado é exato, sem o erro do ponto flutuante.</p>
				}
			</div>
			<div class="calculator-screen">
				<input #field data-window-keys lxAutofocus class="field" aria-label="Conta" autocomplete="off" [value]="text()" (input)="type(field.value)" (keydown)="handleKey($event)" />
				<span class="small" role="status" [style.color]="problem() === undefined ? null : 'var(--danger)'">{{ problem() ?? preview() }}</span>
			</div>
			<div class="calculator-keys">
				@for (key of keys; track key[0]) {
					<button type="button" class="btn" [attr.data-tone]="key[1]" [attr.data-kind]="key[0] === '=' ? 'primary' : null" [attr.aria-label]="key[2]" (click)="press(key[0])">{{ key[0] }}</button>
				}
			</div>
		</div>
	`,
})
export class CalculatorView {
	readonly keys = CALCULATOR_KEYS
	readonly text = fromReactive(calculation)
	readonly preview = fromReactive(calculationPreview)
	readonly problem = fromReactive(calculationProblem)
	readonly history = fromReactive(calculations)
	readonly type = typeCalculation
	readonly press = pressCalculatorKey
	readonly handleKey = handleCalculatorKey
}
