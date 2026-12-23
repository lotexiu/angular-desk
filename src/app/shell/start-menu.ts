import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import { Popover, StringUtils } from '@lotexiu/typescript'
import { APP_BY_ID, appList } from '@lotexiu/atlas/apps/registry'
import { openContextMenu } from '@lotexiu/atlas/core/context-menu'
import { openAnotherWindow, openApp } from '@lotexiu/atlas/core/desk'
import { anotherWindowActions } from '@lotexiu/atlas/shell/actions'
import { lockScreen } from '@lotexiu/atlas/core/lock'
import type { TPanelPosition } from '@lotexiu/atlas/core/panel'
import { addShortcut } from '@lotexiu/atlas/core/shortcuts'
import { CATEGORY_LABELS } from '@lotexiu/atlas/core/types'
import type { TAppCategory, TAppDefinition } from '@lotexiu/atlas/core/types'
import { deskArea } from '@lotexiu/atlas/core/viewport'
import { LxAutofocus } from '../ui/bindings'
import { IconView } from '../ui/icon'
import { PopoverView } from '../ui/overlay-controls'

const PLACEMENTS = { bottom: 'top-start', top: 'bottom-start', left: 'right-start', right: 'left-start' } as const

const normalize = (text: string) => StringUtils.noAccent(text).toLowerCase()

@Component({
	selector: 'lx-start-menu',
	imports: [PopoverView, IconView, LxAutofocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lx-popover [control]="control()" triggerName="Menu de aplicativos" triggerClass="btn start-button">
			<lx-icon triggerLabel name="LayoutGrid" [size]="18" />
			<div class="start-menu">
				<input lxAutofocus class="field" placeholder="Buscar aplicativos" aria-label="Buscar aplicativos" [value]="query()" (input)="query.set($any($event.target).value)" (keydown.enter)="launchFirst()" />
				<div class="start-menu-list">
					@for (category of categories(); track category) {
						<div>
							<span class="small muted">{{ categoryLabels[category] }}</span>
							@for (app of appsOf(category); track app.id) {
								<button type="button" class="start-menu-item" (click)="launch(app)" (contextmenu)="openItemMenu($event, app)">
									<lx-icon [name]="app.icon" [size]="18" />
									<span>{{ app.title }}</span>
								</button>
							}
						</div>
					}
					@if (visible().length === 0) {
						<p class="muted small">Nada encontrado.</p>
					}
				</div>
				<div class="row">
					<button type="button" class="btn" data-size="small" (click)="launchById('configuracoes')"><lx-icon name="Settings" [size]="14" /> Configurações</button>
					<button type="button" class="btn" data-size="small" (click)="launchById('feedback')"><lx-icon name="MessageSquarePlus" [size]="14" /> Feedback</button>
					<button type="button" class="btn" data-size="small" (click)="lock()"><lx-icon name="Lock" [size]="14" /> Bloquear</button>
				</div>
			</div>
		</lx-popover>
	`,
})
export class StartMenuView {
	readonly position = input.required<TPanelPosition>()
	readonly categoryLabels = CATEGORY_LABELS
	readonly query = signal('')
	readonly apps = fromReactive(appList)
	readonly control = computed(() => new Popover({ placement: PLACEMENTS[this.position()], offset: 10 }))
	readonly opened = track(this.control, (control) => control.value())
	readonly visible = computed(() => {
		const words = normalize(this.query()).split(' ')
		return this.apps().filter((app) => words.every((word) => normalize(`${app.title} ${app.summary} ${CATEGORY_LABELS[app.category]}`).includes(word)))
	})
	readonly categories = computed(() => [...new Set(this.visible().map((app) => app.category))])

	constructor() {
		effect(() => {
			if (!this.opened()) this.query.set('')
		})
	}

	appsOf(category: TAppCategory): readonly TAppDefinition[] {
		return this.visible().filter((app) => app.category === category)
	}

	launch(app: TAppDefinition): void {
		this.control().hide()
		openApp(app)
	}

	launchFirst(): void {
		const first = this.visible()[0]
		if (first !== undefined) this.launch(first)
	}

	launchById(appId: string): void {
		const app = APP_BY_ID.get(appId)
		if (app !== undefined) this.launch(app)
	}

	lock(): void {
		this.control().hide()
		lockScreen()
	}

	openItemMenu(event: MouseEvent, app: TAppDefinition): void {
		openContextMenu(event, [
			{ label: 'Abrir', run: () => this.launch(app) },
			...anotherWindowActions(app, () => { this.control().hide(); openAnotherWindow(app) }),
			{ label: 'Adicionar à área de trabalho', run: () => addShortcut({ appId: app.id, label: app.title }, deskArea()) },
		])
	}
}
