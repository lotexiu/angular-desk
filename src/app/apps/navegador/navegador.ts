import { NgComponentOutlet } from '@angular/common'
import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal as angularSignal } from '@angular/core'
import type { Type } from '@angular/core'
import { fromReactive, LxPart, track } from '@lotexiu/angular'
import { computed as reactiveComputed, IdUtils, signal, Tabs, TextField, ValueHistory } from '@lotexiu/typescript'
import { HOME_ADDRESS, normalizeAddress, parseAddress } from '../../../atlas/apps/navegador/address'
import { LxKeys } from '../../ui/bindings'
import { TextFieldView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import { BrowserExternalPage, BrowserHomePage, BrowserInputsPage, BrowserMissingPage, BrowserSearchPage, BrowserShopPage, BrowserTravelPage } from './pages'

type TPage = { readonly title: string; readonly icon: string; readonly view: Type<unknown> }
type TTab = { readonly id: string; readonly history: ValueHistory<string> }

const PAGES: Readonly<Record<string, TPage>> = {
	inicio: { title: 'Nova aba', icon: 'House', view: BrowserHomePage },
	busca: { title: 'Busca', icon: 'Search', view: BrowserSearchPage },
	loja: { title: 'Loja Fictícia', icon: 'ShoppingBag', view: BrowserShopPage },
	entradas: { title: 'Visor de entradas', icon: 'Keyboard', view: BrowserInputsPage },
	viagem: { title: 'Horários de viagem', icon: 'Plane', view: BrowserTravelPage },
	externo: { title: 'Site externo', icon: 'Globe', view: BrowserExternalPage },
}
const MISSING_PAGE: TPage = { title: 'Não encontrado', icon: 'CircleHelp', view: BrowserMissingPage }
const MAXIMUM_TABS = 8
const MIDDLE_BUTTON = 1

const pageOf = (address: string) => PAGES[parseAddress(address).host] ?? MISSING_PAGE

const addressOf = (tab: TTab) => tab.history.current()?.value ?? HOME_ADDRESS

function createTab(): TTab {
	const history = new ValueHistory<string>()
	history.add(HOME_ADDRESS)
	return { id: IdUtils.short(), history }
}

@Component({
	selector: 'lx-browser-tab',
	imports: [IconView, LxPart],
	host: { style: 'display: contents' },
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="browser-tab" [attr.data-selected]="selected() ? '' : null" [attr.title]="page().title">
			<button type="button" class="browser-tab-button" [lxPart]="control()" partName="tab" [partKey]="tab().id" (click)="control().choose(tab().id)" (auxclick)="middleClick($event)">
				<lx-icon [name]="page().icon" [size]="14" />
				<span>{{ page().title }}</span>
			</button>
			@if (closable()) {
				<button type="button" class="browser-tab-close" tabindex="-1" [attr.aria-label]="'Fechar ' + page().title" (click)="closed.emit()"><lx-icon name="X" [size]="12" /></button>
			}
		</div>
	`,
})
export class BrowserTabView {
	readonly control = input.required<Tabs<{ value: string; label: string }, string>>()
	readonly tab = input.required<TTab>()
	readonly selected = input(false)
	readonly closable = input(false)
	readonly closed = output()
	readonly address = track(this.tab, addressOf)
	readonly page = computed(() => pageOf(this.address()))

	middleClick(event: MouseEvent): void {
		if (event.button === MIDDLE_BUTTON && this.closable()) this.closed.emit()
	}
}

@Component({
	selector: 'lx-browser-lab',
	imports: [BrowserTabView, IconView, LxKeys, LxPart, NgComponentOutlet, TextFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="browser" (keydown)="shortcut($event)">
			<div class="browser-strip">
				<div class="browser-tabs" [lxPart]="strip" partName="list" [lxKeys]="strip" aria-label="Abas do navegador">
					@for (candidate of open(); track candidate.id) {
						<lx-browser-tab [control]="strip" [tab]="candidate" [selected]="candidate === tab()" [closable]="open().length > 1" (closed)="closeTab(candidate)" />
					}
				</div>
				<button type="button" class="btn browser-new-tab" data-icon data-size="small" aria-label="Nova aba" title="Nova aba (Ctrl+T)" [disabled]="open().length >= maximumTabs" (click)="openTab()"><lx-icon name="Plus" [size]="16" /></button>
			</div>
			<div class="browser-toolbar">
				<button type="button" class="btn" data-icon data-size="small" aria-label="Voltar" [disabled]="!canGoBack()" (click)="tab().history.undo()"><lx-icon name="ArrowLeft" [size]="16" /></button>
				<button type="button" class="btn" data-icon data-size="small" aria-label="Avançar" [disabled]="!canGoForward()" (click)="tab().history.redo()"><lx-icon name="ArrowRight" [size]="16" /></button>
				<button type="button" class="btn" data-icon data-size="small" aria-label="Recarregar" (click)="reload()"><lx-icon name="RotateCw" [size]="16" /></button>
				<form class="browser-omnibox" (submit)="submitAddress($event)">
					<lx-icon [name]="secure() ? 'Lock' : 'Globe'" [size]="14" />
					<lx-text-field [control]="addressField" label="Endereço" placeholder="Pesquise ou digite um endereço" />
				</form>
				<button type="button" class="btn" data-icon data-size="small" aria-label="Página inicial" (click)="go(home)"><lx-icon name="House" [size]="16" /></button>
			</div>
			<div class="browser-viewport" [lxPart]="strip" partName="panel" [partKey]="tab().id">
				<div class="page">
					@for (identity of [identityKey()]; track identity) {
						<ng-container *ngComponentOutlet="page().view; inputs: pageInputs()" />
					}
				</div>
			</div>
		</div>
	`,
})
export class BrowserLabView {
	readonly home = HOME_ADDRESS
	readonly maximumTabs = MAXIMUM_TABS
	readonly tabs = signal<readonly TTab[]>([createTab()])
	readonly activeTab = signal<string | undefined>(undefined)
	readonly strip = new Tabs<{ value: string; label: string }, string>({
		items: reactiveComputed(() => this.tabs().map((tab) => ({ value: tab.id, label: pageOf(addressOf(tab)).title }))),
		value: this.activeTab,
	})
	readonly addressField = new TextField<unknown>({})
	readonly open = fromReactive(this.tabs)
	readonly selected = fromReactive(this.strip.selected)
	readonly typed = fromReactive(this.addressField.value)
	readonly reloads = angularSignal(0)
	readonly tab = computed(() => this.open().find((candidate) => candidate.id === this.selected()) ?? this.open()[0])
	readonly address = track(this.tab, addressOf)
	readonly canGoBack = track(this.tab, (tab) => tab.history.index() > 0)
	readonly canGoForward = track(this.tab, (tab) => tab.history.canRedo())
	readonly page = computed(() => pageOf(this.address()))
	readonly secure = computed(() => this.address().startsWith('https://') || this.address().startsWith('atlas://'))
	readonly identityKey = computed(() => `${this.tab().id} ${this.address()} ${this.reloads()}`)
	readonly pageInputs = computed(() => ({ address: this.address(), query: parseAddress(this.address()).query, go: (target: string) => this.go(target) }))

	constructor() {
		effect(() => {
			this.addressField.input(this.address())
		})
	}

	reload(): void {
		this.reloads.update((count) => count + 1)
	}

	go(next: string): void {
		const target = normalizeAddress(next)
		if (target !== this.address()) this.tab().history.add(target)
	}

	openTab(): void {
		if (this.open().length >= MAXIMUM_TABS) return
		const created = createTab()
		this.tabs.set([...this.open(), created])
		this.activeTab.set(created.id)
	}

	closeTab(closing: TTab): void {
		const open = this.open()
		if (open.length <= 1) return
		const position = open.indexOf(closing)
		const remaining = open.filter((candidate) => candidate !== closing)
		this.tabs.set(remaining)
		if (closing === this.tab()) this.activeTab.set(remaining[Math.max(0, position - 1)].id)
	}

	shortcut(event: KeyboardEvent): void {
		if (!event.ctrlKey) return
		if (event.key === 't') this.openTab()
		else if (event.key === 'w') this.closeTab(this.tab())
		else return
		event.preventDefault()
	}

	submitAddress(event: Event): void {
		event.preventDefault()
		this.go(this.typed())
	}
}
