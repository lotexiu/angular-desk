import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { track } from '@lotexiu/angular'
import { TextField } from '@lotexiu/typescript'
import { MASK_SPECS } from '../../../atlas/apps/mascaras/specs'
import type { TMaskSpec } from '../../../atlas/apps/mascaras/specs'
import { TextFieldView } from '../../ui/controls'
import { PageHeaderView } from '../../ui/page-header'

@Component({
	selector: 'lx-mask-playground',
	imports: [TextFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<div class="card">
				<lx-text-field [control]="field()" [label]="spec().label" placeholder="Digite aqui" />
				<div class="row">
					<button class="btn" data-size="small" (click)="field().input(spec().example)">Preencher exemplo</button>
					<button class="btn" data-size="small" (click)="field().reset()">Limpar</button>
				</div>
				<p class="small muted">{{ spec().hint }}</p>
			</div>
			<div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(160px, 1fr))">
				<div class="card stat"><span class="muted small">Texto</span><strong class="mono" style="font-size: 14px">{{ text() === '' ? '—' : text() }}</strong></div>
				<div class="card stat"><span class="muted small">Sem a máscara</span><strong class="mono" style="font-size: 14px">{{ unmasked() === '' ? '—' : unmasked() }}</strong></div>
				<div class="card stat"><span class="muted small">Valor tipado</span><strong class="mono" style="font-size: 14px">{{ typedText() }}</strong></div>
				<div class="card stat"><span class="muted small">Erro</span><strong class="mono" style="font-size: 14px">{{ error() ?? 'nenhum' }}</strong></div>
			</div>
			<pre class="code">{{ spec().code }}</pre>
		</div>
	`,
})
export class MaskPlaygroundView {
	readonly spec = input.required<TMaskSpec>()
	readonly field = computed(() => new TextField<unknown>({ mask: this.spec().mask, validators: this.spec().validators }))
	readonly text = track(this.field, (field) => field.value())
	readonly unmasked = track(this.field, (field) => field.unmasked())
	readonly typed = track(this.field, (field) => field.typed())
	readonly error = track(this.field, (field) => field.error())
	readonly typedText = computed(() => {
		const typed = this.typed()
		return typed === undefined || typed === '' ? '—' : String(typed)
	})
}

@Component({
	selector: 'lx-mask-lab',
	imports: [PageHeaderView, MaskPlaygroundView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<lx-page-header title="Máscaras" summary="Escolha uma máscara e digite: o texto é formatado a cada tecla, o cursor não pula, e a lib devolve o texto, os dígitos puros e o valor tipado." />
			<div class="row" style="gap: 4px">
				@for (candidate of specs; track candidate.id) {
					<button class="btn" data-size="small" [attr.data-kind]="candidate.id === spec().id ? 'primary' : null" (click)="specIdentifier.set(candidate.id)">{{ candidate.label }}</button>
				}
			</div>
			@for (current of [spec()]; track current.id) {
				<lx-mask-playground [spec]="current" />
			}
		</div>
	`,
})
export class MaskLabView {
	readonly specs = MASK_SPECS
	readonly specIdentifier = signal(MASK_SPECS[0].id)
	readonly spec = computed(() => MASK_SPECS.find((candidate) => candidate.id === this.specIdentifier()) ?? MASK_SPECS[0])
}
