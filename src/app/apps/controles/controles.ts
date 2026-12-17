import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { cpf } from '@lotexiu/br'
import { Checkbox, Combobox, Dialog, Listbox, Menu, Pagination, Popover, RadioGroup, Select, Slider, Switch, Tabs, TextField } from '@lotexiu/typescript'
import { CheckboxView, RadioGroupView, SliderView, SwitchView, TextFieldView } from '../../ui/controls'
import { ComboboxView, ListboxView, SelectView } from '../../ui/choice-controls'
import { MenuView, PaginationView, TabsView } from '../../ui/navigation-controls'
import { DialogView, PopoverView } from '../../ui/overlay-controls'
import { PartsInspectorView } from '../../ui/parts-inspector'

const PLAN_LABELS: Readonly<Record<string, string>> = { basic: 'Básico', plus: 'Plus', pro: 'Pro' }
const COUNTRIES = ['Alemanha', 'Argentina', 'Austrália', 'Brasil', 'Canadá', 'Chile', 'França', 'Japão', 'México', 'Portugal', 'Uruguai']
const TOPPINGS = ['Queijo', 'Calabresa', 'Cebola', 'Azeitona', 'Manjericão', 'Tomate']
const TOTAL_ITEMS = 237
const PAGE_SIZE = 10

@Component({
	selector: 'lx-showcase',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section class="card">
			<div>
				<h2>{{ title() }}</h2>
				<p class="muted small">{{ summary() }}</p>
			</div>
			<div class="grid" style="align-items: start" [style.grid-template-columns]="hasInspector() ? 'minmax(0, 1fr) minmax(0, 1fr)' : '1fr'">
				<div class="grid"><ng-content /></div>
				<ng-content select="lx-parts-inspector" />
			</div>
		</section>
	`,
})
export class ShowcaseView {
	readonly title = input.required<string>()
	readonly summary = input.required<string>()
	readonly hasInspector = input(true)
}

@Component({
	selector: 'lx-toggle-section',
	imports: [ShowcaseView, SwitchView, CheckboxView, RadioGroupView, SliderView, PartsInspectorView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<lx-showcase title="Switch" summary="Liga e desliga. Espaço e Enter alternam; o estado vai para aria-checked.">
				<div class="row"><lx-switch [control]="notifications" label="Notificações" /><span>{{ notificationsValue() ? 'Ligado' : 'Desligado' }}</span></div>
				<button class="btn" data-size="small" (click)="notifications.set(true)">forçar ligado por código</button>
				<lx-parts-inspector [title]="'valor: ' + notificationsValue()" [value]="notifications.value" [parts]="{ root: notifications.parts.root, thumb: notifications.parts.thumb }" />
			</lx-showcase>
			<lx-showcase title="Checkbox" summary="Marcado, desmarcado ou misto. Exigir marcação mostra aria-required.">
				<lx-checkbox [control]="terms" label="Aceito os termos" />
				<button class="btn" data-size="small" (click)="terms.set('mixed')">marcar como misto</button>
				<lx-parts-inspector [title]="'valor: ' + termsValue()" [value]="terms.value" [parts]="{ root: terms.parts.root }" />
			</lx-showcase>
			<lx-showcase title="RadioGroup" summary="Uma escolha entre várias; setas movem o foco e a seleção.">
				<lx-radio-group [control]="plan" />
				<lx-parts-inspector [title]="'valor: ' + planValue()" [value]="plan.value" [parts]="{ root: plan.parts.root }" />
			</lx-showcase>
			<lx-showcase title="Slider" summary="Setas, PageUp/PageDown, Home e End; o ponteiro arrasta a alça.">
				<lx-slider [control]="volume" label="Volume" />
				<lx-parts-inspector title="estado" [value]="volume.value" [parts]="{ root: volume.parts.root, thumb: volume.parts.thumb }" />
			</lx-showcase>
		</div>
	`,
})
export class ToggleSectionView {
	readonly notifications = new Switch({ value: true })
	readonly terms = new Checkbox({ required: true })
	readonly plan = new RadioGroup<string, string>({ items: ['basic', 'plus', 'pro'], label: (key) => PLAN_LABELS[key], value: 'plus' })
	readonly volume = new Slider({ min: 0, max: 100, step: 5, largeStep: 20, value: 40, format: (value) => `${value}%` })
	readonly notificationsValue = fromReactive(this.notifications.value)
	readonly termsValue = fromReactive(this.terms.value)
	readonly planValue = fromReactive(this.plan.value)
}

@Component({
	selector: 'lx-choice-section',
	imports: [ShowcaseView, SelectView, ComboboxView, ListboxView, PartsInspectorView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<lx-showcase title="Select" summary="Lista fechada com foco no gatilho. Setas navegam, Enter escolhe, Escape fecha, digitar salta para a opção.">
				<lx-select [control]="size" label="Tamanho" />
				<lx-parts-inspector [title]="'escolhido: ' + (sizeValue() ?? '—')" [value]="size.value" [parts]="{ trigger: size.parts.trigger, listbox: size.parts.listbox }" />
			</lx-showcase>
			<lx-showcase title="Combobox" summary="Campo de texto que filtra as opções enquanto você digita (sem acento e sem diferenciar maiúsculas).">
				<lx-combobox [control]="country" label="País" />
				<lx-parts-inspector [title]="'escolhido: ' + (countryValue() ?? '—')" [value]="country.value" [parts]="{ input: country.parts.input, listbox: country.parts.listbox }" />
			</lx-showcase>
			<lx-showcase title="Listbox (seleção múltipla)" summary="Clique alterna; Shift estende; Ctrl+A seleciona tudo.">
				<lx-listbox [control]="toppings" label="Ingredientes" />
				<div class="row"><button class="btn" data-size="small" (click)="toppings.clearSelection()">limpar</button></div>
				<lx-parts-inspector [title]="toppingsValue().length + ' selecionados'" [value]="toppings.value" [parts]="{ root: toppings.parts.root }" />
			</lx-showcase>
		</div>
	`,
})
export class ChoiceSectionView {
	readonly size = new Select<unknown, string>({ items: [{ value: 'small', label: 'Pequeno' }, { value: 'medium', label: 'Médio' }, { value: 'large', label: 'Grande' }] })
	readonly country = new Combobox<unknown, string>({ items: COUNTRIES.map((name) => ({ value: name, label: name })) })
	readonly toppings = new Listbox<unknown, string>({ items: TOPPINGS.map((name) => ({ value: name, label: name })), selectionMode: 'multiple' })
	readonly sizeValue = fromReactive(this.size.value)
	readonly countryValue = fromReactive(this.country.value)
	readonly toppingsValue = fromReactive(this.toppings.value)
}

@Component({
	selector: 'lx-navigation-section',
	imports: [ShowcaseView, TabsView, MenuView, PaginationView, PartsInspectorView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<lx-showcase title="Tabs" summary="Setas movem entre abas; o painel ligado à aba selecionada recebe aria-labelledby.">
				<lx-tabs [control]="sections" label="Seções">
					<ng-template let-key><p class="muted">Conteúdo da aba <span class="mono">{{ key }}</span>.</p></ng-template>
				</lx-tabs>
				<lx-parts-inspector [title]="'aba: ' + selected()" [value]="sections.value" [parts]="{ list: sections.parts.list }" />
			</lx-showcase>
			<lx-showcase title="Menu" summary="Itens desabilitados são pulados pelo teclado. Última ação:">
				<div><lx-menu [control]="actions" label="Ações" /></div>
				<span class="badge">{{ lastAction() }}</span>
				<lx-parts-inspector [title]="'última ação: ' + lastAction()" [value]="actions.value" [parts]="{ trigger: actions.parts.trigger, menu: actions.parts.menu }" />
			</lx-showcase>
			<lx-showcase title="Pagination" [summary]="totalItems + ' itens em páginas de ' + pageSize + '; as reticências aparecem sozinhas.'">
				<lx-pagination [control]="pages" label="Páginas" />
				<span class="small muted">itens {{ range() }}</span>
				<lx-parts-inspector [title]="'página ' + page()" [value]="pages.value" [parts]="{ next: pages.parts.next, previous: pages.parts.previous }" />
			</lx-showcase>
		</div>
	`,
})
export class NavigationSectionView {
	readonly totalItems = TOTAL_ITEMS
	readonly pageSize = PAGE_SIZE
	readonly lastAction = signal('nenhuma')
	readonly sections = new Tabs<unknown, string>({ items: [{ value: 'summary', label: 'Resumo' }, { value: 'details', label: 'Detalhes' }, { value: 'history', label: 'Histórico' }] })
	readonly actions = new Menu<unknown, string>({
		items: [{ value: 'copy', label: 'Copiar' }, { value: 'paste', label: 'Colar' }, { value: 'delete', label: 'Excluir', disabled: true }, { value: 'rename', label: 'Renomear' }],
		onAction: (action) => this.lastAction.set(action),
	})
	readonly pages = new Pagination({ total: TOTAL_ITEMS, pageSize: PAGE_SIZE, siblings: 1, boundaries: 1 })
	readonly page = fromReactive(this.pages.value)
	readonly selected = fromReactive(this.sections.selected)
	readonly range = computed(() => {
		this.page()
		return `${this.pages.start() + 1} a ${Math.min(this.pages.end(), TOTAL_ITEMS)}`
	})
}

@Component({
	selector: 'lx-overlay-section',
	imports: [ShowcaseView, DialogView, PopoverView, PartsInspectorView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<lx-showcase title="Dialog modal" summary="Prende o foco com FocusUtils.trap, fecha com Escape ou clique fora e devolve o foco ao gatilho.">
				<div class="row">
					<button class="btn" data-kind="danger" (click)="confirmation.show()">Excluir tudo…</button>
					<button class="btn" (click)="note.show()">Abrir nota</button>
				</div>
				<span class="small muted">último motivo de fechamento: {{ reason() ?? '—' }}</span>
				<lx-dialog [control]="confirmation" title="Excluir tudo?" description="Esta ação não pode ser desfeita.">
					<button class="btn" (click)="confirmation.hide()">Cancelar</button>
					<button class="btn" data-kind="primary" (click)="confirmation.hide()">Excluir</button>
				</lx-dialog>
				<lx-dialog [control]="note" title="Uma nota" description="Dialogs normais também prendem o foco. Tente apertar Tab várias vezes.">
					<button class="btn" data-kind="primary" (click)="note.hide()">Entendi</button>
				</lx-dialog>
				<lx-parts-inspector title="parts" [value]="confirmation.value" [parts]="{ trigger: confirmation.parts.trigger, content: confirmation.parts.content }" />
			</lx-showcase>
			<lx-showcase title="Popover" summary="Flutuante ancorado ao botão. PositionUtils inverte o lado quando falta espaço e reposiciona ao rolar ou redimensionar.">
				<div class="row">
					<lx-popover [control]="details">
						<span triggerLabel>Mostrar detalhes</span>
						<div style="padding: 8px; max-width: 220px">
							<strong>Posição automática</strong>
							<p class="muted small">Arraste a janela até a borda da tela e abra de novo: o lado se ajusta.</p>
						</div>
					</lx-popover>
				</div>
				<lx-parts-inspector title="parts" [value]="details.value" [parts]="{ trigger: details.parts.trigger }" />
			</lx-showcase>
		</div>
	`,
})
export class OverlaySectionView {
	readonly confirmation = new Dialog({ role: 'alertdialog' })
	readonly note = new Dialog({})
	readonly details = new Popover({ placement: 'bottom-start', offset: 8 })
	readonly reason = fromReactive(this.confirmation.lastDismiss)
}

@Component({
	selector: 'lx-text-section',
	imports: [ShowcaseView, TextFieldView, PartsInspectorView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<lx-showcase title="Máscara de telefone" summary="A máscara reposiciona o cursor sozinha; o controle devolve o texto e a posição do caret.">
				<lx-text-field [control]="phone" label="Telefone" placeholder="(00) 00000-0000" />
				<lx-parts-inspector [title]="'texto: ' + phoneValue()" [value]="phone.value" [parts]="{ input: phone.parts.input, error: phone.parts.error }" />
			</lx-showcase>
			<lx-showcase title="CPF validado (@lotexiu/br)" summary="Máscara de entrada mais um validador que usa os dígitos verificadores. Teste 529.982.247-25.">
				<lx-text-field [control]="document" label="CPF" placeholder="000.000.000-00" />
				<lx-parts-inspector [title]="'texto: ' + documentValue()" [value]="document.value" [parts]="{ input: document.parts.input, error: document.parts.error }" />
			</lx-showcase>
			<lx-showcase title="Limite de tamanho" summary="maxLength corta o excesso na digitação (inclusive ao colar)." [hasInspector]="false">
				<lx-text-field [control]="nickname" label="Apelido" placeholder="até 12 letras" />
			</lx-showcase>
		</div>
	`,
})
export class TextSectionView {
	readonly phone = new TextField({ mask: '(00) 00000-0000', required: true })
	readonly document = new TextField({ mask: '000.000.000-00', validators: [(text) => (cpf.check(text).ok ? undefined : 'CPF inválido')] })
	readonly nickname = new TextField({ maxLength: 12 })
	readonly phoneValue = fromReactive(this.phone.value)
	readonly documentValue = fromReactive(this.document.value)
}

@Component({
	selector: 'lx-controls-lab',
	imports: [TabsView, ToggleSectionView, ChoiceSectionView, NavigationSectionView, OverlaySectionView, TextSectionView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<div>
				<h1>Controles headless</h1>
				<p class="muted small">Cada controle abaixo é só estado e regras: quem desenha é este app. À direita, os atributos que o controle entrega em tempo real.</p>
			</div>
			<lx-tabs [control]="sections" label="Famílias de controles">
				<ng-template let-key>
					@switch (key) {
						@case ('toggle') { <lx-toggle-section /> }
						@case ('choice') { <lx-choice-section /> }
						@case ('navigation') { <lx-navigation-section /> }
						@case ('overlay') { <lx-overlay-section /> }
						@case ('text') { <lx-text-section /> }
					}
				</ng-template>
			</lx-tabs>
		</div>
	`,
})
export class ControlsLabView {
	readonly sections = new Tabs<unknown, string>({
		items: [
			{ value: 'toggle', label: 'Alternância' },
			{ value: 'choice', label: 'Escolha' },
			{ value: 'navigation', label: 'Navegação' },
			{ value: 'overlay', label: 'Sobreposição' },
			{ value: 'text', label: 'Texto' },
		],
	})
}
