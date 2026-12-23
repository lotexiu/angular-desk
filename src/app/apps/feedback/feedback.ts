import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { Select, signal as reactiveSignal, Switch, TextField } from '@lotexiu/typescript'
import { FEEDBACK_KINDS, issueAddress } from '@lotexiu/atlas/apps/feedback/issue'
import { FEEDBACK_TARGETS } from '../../framework'
import { deskTheme } from '@lotexiu/atlas/themes/engine'
import { SelectView } from '../../ui/choice-controls'
import { SwitchView, TextFieldView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import { PageHeaderView } from '../../ui/page-header'

@Component({
	selector: 'lx-feedback',
	imports: [IconView, PageHeaderView, SelectView, SwitchView, TextFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<lx-page-header title="Enviar feedback" summary="Nada é enviado daqui: o botão abre o GitHub com a issue preenchida, e você revisa antes de publicar (precisa de uma conta no GitHub)." />
			<div class="card">
				<div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))">
					<div class="grid" style="gap: 4px"><span class="small muted">Tipo</span><lx-select [control]="kind" label="Tipo de feedback" /></div>
					<div class="grid" style="gap: 4px"><span class="small muted">Sobre</span><lx-select [control]="target" label="Sobre o que é" /></div>
				</div>
				<div class="grid" style="gap: 4px"><span class="small muted">Título</span><lx-text-field [control]="title" label="Título" placeholder="Resumo em uma linha" /></div>
				<label class="grid" style="gap: 4px">
					<span class="small muted">Descrição</span>
					<textarea class="field" rows="6" style="resize: vertical; padding: 10px" [value]="descriptionText()" (input)="descriptionText.set($any($event.target).value)" [placeholder]="placeholder()"></textarea>
				</label>
				<div class="row"><lx-switch [control]="environment" label="Incluir dados do ambiente" /><span class="small">Incluir estilo, tamanho da tela e navegador</span></div>
				@if (includeEnvironment()) {
					<p class="small muted mono" style="overflow-wrap: anywhere">{{ details() }}</p>
				}
				<div class="row">
					<button type="button" class="btn" data-kind="primary" [disabled]="!ready()" (click)="openIssue()"><lx-icon name="ExternalLink" [size]="16" /> Abrir issue no GitHub</button>
					@if (!ready()) {
						<span class="small muted">Escreva um título para continuar.</span>
					}
				</div>
			</div>
		</div>
	`,
})
export class FeedbackView {
	readonly kindValue = reactiveSignal<string | undefined>('bug')
	readonly targetValue = reactiveSignal<string | undefined>('angular-desk')
	readonly kind = new Select<unknown, string>({ items: FEEDBACK_KINDS.map(({ value, label }) => ({ value, label })), value: this.kindValue })
	readonly target = new Select<unknown, string>({ items: FEEDBACK_TARGETS.map((entry) => ({ ...entry })), value: this.targetValue })
	readonly title = new TextField<unknown>({ maxLength: 120 })
	readonly environment = new Switch({ value: true })
	readonly chosenKind = fromReactive(this.kindValue)
	readonly chosenTarget = fromReactive(this.targetValue)
	readonly titleText = fromReactive(this.title.value)
	readonly includeEnvironment = fromReactive(this.environment.value)
	readonly style = fromReactive(deskTheme.style)
	readonly mode = fromReactive(deskTheme.mode)
	readonly descriptionText = signal('')
	readonly kindEntry = computed(() => FEEDBACK_KINDS.find((entry) => entry.value === this.chosenKind()) ?? FEEDBACK_KINDS[0])
	readonly placeholder = computed(() => this.kindEntry().template.replaceAll('*', ''))
	readonly details = computed(() => `estilo ${this.style().name} (${this.mode()}), tela ${window.innerWidth}×${window.innerHeight}, navegador ${navigator.userAgent}`)
	readonly body = computed(() => [this.descriptionText().trim() || this.kindEntry().template, this.includeEnvironment() ? `\n---\nAmbiente: ${this.details()}` : ''].join('\n'))
	readonly ready = computed(() => this.titleText().trim().length > 0)

	openIssue(): void {
		window.open(issueAddress(this.chosenTarget() ?? 'angular-desk', `${this.kindEntry().prefix}: ${this.titleText().trim()}`, this.body()), '_blank', 'noopener,noreferrer')
	}
}
