import { ChangeDetectionStrategy, Component } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { openLibraryPart } from '@lotexiu/atlas/apps/biblioteca/state'
import { openHelpTopic } from '@lotexiu/atlas/apps/help/state'
import { createVitrineFilter } from '@lotexiu/atlas/apps/vitrine/filter'
import { openApp } from '@lotexiu/atlas/core/desk'
import { CATEGORY_LABELS } from '@lotexiu/atlas/core/types'
import type { TAppDefinition } from '@lotexiu/atlas/core/types'
import { generatedArtMarkup } from '@lotexiu/atlas/ui/generated-art'
import { LxHtml } from '../../ui/bindings'
import { ComboboxView } from '../../ui/choice-controls'
import { IconView } from '../../ui/icon'

@Component({
	selector: 'lx-vitrine',
	imports: [ComboboxView, IconView, LxHtml],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<div class="row">
				<div class="grow">
					<div class="row" style="gap: 10px">
						<h1>Atlas</h1>
						<span class="badge" data-tone="warning" title="Compilada no monorepo, com o estado mais recente das bibliotecas (workspace:*), antes de irem para o npm">versão dev</span>
					</div>
					<p class="muted">Exemplos vivos de tudo o que as bibliotecas @lotexiu fazem. Abra, mexa, leia o código e a explicação.</p>
				</div>
				<button class="btn" (click)="learn('inicio')">Como usar</button>
			</div>
			<div class="vitrine-filter">
				<label class="search-field">
					<lx-icon name="Search" [size]="14" />
					<input class="field" type="search" placeholder="Buscar exemplos, bibliotecas, recursos…" [value]="query()" (input)="filter.query.set($any($event.target).value)" aria-label="Buscar exemplos" />
				</label>
				<lx-combobox [control]="filter.picker" label="Filtrar por parte da biblioteca" />
			</div>
			<div class="row" role="group" aria-label="Categorias">
				@for (entry of categories(); track entry.value) {
					<button class="btn" data-size="small" [attr.aria-pressed]="category() === entry.value" [attr.data-kind]="category() === entry.value ? 'primary' : null" (click)="filter.category.set(entry.value)">{{ entry.label }}</button>
				}
			</div>
			@if (part(); as chosen) {
				<div class="card" role="status"><div class="row">
					<span class="grow"><strong class="mono">{{ chosen }}</strong> <span class="muted small">{{ partSummary() }}</span></span>
					<button class="btn" data-size="small" (click)="readAbout(chosen)"><lx-icon name="BookOpen" [size]="14" /> Ver na Biblioteca</button>
					<button class="btn" data-size="small" (click)="filter.choosePart(chosen)"><lx-icon name="X" [size]="14" /> Tirar filtro</button>
				</div></div>
			}
			@if (cards().length === 0) {
				<div class="empty"><lx-icon name="LayoutGrid" [size]="28" /><p>Nenhum exemplo combina com esses filtros.</p><button class="btn" (click)="filter.clear()">Limpar filtros</button></div>
			} @else {
				<div class="grid" style="grid-template-columns: repeat(auto-fill, minmax(230px, 1fr))">
					@for (card of cards(); track card.app.id) {
						<article class="card">
							<div [lxHtml]="art(card.app.id)"></div>
							<div class="row" style="gap: 8px">
								<lx-icon [name]="card.app.icon" [size]="18" />
								<h2 class="grow">{{ card.app.title }}</h2>
							</div>
							<p class="muted small">{{ card.app.summary }}</p>
							<div class="row" style="gap: 4px">
								<span class="badge">{{ categoryLabels[card.app.category] }}</span>
								@for (library of card.badges; track library) {
									<button type="button" class="badge mono" [attr.aria-pressed]="library === part()" [title]="'Mostrar só o que usa ' + library" (click)="filter.choosePart(library)">{{ library }}</button>
								}
								@if (card.hidden.length > 0) {
									<button type="button" class="badge" [attr.aria-label]="'Mostrar mais ' + card.hidden.length + ' partes usadas por ' + card.app.title" [title]="card.hidden.join(', ')" (click)="filter.expand(card.app.id)">+{{ card.hidden.length }}</button>
								}
							</div>
							<div class="row">
								<button class="btn" data-kind="primary" data-size="small" (click)="open(card.app)">Abrir</button>
								<button class="btn" data-size="small" (click)="learn(card.app.helpTopic)">Aprender</button>
							</div>
						</article>
					}
				</div>
			}
		</div>
	`,
})
export class VitrineView {
	readonly categoryLabels = CATEGORY_LABELS
	readonly filter = createVitrineFilter()
	readonly query = fromReactive(this.filter.query)
	readonly category = fromReactive(this.filter.category)
	readonly part = fromReactive(this.filter.part)
	readonly partSummary = fromReactive(this.filter.partSummary)
	readonly categories = fromReactive(this.filter.categories)
	readonly cards = fromReactive(this.filter.cards)

	art(seed: string): string {
		return generatedArtMarkup(seed)
	}

	open(app: TAppDefinition): void {
		openApp(app)
	}

	learn(topic: string): void {
		openHelpTopic(topic)
	}

	readAbout(part: string): void {
		openLibraryPart(part)
	}
}
