import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { Form } from '@lotexiu/typescript'
import type { TControlDefinitions } from '@lotexiu/typescript'
import { notify } from '../../../atlas/core/notifications'
import { FormControlView } from '../../ui/controls'

const REGISTRATION_DEFINITIONS = {
	name: { kind: 'text', label: 'Nome completo', default: '', required: true, maxLength: 60 },
	phone: { kind: 'text', label: 'Telefone', default: '', mask: '(00) 00000-0000' },
	postalCode: { kind: 'text', label: 'CEP', default: '', mask: '00000-000' },
	age: { kind: 'range', label: 'Idade', default: 30, min: 18, max: 90, step: 1 },
	plan: { kind: 'choice', label: 'Plano', default: 'basic', options: ['basic', 'plus', 'pro'], optionLabels: { basic: 'Básico', plus: 'Plus', pro: 'Pro' }, control: 'radio' },
	contact: { kind: 'choice', label: 'Contato preferido', default: 'email', options: ['email', 'phone', 'message'], optionLabels: { email: 'E-mail', phone: 'Ligação', message: 'Mensagem' } },
	newsletter: { kind: 'toggle', label: 'Receber novidades', default: false, control: 'checkbox' },
	notifications: { kind: 'toggle', label: 'Notificações', default: true },
} as const satisfies TControlDefinitions

const EXAMPLE_VALUES = { name: 'Maria Souza', phone: '11987654321', postalCode: '01310100', age: 41, plan: 'pro', contact: 'phone', newsletter: true, notifications: false } as const

@Component({
	selector: 'lx-registration-form',
	imports: [FormControlView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<div>
				<h1>Formulário gerado</h1>
				<p class="muted small">Só a lista de definições existe aqui: o Form cria os controles certos (campo com máscara, slider, rádio, seleção, caixa e chave), valida e acompanha o que mudou.</p>
			</div>
			<div class="row small">
				<span class="badge" [attr.data-tone]="invalid() ? 'danger' : 'success'">{{ invalid() ? 'campos pendentes' : 'tudo certo' }}</span>
				<span class="badge" [attr.data-tone]="dirty() ? 'warning' : null">{{ dirty() ? 'alterado' : 'sem alterações' }}</span>
			</div>
			<div class="grid" style="grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); align-items: start">
				<div class="card">
					@for (field of form.fields; track field.id) {
						<div class="grid" style="gap: 4px">
							<span class="small muted">{{ field.definition.label }}</span>
							<lx-form-control [control]="field.control" [label]="field.definition.label" />
						</div>
					}
					<div class="row">
						<button class="btn" data-kind="primary" [disabled]="invalid()" (click)="save()">Salvar</button>
						<button class="btn" (click)="form.assign(example)">Preencher exemplo</button>
						<button class="btn" [disabled]="!dirty()" (click)="form.reset()">Restaurar padrões</button>
					</div>
				</div>
				<div class="grid" style="gap: 4px">
					<h3>valores</h3>
					<pre class="code">{{ valuesText() }}</pre>
					@if (saved(); as text) {
						<h3>último salvo</h3>
						<pre class="code">{{ text }}</pre>
					}
				</div>
			</div>
		</div>
	`,
})
export class RegistrationFormView {
	readonly form = new Form({ id: 'registration', definitions: REGISTRATION_DEFINITIONS })
	readonly example = EXAMPLE_VALUES
	readonly values = fromReactive(this.form.values)
	readonly invalid = fromReactive(this.form.invalid)
	readonly dirty = fromReactive(this.form.dirty)
	readonly saved = signal<string | null>(null)

	valuesText(): string {
		return JSON.stringify(this.values(), null, 1)
	}

	save(): void {
		this.saved.set(this.valuesText())
		notify('Formulário salvo', 'Nada é enviado: os dados aparecem só nesta janela.')
	}
}
