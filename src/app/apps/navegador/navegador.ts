import { NgComponentOutlet } from '@angular/common'
import { ChangeDetectionStrategy, Component, computed, effect, signal as angularSignal } from '@angular/core'
import type { Type } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import { computed as reactiveComputed, IdUtils, signal, Tabs, TextField, ValueHistory } from '@lotexiu/typescript'
import { HOME_ADDRESS, normalizeAddress, parseAddress } from '../../../atlas/apps/navegador/address'
import { TabsView } from '../../ui/navigation-controls'
import { TextFieldView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import { BrowserExternalPage, BrowserHomePage, BrowserInputsPage, BrowserMissingPage, BrowserSearchPage, BrowserShopPage, BrowserTravelPage } from './pages'

type TPage = { readonly title: string; readonly view: Type<unknown> }
type TTab = { readonly id: string; readonly history: ValueHistory<string> }

const PAGES: Readonly<Record<string, TPage>> = {
	inicio: { title: 'Início', view: BrowserHomePage },
	busca: { title: 'Busca', view: BrowserSearchPage },
	loja: { title: 'Loja', view: BrowserShopPage },
	entradas: { title: 'Entradas', view: BrowserInputsPage },
	viagem: { title: 'Viagem', view: BrowserTravelPage },
	externo: { title: 'Site externo', view: BrowserExternalPage },
}
const MISSING_PAGE: TPage = { title: 'Não encontrado', view: BrowserMissingPage }
const MAXIMUM_TABS = 5

const pageOf = (address: string) => PAGES[parseAddress(address).host] ?? MISSING_PAGE

function createTab(): TTab {
	const history = new ValueHistory<string>()
	history.add(HOME_ADDRESS)
	return { id: IdUtils.short(), history }
}

@Component({
	selector: 'lx-browser-lab',
	imports: [IconView, NgComponentOutlet, TabsView, TextFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<lx-tabs [control]="strip" label="Abas do navegador">
				<ng-template>
					<div class="grid">
						<div class="row" style="flex-wrap: nowrap">
							<button type="button" class="btn" data-size="small" aria-label="Voltar" [disabled]="!canGoBack()" (click)="tab().history.undo()"><lx-icon name="ArrowLeft" [size]="16" /></button>
							<button type="button" class="btn" data-size="small" aria-label="Avançar" [disabled]="!canGoForward()" (click)="tab().history.redo()"><lx-icon name="ArrowRight" [size]="16" /></button>
							<button type="button" class="btn" data-size="small" aria-label="Recarregar" (click)="reload()"><lx-icon name="RotateCw" [size]="16" /></button>
							<button type="button" class="btn" data-size="small" aria-label="Página inicial" (click)="go(home)"><lx-icon name="House" [size]="16" /></button>
							<form class="grow" (submit)="submitAddress($event)">
								<lx-text-field [control]="addressField" label="Endereço" />
							</form>
							<button type="button" class="btn" data-size="small" aria-label="Nova aba" [disabled]="open().length >= maximumTabs" (click)="openTab()"><lx-icon name="Plus" [size]="16" /></button>
							<button type="button" class="btn" data-size="small" aria-label="Fechar aba" [disabled]="open().length <= 1" (click)="closeTab()"><lx-icon name="X" [size]="16" /></button>
						</div>
						@for (identity of [identityKey()]; track identity) {
							<ng-container *ngComponentOutlet="page().view; inputs: pageInputs()" />
						}
					</div>
				</ng-template>
			</lx-tabs>
		</div>
	`,
})
export class BrowserLabView {
	readonly home = HOME_ADDRESS
	readonly maximumTabs = MAXIMUM_TABS
	readonly tabs = signal<readonly TTab[]>([createTab()])
	readonly activeTab = signal<string | undefined>(undefined)
	readonly strip = new Tabs<{ value: string; label: string }, string>({
		items: reactiveComputed(() => this.tabs().map((tab) => ({ value: tab.id, label: pageOf(tab.history.current()?.value ?? HOME_ADDRESS).title }))),
		value: this.activeTab,
	})
	readonly addressField = new TextField<unknown>({})
	readonly open = fromReactive(this.tabs)
	readonly selected = fromReactive(this.strip.selected)
	readonly typed = fromReactive(this.addressField.value)
	readonly reloads = angularSignal(0)
	readonly tab = computed(() => this.open().find((candidate) => candidate.id === this.selected()) ?? this.open()[0])
	readonly address = track(this.tab, (tab) => tab.history.current()?.value ?? HOME_ADDRESS)
	readonly canGoBack = track(this.tab, (tab) => tab.history.index() > 0)
	readonly canGoForward = track(this.tab, (tab) => tab.history.canRedo())
	readonly page = computed(() => pageOf(this.address()))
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
		const created = createTab()
		this.tabs.set([...this.open(), created])
		this.activeTab.set(created.id)
	}

	closeTab(): void {
		const position = this.open().indexOf(this.tab())
		const remaining = this.open().filter((candidate) => candidate !== this.tab())
		this.tabs.set(remaining)
		this.activeTab.set(remaining[Math.max(0, position - 1)].id)
	}

	submitAddress(event: Event): void {
		event.preventDefault()
		this.go(this.typed())
	}
}
