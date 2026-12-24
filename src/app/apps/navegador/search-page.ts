import { ChangeDetectionStrategy, Component, computed, effect, input } from '@angular/core'
import { track } from '@lotexiu/angular'
import { opensInside } from '@lotexiu/atlas/apps/navegador/address'
import type { TFoundPage } from '@lotexiu/atlas/apps/navegador/providers'
import { createSearch, keepPicture } from '@lotexiu/atlas/apps/navegador/search'
import { HELP_TOPICS } from '../../framework'
import { IconView } from '../../ui/icon'
import { TabsView } from '../../ui/navigation-controls'
import { SandboxFrameView } from '../../ui/sandbox-frame'

const CHIPS_SHOWN = 4

@Component({
	selector: 'lx-browser-search',
	imports: [IconView, TabsView, SandboxFrameView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'browser-search', '[attr.data-section]': 'section()' },
	template: `
		<lx-tabs [control]="search().sections" label="Onde buscar" />
		<div class="browser-search-line">
			<span class="muted small">{{ summary() }}</span>
			@if (section() === 'web') {
				@for (result of here().slice(0, chipsShown); track result.id) {
					<button type="button" class="btn browser-search-chip" data-size="small" [title]="result.summary" (click)="result.open()"><lx-icon [name]="result.icon" [size]="14" /> <span>{{ result.title }}</span></button>
				}
			}
			@if (section() !== 'mesa') {
				<a class="btn" data-size="small" [href]="search().outside" target="_blank" rel="noopener noreferrer"><lx-icon name="ExternalLink" [size]="14" /> Abrir em outra aba</a>
			}
		</div>
		@if (section() === 'web') {
			<lx-sandbox-frame [source]="search().outside" [frameTitle]="'Bing: ' + search().query" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" referrer="no-referrer" frameClass="browser-frame" />
		} @else if (section() === 'mesa') {
			@for (result of here(); track result.id) {
				<article class="browser-result">
					<lx-icon [name]="result.icon" [size]="22" />
					<div>
						<button type="button" class="help-link" (click)="result.open()">{{ result.title }}</button>
						<p class="muted small">{{ result.summary }}</p>
					</div>
				</article>
			} @empty {
				<p class="empty">Nenhum app ou assunto da ajuda combina com “{{ search().query }}”.</p>
			}
		} @else if (status() === 'failed') {
			<div class="card" role="alert">
				<p class="small">O serviço {{ search().provider }} não respondeu. Pode ser a conexão ou o limite de buscas por minuto.</p>
				<div class="row"><button type="button" class="btn" (click)="search().found.reload()"><lx-icon name="RotateCw" [size]="16" /> Tentar de novo</button></div>
			</div>
		} @else if (status() !== 'ready') {
			<p class="muted small" role="status">Buscando em {{ search().provider }}…</p>
		} @else if (pages().length === 0) {
			<p class="empty">{{ search().provider }} não achou nada para “{{ search().query }}”.</p>
		} @else if (section() === 'imagens') {
			<div class="browser-gallery">
				@for (page of pages(); track page.address) {
					<figure>
						<a class="help-link" [href]="page.address" target="_blank" rel="noopener noreferrer" (click)="follow($event, page)"><img [src]="page.picture" [alt]="page.title" loading="lazy" referrerpolicy="no-referrer" /></a>
						<figcaption><span class="small" [title]="page.title">{{ page.title }}</span><span class="muted small" [title]="page.summary">{{ page.summary }} · {{ page.detail }}</span></figcaption>
						<button type="button" class="btn" data-size="small" (click)="keep(page)"><lx-icon name="Download" [size]="14" /> Guardar</button>
					</figure>
				}
			</div>
		} @else {
			@for (page of pages(); track page.address) {
				<article class="browser-result">
					@if (page.picture) {
						<img [src]="page.picture" alt="" loading="lazy" referrerpolicy="no-referrer" />
					}
					<div>
						<a class="help-link" [href]="page.address" target="_blank" rel="noopener noreferrer" (click)="follow($event, page)">{{ page.title }}</a>
						<p class="small">{{ page.summary }}</p>
						@if (page.detail) {
							<span class="muted small">{{ page.detail }}</span>
						}
					</div>
				</article>
			}
		}
	`,
})
export class BrowserSearchPage {
	readonly address = input.required<string>()
	readonly query = input.required<string>()
	readonly go = input.required<(address: string) => void>()
	readonly search = computed(() => createSearch(this.address(), (address) => this.go()(address), HELP_TOPICS))
	readonly section = computed(() => this.search().section)
	readonly here = track(this.search, (search) => search.here())
	readonly status = track(this.search, (search) => search.found.status())
	readonly pages = track(this.search, (search) => search.found.data() ?? [])
	readonly summary = computed(() => {
		const { provider, query } = this.search()
		return this.section() === 'mesa' ? `${this.here().length} resultados nesta mesa para “${query}”` : `${provider ?? 'Bing'} · “${query}”`
	})
	readonly chipsShown = CHIPS_SHOWN

	constructor() {
		effect((onCleanup) => onCleanup(this.search().start()))
	}

	follow(event: Event, page: TFoundPage): void {
		if (!opensInside(page.address)) return
		event.preventDefault()
		this.go()(page.address)
	}

	keep(page: TFoundPage): void {
		void keepPicture(page)
	}
}
