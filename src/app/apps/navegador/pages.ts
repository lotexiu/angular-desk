import { NgTemplateOutlet } from '@angular/common'
import { ChangeDetectionStrategy, Component, computed, Directive, input, signal } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import { cep, detectPersonOrCompany, phone, UF_LIST } from '@lotexiu/br'
import { Duration, IdUtils, KeyboardState, MouseState, PlainTime, Select, signal as reactiveSignal, StringUtils, TextField } from '@lotexiu/typescript'
import { HELP_TOPICS } from '../../../atlas/apps/help/topics'
import { HOME_ADDRESS, searchAddress } from '../../../atlas/apps/navegador/address'
import { isYouTube, youTubePlayer } from '../../../atlas/apps/navegador/youtube'
import { appList } from '../../../atlas/apps/registry'
import { openApp } from '../../../atlas/core/desk'
import { notify } from '../../../atlas/core/notifications'
import { SelectView } from '../../ui/choice-controls'
import { TextFieldView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import { SandboxFrameView } from '../../ui/sandbox-frame'

@Directive()
export abstract class BrowserPage {
	readonly address = input.required<string>()
	readonly query = input.required<string>()
	readonly go = input.required<(address: string) => void>()
}

const SITES = [
	{ address: 'atlas://loja', title: 'Loja Fictícia', summary: 'Checkout com CPF, CNPJ, telefone, CEP e UF do @lotexiu/br.', icon: 'ShoppingBag' },
	{ address: 'atlas://entradas', title: 'Visor de entradas', summary: 'Teclado e mouse como estado reativo.', icon: 'Keyboard' },
	{ address: 'atlas://viagem', title: 'Horários de viagem', summary: 'Contas com PlainTime e Duration.', icon: 'Plane' },
	{ address: 'https://www.youtube.com', title: 'YouTube', summary: 'Vídeos e playlists de verdade, carregados só quando você pedir.', icon: 'SquarePlay' },
]

@Component({
	selector: 'lx-browser-home',
	imports: [IconView, TextFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<h2>Internet de mentira</h2>
			<form class="row" style="flex-wrap: nowrap" (submit)="submitSearch($event)">
				<lx-text-field [control]="search" label="Buscar na mesa" placeholder="Buscar apps e ajuda…" />
				<button type="submit" class="btn" data-kind="primary"><lx-icon name="Search" [size]="16" /> Buscar</button>
			</form>
			<div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))">
				@for (site of sites; track site.address) {
					<div class="card">
						<h3 class="row"><lx-icon [name]="site.icon" [size]="18" /> {{ site.title }}</h3>
						<p class="muted small">{{ site.summary }}</p>
						<button type="button" class="btn" data-size="small" (click)="go()(site.address)">Visitar</button>
					</div>
				}
			</div>
		</div>
	`,
})
export class BrowserHomePage extends BrowserPage {
	readonly sites = SITES
	readonly search = new TextField<unknown>({})
	readonly text = fromReactive(this.search.value)

	submitSearch(event: Event): void {
		event.preventDefault()
		if (this.text().trim() !== '') this.go()(searchAddress(this.text().trim()))
	}
}

const simplify = (text: string) => StringUtils.noAccent(text).toLocaleLowerCase()

@Component({
	selector: 'lx-browser-search',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<p class="muted small">{{ apps().length + topics().length }} resultados para “{{ query() }}”</p>
			@for (app of apps(); track app.id) {
				<div class="card">
					<div class="row">
						<lx-icon [name]="app.icon" [size]="18" />
						<strong class="grow">{{ app.title }}</strong>
						<button type="button" class="btn" data-size="small" (click)="open(app)">Abrir app</button>
					</div>
					<p class="muted small">{{ app.summary }}</p>
				</div>
			}
			@for (topic of topics(); track topic.id) {
				<div class="card">
					<strong>Ajuda: {{ topic.title }}</strong>
					<p class="muted small">{{ topic.summary }}</p>
				</div>
			}
		</div>
	`,
})
export class BrowserSearchPage extends BrowserPage {
	readonly applications = fromReactive(appList)
	readonly wanted = computed(() => simplify(this.query()))
	readonly apps = computed(() => this.applications().filter((app) => this.matches(app.title, app.summary, ...app.libraries)))
	readonly topics = computed(() => HELP_TOPICS.filter((topic) => this.matches(topic.title, topic.summary)))
	readonly open = openApp

	matches(...texts: readonly string[]): boolean {
		return simplify(texts.join(' ')).includes(this.wanted())
	}
}

@Component({
	selector: 'lx-browser-missing',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="card">
			<h2>404</h2>
			<p class="muted small">Não existe nada em {{ address() }}.</p>
			<div class="row">
				<button type="button" class="btn" (click)="go()(home)">Voltar ao início</button>
			</div>
		</div>
	`,
})
export class BrowserMissingPage extends BrowserPage {
	readonly home = HOME_ADDRESS
}

const PRODUCTS = [
	{ id: 'mug', name: 'Caneca do signal', price: 39.9 },
	{ id: 'shirt', name: 'Camiseta headless', price: 79.5 },
	{ id: 'sticker', name: 'Cartela de adesivos', price: 12 },
]
const EXAMPLE = { name: 'Pessoa de Exemplo', document: '529.982.247-25', phone: '11900000000', postalCode: '01001000', state: 'SP' }
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

@Component({
	selector: 'lx-browser-shop',
	imports: [IconView, SelectView, TextFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<h2>Loja Fictícia</h2>
			<p class="muted small">Nada é vendido, enviado ou guardado: é só a validação dos campos no seu navegador.</p>
			<div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr))">
				@for (product of products; track product.id) {
					<div class="card">
						<strong>{{ product.name }}</strong>
						<span class="muted small">{{ money(product.price) }}</span>
						<div class="row">
							<button type="button" class="btn" data-size="small" [attr.aria-label]="'Tirar ' + product.name" [disabled]="quantityOf(product.id) === 0" (click)="change(product.id, -1)"><lx-icon name="Minus" [size]="14" /></button>
							<span class="mono">{{ quantityOf(product.id) }}</span>
							<button type="button" class="btn" data-size="small" [attr.aria-label]="'Adicionar ' + product.name" (click)="change(product.id, 1)"><lx-icon name="Plus" [size]="14" /></button>
						</div>
					</div>
				}
			</div>
			<div class="card">
				<h3>Entrega · total {{ money(total()) }}</h3>
				<lx-text-field [control]="name" label="Nome" placeholder="Nome" />
				<lx-text-field [control]="identity" label="CPF ou CNPJ" placeholder="CPF ou CNPJ" />
				<lx-text-field [control]="telephone" label="Telefone" placeholder="Telefone" />
				<lx-text-field [control]="postalCode" label="CEP" placeholder="CEP" />
				<lx-select [control]="stateSelect" label="UF" placeholder="UF" />
				<div class="row">
					<button type="button" class="btn" (click)="fill()">Dados de exemplo</button>
					<button type="button" class="btn" data-kind="primary" [disabled]="!ready()" (click)="buy()">Fazer pedido</button>
				</div>
				@if (order(); as identifier) {
					<p role="status">Pedido de mentira <strong class="mono">{{ identifier }}</strong> confirmado.</p>
				}
			</div>
		</div>
	`,
})
export class BrowserShopPage extends BrowserPage {
	readonly products = PRODUCTS
	readonly name = new TextField<unknown>({ required: true, maxLength: 60 })
	readonly identity = new TextField<unknown>({ maxLength: 18, validators: [(text) => (text === '' || detectPersonOrCompany(text)?.isValid(text) === true ? undefined : 'CPF ou CNPJ inválido')] })
	readonly telephone = new TextField<unknown>({ mask: '(00) 00000-0000', validators: [(text) => (text === '' || phone.isValid(text) ? undefined : 'Telefone ou DDD inválido')] })
	readonly postalCode = new TextField<unknown>({ mask: '00000-000', validators: [(text) => (text === '' || cep.isValid(text) ? undefined : 'CEP incompleto')] })
	readonly stateValue = reactiveSignal<string | undefined>(undefined)
	readonly stateSelect = new Select<unknown, string>({ items: UF_LIST.map((code) => ({ value: code, label: code })), value: this.stateValue })
	readonly nameText = fromReactive(this.name.value)
	readonly identityText = fromReactive(this.identity.value)
	readonly telephoneText = fromReactive(this.telephone.value)
	readonly postalCodeText = fromReactive(this.postalCode.value)
	readonly chosenState = fromReactive(this.stateValue)
	readonly cart = signal<Readonly<Record<string, number>>>({})
	readonly order = signal<string | null>(null)
	readonly total = computed(() => PRODUCTS.reduce((sum, product) => sum + product.price * (this.cart()[product.id] ?? 0), 0))
	readonly ready = computed(
		() => this.total() > 0 && this.nameText().trim() !== '' && detectPersonOrCompany(this.identityText())?.isValid(this.identityText()) === true && phone.isValid(this.telephoneText()) && cep.isValid(this.postalCodeText()) && this.chosenState() !== undefined,
	)

	money(value: number): string {
		return currency.format(value)
	}

	quantityOf(id: string): number {
		return this.cart()[id] ?? 0
	}

	change(id: string, amount: number): void {
		this.order.set(null)
		this.cart.update((current) => ({ ...current, [id]: Math.max(0, (current[id] ?? 0) + amount) }))
	}

	buy(): void {
		const id = IdUtils.short({ size: 8 })
		this.order.set(id)
		notify('Loja Fictícia', `Pedido de mentira ${id} confirmado.`)
	}

	fill(): void {
		this.name.input(EXAMPLE.name)
		this.identity.input(EXAMPLE.document)
		this.telephone.input(EXAMPLE.phone)
		this.postalCode.input(EXAMPLE.postalCode)
		this.stateValue.set(EXAMPLE.state)
	}
}

const LEGS = [
	{ id: 'flight', label: 'Voo', minutes: 135 },
	{ id: 'connection', label: 'Conexão', minutes: 50 },
	{ id: 'bus', label: 'Ônibus até o centro', minutes: 95 },
]
const clockText = (time: PlainTime) => time.toString().slice(0, 5)
const spanText = (duration: Duration) => `${Math.floor(duration.total('hours'))}h ${String(duration.total('minutes') % 60).padStart(2, '0')}min`

@Component({
	selector: 'lx-browser-travel',
	imports: [TextFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<h2>Horários de viagem</h2>
			<div class="card">
				<span class="small">Saída</span>
				<lx-text-field [control]="departure" label="Horário de saída" placeholder="hh:mm" />
				<div class="row">
					@for (leg of legsAll; track leg.id) {
						<button type="button" class="btn" data-size="small" [attr.data-kind]="skipped().includes(leg.id) ? null : 'primary'" [attr.aria-pressed]="!skipped().includes(leg.id)" (click)="toggleLeg(leg.id)">{{ leg.label }}</button>
					}
				</div>
			</div>
			@for (leg of schedule(); track leg.id) {
				<div class="card row">
					<strong class="grow">{{ leg.label }}</strong>
					<span class="mono">{{ leg.text }}</span>
				</div>
			}
			<p>
				Tempo total: <strong>{{ totalText() }}</strong>
				@if (arrival(); as time) {
					· chegada às <strong>{{ time }}</strong>
				}
			</p>
		</div>
	`,
})
export class BrowserTravelPage extends BrowserPage {
	readonly legsAll = LEGS
	readonly departure = new TextField<unknown>({ mask: 'time-hm' })
	readonly departureText = fromReactive(this.departure.value)
	readonly skipped = signal<readonly string[]>([])
	readonly start = computed(() => PlainTime.tryParse(this.departureText()))
	readonly legs = computed(() => LEGS.filter((leg) => !this.skipped().includes(leg.id)))
	readonly total = computed(() => Duration.from({ minutes: this.legs().reduce((sum, leg) => sum + leg.minutes, 0) }))
	readonly totalText = computed(() => spanText(this.total()))
	readonly arrival = computed(() => {
		const start = this.start()
		return start === undefined ? undefined : clockText(start.add(this.total()))
	})
	readonly schedule = computed(() => {
		const start = this.start()
		const legs = this.legs()
		return legs.map((leg, index) => {
			const before = Duration.from({ minutes: legs.slice(0, index).reduce((sum, previous) => sum + previous.minutes, 0) })
			const from = start?.add(before)
			const to = start?.add(before.add({ minutes: leg.minutes }))
			return { ...leg, text: from === undefined || to === undefined ? '—' : `${clockText(from)} → ${clockText(to)}` }
		})
	})

	constructor() {
		super()
		this.departure.input('2130')
	}

	toggleLeg(id: string): void {
		this.skipped.update((current) => (current.includes(id) ? current.filter((skippedId) => skippedId !== id) : [...current, id]))
	}
}

const BUTTON_NAMES = ['esquerdo', 'meio', 'direito']

@Component({
	selector: 'lx-browser-inputs',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid">
			<h2>Visor de entradas</h2>
			<p class="muted small">Clique na área, segure teclas e botões. Tab sai dela.</p>
			<div
				class="card"
				role="application"
				aria-label="Área de teste de teclado e mouse"
				tabindex="0"
				style="min-height: 180px; place-content: center; justify-items: center; touch-action: none"
				(keydown)="pressKey($event)"
				(keyup)="keyboard.release($any($event).code)"
				(blur)="resetInputs()"
				(pointermove)="move($event)"
				(pointerdown)="pressPointer($event)"
				(pointerup)="mouse.release($event.button)"
				(contextmenu)="blockContextMenu($event)"
			>
				<strong class="mono" style="font-size: 22px">{{ keys() === '' ? 'nenhuma tecla' : keys() }}</strong>
				<span>Botões: {{ buttons() === '' ? 'nenhum' : buttons() }}</span>
				<span class="muted small mono">ponteiro {{ position() }}</span>
			</div>
			<pre class="code">{{ code }}</pre>
		</div>
	`,
})
export class BrowserInputsPage extends BrowserPage {
	readonly code = "const teclado = new KeyboardState()\nteclado.press(event.code)\nteclado.combo()   // ['ControlLeft', 'KeyK']"
	readonly keyboard = new KeyboardState<string>()
	readonly mouse = new MouseState<number>()
	readonly keys = track(this.keyboard, (keyboard) => keyboard.combo().join(' + '))
	readonly buttons = track(this.mouse, (mouse) =>
		mouse
			.combo()
			.map((button) => BUTTON_NAMES[button] ?? String(button))
			.join(' + '),
	)
	readonly position = track(this.mouse, (mouse) => `${mouse.position().x}, ${mouse.position().y}`)

	move(event: PointerEvent): void {
		const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
		this.mouse.move(Math.round(event.clientX - bounds.left), Math.round(event.clientY - bounds.top))
	}

	pressKey(event: KeyboardEvent): void {
		if (event.code === 'Tab') return
		event.preventDefault()
		event.stopPropagation()
		this.keyboard.press(event.code)
	}

	pressPointer(event: PointerEvent): void {
		const area = event.currentTarget as HTMLElement
		area.setPointerCapture(event.pointerId)
		area.focus()
		this.mouse.press(event.button)
		this.move(event)
	}

	resetInputs(): void {
		this.keyboard.reset()
		this.mouse.reset()
	}

	blockContextMenu(event: Event): void {
		event.preventDefault()
		event.stopPropagation()
	}
}

const parseUrl = (address: string) => (URL.canParse(address) ? new URL(address) : null)

@Component({
	selector: 'lx-browser-external',
	imports: [IconView, NgTemplateOutlet, SandboxFrameView, TextFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-template #openOutside>
			<a class="btn" [href]="address()" target="_blank" rel="noopener noreferrer"><lx-icon name="ExternalLink" [size]="16" /> Abrir em outra aba</a>
		</ng-template>
		@if (opened() && !needsVideo()) {
			<div class="grid">
				<div class="row">
					<ng-container [ngTemplateOutlet]="openOutside" />
					<button type="button" class="btn" (click)="opened.set(false)">Descarregar</button>
				</div>
				<div style="width: 100%; aspect-ratio: 16 / 9; min-height: 320px">
					<lx-sandbox-frame [source]="source()" [frameTitle]="address()" [sandbox]="sandbox()" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" frameStyle="width: 100%; height: 100%; border: 0; border-radius: var(--radius); background: #fff" />
				</div>
			</div>
		} @else {
			<div class="grid">
				<div class="card">
					<h2>{{ youTube() ? 'YouTube' : 'Site externo' }}</h2>
					<p class="mono small" style="overflow-wrap: anywhere">{{ address() }}</p>
					@if (needsVideo()) {
						<p class="muted small">O YouTube não deixa a página inicial aparecer dentro de outro site. Cole o link de um vídeo ou de uma playlist para assistir aqui.</p>
						<form class="row" style="flex-wrap: nowrap" (submit)="submitLink($event)">
							<lx-text-field [control]="link" label="Link do vídeo" placeholder="https://youtu.be/…" />
							<button type="submit" class="btn" data-kind="primary"><lx-icon name="Play" [size]="16" /> Assistir</button>
						</form>
					} @else {
						<p class="muted small">Carregar aqui dentro conecta o seu navegador ao site de verdade. Muitos sites se recusam a aparecer dentro de outros e ficam em branco.</p>
					}
					<div class="row">
						@if (!needsVideo()) {
							<button type="button" class="btn" data-kind="primary" (click)="opened.set(true)">
								<lx-icon name="Play" [size]="16" />
								{{ player() === null ? 'Tentar abrir aqui dentro' : 'Carregar o player' }}
							</button>
						}
						<ng-container [ngTemplateOutlet]="openOutside" />
					</div>
				</div>
			</div>
		}
	`,
})
export class BrowserExternalPage extends BrowserPage {
	readonly link = new TextField<unknown>({})
	readonly typedLink = fromReactive(this.link.value)
	readonly opened = signal(false)
	readonly url = computed(() => parseUrl(this.address()))
	readonly player = computed(() => (this.url() === null ? null : youTubePlayer(this.url()!)))
	readonly youTube = computed(() => this.url() !== null && isYouTube(this.url()!))
	readonly needsVideo = computed(() => this.youTube() && this.player() === null)
	readonly source = computed(() => this.player() ?? this.address())
	readonly sandbox = computed(() => `allow-scripts allow-forms allow-popups allow-presentation${this.url()?.origin === window.location.origin ? '' : ' allow-same-origin'}`)

	submitLink(event: Event): void {
		event.preventDefault()
		if (this.typedLink().trim() !== '') this.go()(this.typedLink().trim())
	}
}
