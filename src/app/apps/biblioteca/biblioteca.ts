import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { createLibraryPage, currentPart } from '@lotexiu/atlas/apps/biblioteca/state'
import { openApp } from '@lotexiu/atlas/core/desk'
import type { TAppDefinition } from '@lotexiu/atlas/core/types'
import { IconView } from '../../ui/icon'
import { CodeEditorView } from '../criador/criador'

@Component({
	selector: 'lx-library-book',
	imports: [IconView, CodeEditorView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="library">
			<aside class="library-list">
				<label class="search-field">
					<lx-icon name="Search" [size]="14" />
					<input class="field" type="search" placeholder="Buscar parte" aria-label="Buscar parte da biblioteca" [value]="query()" (input)="page.query.set($any($event.target).value)" />
				</label>
				@for (group of groups(); track group.name) {
					<section [attr.aria-label]="group.name">
						<h3>{{ group.name }}</h3>
						@for (entry of group.parts; track entry.name) {
							<button type="button" class="tab mono" [attr.aria-current]="entry.name === part().name" [title]="entry.summary" (click)="choose(entry.name)">{{ entry.name }}</button>
						}
					</section>
				} @empty {
					<p class="muted small">Nenhuma parte com esse nome.</p>
				}
			</aside>
			@for (current of [part()]; track current.name) {
				<article class="page library-part">
					<div class="row">
						<h1 class="mono">{{ current.name }}</h1>
						<span class="badge mono">{{ current.package }}</span>
						<span class="badge">{{ current.group }}</span>
					</div>
					<p>{{ current.summary }}</p>
					<div class="row">
						<span class="muted small">Onde ver em uso:</span>
						@if (current.usedByDesk) {
							<span class="badge">a própria mesa</span>
						}
						@for (app of usedBy(); track app.id) {
							<button type="button" class="btn" data-size="small" (click)="open(app)"><lx-icon [name]="app.icon" [size]="14" /> {{ app.title }}</button>
						}
						@if (!current.usedByDesk && usedBy().length === 0) {
							<span class="muted small">só no exemplo abaixo</span>
						}
					</div>
					@if (current.hasExample) {
						<div class="library-example" (keydown)="page.keydown($event)">
							<div class="row">
								<h2 class="grow">Exemplo</h2>
								@if (edited()) {
									<button type="button" class="btn" data-size="small" (click)="page.restore()"><lx-icon name="Undo2" [size]="14" /> Voltar ao original</button>
								}
								@if (running()) {
									<button type="button" class="btn" data-size="small" (click)="page.stop()"><lx-icon name="Square" [size]="14" /> Parar</button>
								} @else {
									<button type="button" class="btn" data-kind="primary" data-size="small" title="Ctrl + Enter" (click)="page.run()"><lx-icon name="Play" [size]="14" /> Rodar</button>
								}
							</div>
							<lx-code-editor label="Código do exemplo" [value]="code()" [segments]="segments()" (changed)="page.edit($event)" />
							<pre class="code library-output" role="log" aria-label="Resultado do exemplo">@for (line of lines(); track $index) {<div [attr.data-kind]="line.kind">{{ line.text }}</div>}</pre>
						</div>
					} @else {
						<p class="muted small">Esta parte precisa da tela para fazer sentido. Abra um dos apps acima para vê-la funcionando.</p>
					}
				</article>
			}
		</div>
	`,
})
export class LibraryBookView {
	readonly page = createLibraryPage()
	readonly query = fromReactive(this.page.query)
	readonly groups = fromReactive(this.page.groups)
	readonly part = fromReactive(this.page.part)
	readonly usedBy = fromReactive(this.page.usedBy)
	readonly code = fromReactive(this.page.code)
	readonly segments = fromReactive(this.page.segments)
	readonly lines = fromReactive(this.page.lines)
	readonly running = fromReactive(this.page.running)
	readonly edited = fromReactive(this.page.isEdited)

	constructor() {
		inject(DestroyRef).onDestroy(this.page.start(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement))
	}

	choose(name: string): void {
		currentPart.set(name)
	}

	open(app: TAppDefinition): void {
		openApp(app)
	}
}
