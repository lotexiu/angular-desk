import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { StringUtils } from '@lotexiu/typescript'
import { openHelpTopic } from '../../../atlas/apps/help/state'
import { appList } from '../../../atlas/apps/registry'
import { openApp } from '../../../atlas/core/desk'
import { CATEGORY_LABELS } from '../../../atlas/core/types'
import type { TAppCategory, TAppDefinition } from '../../../atlas/core/types'
import { generatedArtMarkup } from '../../../atlas/ui/generated-art'
import { LxHtml } from '../../ui/bindings'
import { IconView } from '../../ui/icon'

const ALL = 'todos'

function matches(app: TAppDefinition, query: string): boolean {
	if (query === '') return true
	const haystack = StringUtils.noAccent(`${app.title} ${app.summary} ${app.libraries.join(' ')} ${CATEGORY_LABELS[app.category]}`).toLowerCase()
	return StringUtils.noAccent(query).toLowerCase().split(' ').every((word) => haystack.includes(word))
}

@Component({
	selector: 'lx-vitrine',
	imports: [IconView, LxHtml],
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
			<div class="row">
				<label class="row grow" style="position: relative">
					<lx-icon name="Search" [size]="16" style="position: absolute; left: 10px; color: var(--muted)" />
					<input class="field" style="padding-left: 34px" type="search" placeholder="Buscar exemplos, bibliotecas, recursos…" [value]="query()" (input)="query.set($any($event.target).value)" aria-label="Buscar exemplos" />
				</label>
				<div class="row" role="tablist" aria-label="Categorias">
					@for (entry of entries(); track entry) {
						<button role="tab" class="btn" data-size="small" [attr.aria-selected]="category() === entry" [attr.data-kind]="category() === entry ? 'primary' : null" (click)="category.set(entry)">
							{{ entry === all ? 'Todos' : categoryLabels[asCategory(entry)] }}
						</button>
					}
				</div>
			</div>
			@if (visible().length === 0) {
				<div class="empty"><lx-icon name="LayoutGrid" [size]="28" /><p>Nada encontrado para “{{ query() }}”.</p></div>
			} @else {
				<div class="grid" style="grid-template-columns: repeat(auto-fill, minmax(230px, 1fr))">
					@for (app of visible(); track app.id) {
						<article class="card">
							<div [lxHtml]="art(app.id)"></div>
							<div class="row" style="gap: 8px">
								<lx-icon [name]="app.icon" [size]="18" />
								<h2 class="grow">{{ app.title }}</h2>
							</div>
							<p class="muted small">{{ app.summary }}</p>
							<div class="row" style="gap: 4px">
								<span class="badge">{{ categoryLabels[app.category] }}</span>
								@for (library of app.libraries.slice(0, 3); track library) {
									<span class="badge mono">{{ library }}</span>
								}
							</div>
							<div class="row">
								<button class="btn" data-kind="primary" data-size="small" (click)="open(app)">Abrir</button>
								<button class="btn" data-size="small" (click)="learn(app.helpTopic)">Aprender</button>
							</div>
						</article>
					}
				</div>
			}
		</div>
	`,
})
export class VitrineView {
	readonly all = ALL
	readonly categoryLabels = CATEGORY_LABELS
	readonly query = signal('')
	readonly category = signal<string>(ALL)
	readonly apps = fromReactive(appList)
	readonly entries = computed(() => [ALL, ...new Set(this.apps().map((app) => app.category))])
	readonly visible = computed(() => this.apps().filter((app) => app.id !== 'vitrine' && (this.category() === ALL || app.category === this.category()) && matches(app, this.query())))

	asCategory(entry: string): TAppCategory {
		return entry as TAppCategory
	}

	art(seed: string): string {
		return generatedArtMarkup(seed)
	}

	open(app: TAppDefinition): void {
		openApp(app)
	}

	learn(topic: string): void {
		openHelpTopic(topic)
	}
}
