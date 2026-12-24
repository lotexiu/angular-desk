import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { StringUtils } from '@lotexiu/typescript'
import { currentHelpTopic } from '@lotexiu/atlas/apps/help/state'
import { HELP_BY_ID, HELP_TOPICS } from '../../framework'
import { APP_BY_ID } from '@lotexiu/atlas/apps/registry'
import { openApp } from '@lotexiu/atlas/core/desk'
import { IconView } from '../../ui/icon'
import { KeysGuideView } from '../../ui/keys-guide'

@Component({
	selector: 'lx-help',
	imports: [IconView, KeysGuideView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: grid; grid-template-columns: minmax(170px, 230px) 1fr; height: 100%">
			<aside style="border-right: var(--border-width) solid var(--outline); overflow: auto; padding: var(--gap)">
				<label class="row" style="position: relative; margin-bottom: var(--gap)">
					<lx-icon name="Search" [size]="14" style="position: absolute; left: 10px; color: var(--muted)" />
					<input class="field" style="padding-left: 30px" type="search" placeholder="Buscar na ajuda" [value]="query()" (input)="query.set($any($event.target).value)" aria-label="Buscar na ajuda" />
				</label>
				@for (group of groups(); track group) {
					<div style="margin-bottom: var(--gap)">
						<h3>{{ group }}</h3>
						@for (entry of topicsOf(group); track entry.id) {
							<button class="tab" style="display: block; width: 100%; text-align: left; border-bottom: 0" [style.color]="entry.id === topic().id ? 'var(--text)' : 'var(--muted)'" [style.border-left]="'2px solid ' + (entry.id === topic().id ? 'var(--accent)' : 'transparent')" (click)="go(entry.id)">{{ entry.title }}</button>
						}
					</div>
				}
				@if (visible().length === 0) {
					<p class="muted small">Nenhum assunto encontrado.</p>
				}
			</aside>
			<article class="page" style="overflow: auto">
				<div class="row">
					<button class="btn" data-icon aria-label="Voltar" [disabled]="history().length === 0" (click)="back()"><lx-icon name="ArrowLeft" [size]="14" /></button>
					<h1 class="grow">{{ topic().title }}</h1>
					@if (demo(); as example) {
						<button class="btn" data-kind="primary" (click)="openExample()">Abrir exemplo</button>
					}
				</div>
				<p class="muted">{{ topic().summary }}</p>
				@if (topic().panel === 'keys') {
					<lx-keys-guide />
				}
				@for (section of topic().sections; track $index) {
					<section class="grid" style="gap: 8px">
						@if (section.heading) {
							<h2>{{ section.heading }}</h2>
						}
						@for (paragraph of section.paragraphs; track paragraph) {
							<p>{{ paragraph }}</p>
						}
						@if (section.code) {
							<pre class="code">{{ section.code }}</pre>
						}
					</section>
				}
				<div class="row">
					<span class="muted small">Veja também:</span>
					@for (id of topic().related; track id) {
						<button class="help-link" (click)="go(id)">{{ titleOf(id) }}</button>
					}
				</div>
			</article>
		</div>
	`,
})
export class HelpView {
	readonly topicIdentifier = fromReactive(currentHelpTopic)
	readonly query = signal('')
	readonly history = signal<readonly string[]>([])
	readonly topic = computed(() => HELP_BY_ID.get(this.topicIdentifier()) ?? HELP_TOPICS[0])
	readonly visible = computed(() => {
		const normalized = StringUtils.noAccent(this.query()).toLowerCase()
		return HELP_TOPICS.filter((entry) => normalized === '' || StringUtils.noAccent(`${entry.title} ${entry.summary} ${entry.sections.flatMap((section) => section.paragraphs).join(' ')}`).toLowerCase().includes(normalized))
	})
	readonly groups = computed(() => [...new Set(this.visible().map((entry) => entry.group))])
	readonly demo = computed(() => {
		const demoIdentifier = this.topic().demo
		return demoIdentifier === undefined ? undefined : APP_BY_ID.get(demoIdentifier)
	})

	topicsOf(group: string) {
		return this.visible().filter((entry) => entry.group === group)
	}

	titleOf(identifier: string): string {
		return HELP_BY_ID.get(identifier)?.title ?? identifier
	}

	go(identifier: string): void {
		this.history.set([...this.history(), this.topicIdentifier()])
		currentHelpTopic.set(identifier)
	}

	back(): void {
		const previous = this.history().at(-1)
		if (previous === undefined) return
		this.history.set(this.history().slice(0, -1))
		currentHelpTopic.set(previous)
	}

	openExample(): void {
		const example = this.demo()
		if (example !== undefined) openApp(example)
	}
}
