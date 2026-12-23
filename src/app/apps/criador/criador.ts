import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, input, output, signal, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { IdUtils, Select, Tabs, TextField, writable } from '@lotexiu/typescript'
import { highlight } from '@lotexiu/atlas/apps/criador/highlight'
import type { TSegment } from '@lotexiu/atlas/apps/criador/highlight'
import { SANDBOX_CHANNEL, sandboxDocument } from '@lotexiu/atlas/apps/criador/sandbox-document'
import { draft, userApps } from '@lotexiu/atlas/apps/criador/store'
import type { TUserApp } from '@lotexiu/atlas/apps/criador/store'
import { TEMPLATES } from '@lotexiu/atlas/apps/criador/templates'
import type { TAppSource } from '@lotexiu/atlas/apps/criador/templates'
import { APP_BY_ID } from '@lotexiu/atlas/apps/registry'
import { openApp } from '@lotexiu/atlas/core/desk'
import { addShortcut } from '@lotexiu/atlas/core/shortcuts'
import { deskArea } from '@lotexiu/atlas/core/viewport'
import { deskTheme } from '@lotexiu/atlas/themes/engine'
import { SelectView } from '../../ui/choice-controls'
import { TextFieldView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import { TabsView } from '../../ui/navigation-controls'
import { SandboxFrameView } from '../../ui/sandbox-frame'
import { removeUserApp, saveUserApp } from '@lotexiu/atlas/apps/criador/user-apps'

type TField = keyof TAppSource
type TAppMessage = { readonly level: 'log' | 'warn' | 'error'; readonly text: string }

const LANGUAGES: readonly { readonly value: TField; readonly label: string }[] = [
	{ value: 'script', label: 'JavaScript' },
	{ value: 'html', label: 'HTML' },
	{ value: 'style', label: 'CSS' },
]
const KEPT_MESSAGES = 50

@Component({
	selector: 'lx-app-sandbox',
	imports: [SandboxFrameView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: block; width: 100%; height: 100%' },
	template: `
		@if (left() === page().identity) {
			<p class="muted small" role="alert">O app tentou abrir outro endereço e foi interrompido.</p>
		} @else {
			<lx-sandbox-frame [markup]="page().markup" [frameTitle]="frameTitle()" sandbox="allow-scripts allow-forms" (loaded)="paint()" />
		}
	`,
})
export class AppSandboxView {
	readonly source = input.required<TAppSource>()
	readonly frameTitle = input.required<string>()
	readonly message = input<(message: TAppMessage) => void>()
	readonly variables = fromReactive(deskTheme.tokens)
	readonly scheme = fromReactive(deskTheme.mode)
	readonly left = signal<string | null>(null)
	readonly frame = viewChild(SandboxFrameView)
	readonly html = computed(() => this.source().html)
	readonly style = computed(() => this.source().style)
	readonly script = computed(() => this.source().script)
	readonly page = computed(() => {
		const identity = IdUtils.short()
		return { identity, markup: sandboxDocument({ html: this.html(), style: this.style(), script: this.script() }, identity) }
	})

	constructor() {
		effect(() => {
			this.variables()
			this.scheme()
			this.paint()
		})
		effect((onCleanup) => {
			const { identity } = this.page()
			const receive = (event: MessageEvent) => {
				if (event.data?.channel !== SANDBOX_CHANNEL) return
				if (event.data.leaving !== undefined) {
					if (event.data.leaving === identity) this.left.set(identity)
					return
				}
				if (event.source !== this.frame()?.element()?.contentWindow) return
				this.message()?.({ level: event.data.level, text: String(event.data.text) })
			}
			window.addEventListener('message', receive)
			onCleanup(() => window.removeEventListener('message', receive))
		})
	}

	paint(): void {
		this.frame()?.element()?.contentWindow?.postMessage({ channel: SANDBOX_CHANNEL, variables: this.variables(), scheme: this.scheme() }, '*')
	}
}

@Component({
	selector: 'lx-user-app-window',
	imports: [AppSandboxView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (app(); as current) {
			<lx-app-sandbox [source]="current" [frameTitle]="current.name" />
		} @else {
			<div class="page"><p class="muted">Este app foi excluído.</p></div>
		}
	`,
})
export class UserAppWindowView {
	readonly appId = input.required<string>()
	readonly apps = fromReactive(userApps)
	readonly app = computed(() => this.apps().find((candidate) => candidate.id === this.appId()))
}

@Component({
	selector: 'lx-code-editor',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="code-editor">
			<pre #layer aria-hidden="true">@if (segments() === undefined) {{{ value() }}} @else {@for (segment of segments(); track $index) {<span [attr.data-kind]="segment.kind">{{ segment.text }}</span>}}
</pre>
			<textarea [attr.aria-label]="label()" [value]="value()" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" (input)="changed.emit($any($event.target).value)" (scroll)="syncScroll($event)"></textarea>
		</div>
	`,
})
export class CodeEditorView {
	readonly label = input.required<string>()
	readonly value = input.required<string>()
	readonly segments = input<readonly TSegment[]>()
	readonly changed = output<string>()
	readonly layer = viewChild.required<ElementRef<HTMLPreElement>>('layer')

	syncScroll(event: Event): void {
		const editor = event.currentTarget as HTMLTextAreaElement
		const layer = this.layer().nativeElement
		layer.scrollTop = editor.scrollTop
		layer.scrollLeft = editor.scrollLeft
	}
}

const changeDraft = (field: TField | 'name', value: string) => draft.set({ ...draft(), [field]: value })

@Component({
	selector: 'lx-app-creator',
	imports: [AppSandboxView, CodeEditorView, IconView, SelectView, TabsView, TextFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="creator">
			<div class="creator-layout">
			<div class="row">
				<div style="width: 220px"><lx-text-field [control]="name" label="Nome do app" placeholder="Nome do app" /></div>
				<div style="width: 210px"><lx-select [control]="template" label="Modelo" placeholder="Usar um modelo…" /></div>
				<button type="button" class="btn" data-kind="primary" (click)="run(current())"><lx-icon name="Play" [size]="16" /> Executar</button>
				<button type="button" class="btn" (click)="save()"><lx-icon name="Save" [size]="16" /> Salvar</button>
				<button type="button" class="btn" (click)="pin()"><lx-icon name="Pin" [size]="16" /> Criar atalho</button>
			</div>
			<div class="creator-workspace">
				<div class="card creator-editor">
					<lx-tabs [control]="tabs" label="Arquivos do app">
						<ng-template let-selected>
							<lx-code-editor [label]="'Código ' + selected" [value]="valueOf(selected)" [segments]="selected === 'script' ? script().segments : undefined" (changed)="changeDraft(selected, $event)" />
						</ng-template>
					</lx-tabs>
					<p class="small muted" role="status">{{ script().openLine === null ? 'Sem blocos abertos no JavaScript.' : 'JavaScript: há um bloco aberto e não fechado (linha ' + script().openLine + ').' }}</p>
				</div>
				<div class="card creator-run">
					<div class="creator-preview">
						@if (running().source === null) {
							<p class="muted small">O código não roda sozinho. Clique em Executar para ver o app.</p>
						} @else {
							@for (identity of [running().run]; track identity) {
								<lx-app-sandbox [source]="running().source!" frameTitle="Pré-visualização" [message]="collect" />
							}
						}
					</div>
					<span class="small muted">Console</span>
					<div class="code creator-console">
						@if (messages().length === 0) {
							<span class="muted">console.log aparece aqui</span>
						} @else {
							@for (message of messages(); track $index) {
								<div [style.color]="colorOf(message.level)">{{ message.text }}</div>
							}
						}
					</div>
				</div>
			</div>
			@if (saved().length > 0) {
				<div class="card creator-saved">
					<h3>Meus apps</h3>
					@for (app of saved(); track app.id) {
						<div class="row">
							<lx-icon name="AppWindow" [size]="16" />
							<span class="grow">{{ app.name }}</span>
							<button type="button" class="btn" data-size="small" (click)="openSaved(app)"><lx-icon name="Play" [size]="14" /> Abrir</button>
							<button type="button" class="btn" data-size="small" (click)="edit(app)"><lx-icon name="Pencil" [size]="14" /> Editar</button>
							<button type="button" class="btn" data-size="small" [attr.aria-label]="'Excluir ' + app.name" (click)="remove(app.id)"><lx-icon name="Trash2" [size]="14" /></button>
						</div>
					}
				</div>
			}
			</div>
		</div>
	`,
})
export class AppCreatorView {
	readonly changeDraft = changeDraft
	readonly current = fromReactive(draft)
	readonly saved = fromReactive(userApps)
	readonly running = signal<{ readonly run: number; readonly source: TAppSource | null }>({ run: 0, source: null })
	readonly messages = signal<readonly TAppMessage[]>([])
	readonly name = new TextField<unknown>({ maxLength: 28, value: writable(() => draft().name, (value) => changeDraft('name', value)) })
	readonly tabs = new Tabs<{ value: string; label: string }, string>({ items: LANGUAGES })
	readonly template = new Select<unknown, string>({
		items: Object.entries(TEMPLATES).map(([value, entry]) => ({ value, label: entry.label })),
		value: writable<string | undefined>(
			() => undefined,
			(chosen) => {
				if (chosen === undefined) return
				draft.set({ id: null, name: TEMPLATES[chosen].label, ...TEMPLATES[chosen].source })
				this.run(TEMPLATES[chosen].source)
			},
		),
	})
	readonly script = computed(() => highlight(this.current().script))
	readonly collect = (message: TAppMessage): void => this.messages.update((previous) => [...previous.slice(1 - KEPT_MESSAGES), message])

	valueOf(field: string): string {
		return this.current()[field as TField]
	}

	colorOf(level: TAppMessage['level']): string | null {
		return level === 'error' ? 'var(--danger)' : level === 'warn' ? 'var(--warning)' : null
	}

	run(source: TAppSource): void {
		this.messages.set([])
		this.running.update((previous) => ({ run: previous.run + 1, source }))
	}

	stop(): void {
		this.messages.set([])
		this.running.update((previous) => ({ run: previous.run + 1, source: null }))
	}

	save(): string {
		const current = this.current()
		const id = current.id ?? `meu-${IdUtils.short({ size: 6 })}`
		const app = { id, name: current.name.trim() || 'Meu app', html: current.html, style: current.style, script: current.script }
		saveUserApp(app)
		draft.set(app)
		return id
	}

	pin(): void {
		const id = this.save()
		addShortcut({ appId: id, label: APP_BY_ID.get(id)!.title }, deskArea())
	}

	openSaved(app: TUserApp): void {
		openApp(APP_BY_ID.get(app.id)!)
	}

	edit(app: TUserApp): void {
		draft.set(app)
		this.stop()
	}

	remove(id: string): void {
		removeUserApp(id)
		if (this.current().id === id) draft.set({ ...this.current(), id: null })
	}
}
