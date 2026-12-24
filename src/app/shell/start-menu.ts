import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import { Popover, StringUtils } from '@lotexiu/typescript'
import { APP_BY_ID, appList } from '@lotexiu/atlas/apps/registry'
import { openContextMenu } from '@lotexiu/atlas/core/context-menu'
import { openAnotherWindow, openApp } from '@lotexiu/atlas/core/desk'
import { anotherWindowActions } from '@lotexiu/atlas/shell/actions'
import { openPowerMenu } from '@lotexiu/atlas/shell/power-menu'
import { account } from '@lotexiu/atlas/system/account'
import type { TPanelPosition } from '@lotexiu/atlas/core/panel'
import { addShortcut } from '@lotexiu/atlas/core/shortcuts'
import { CATEGORY_LABELS } from '@lotexiu/atlas/core/types'
import type { TAppCategory, TAppDefinition } from '@lotexiu/atlas/core/types'
import { deskArea } from '@lotexiu/atlas/core/viewport'
import { AvatarView } from '../ui/avatar'
import { LxAutofocus } from '../ui/bindings'
import { IconView } from '../ui/icon'
import { PopoverView } from '../ui/overlay-controls'

const PLACEMENTS = { bottom: 'top-start', top: 'bottom-start', left: 'right-start', right: 'left-start' } as const

const normalize = (text: string) => StringUtils.noAccent(text).toLowerCase()

@Component({
	selector: 'lx-start-menu',
	imports: [PopoverView, IconView, LxAutofocus, AvatarView],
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
				<div class="start-menu-foot">
					<button type="button" class="start-menu-person" title="Sua conta" (click)="launchById('configuracoes')"><lx-avatar /><span>{{ current().name }}</span></button>
					<button type="button" class="btn" data-size="small" data-icon aria-label="Enviar feedback" title="Enviar feedback" (click)="launchById('feedback')"><lx-icon name="MessageSquarePlus" /></button>
					<button type="button" class="btn" data-size="small" data-icon aria-label="Configurações" title="Configurações" (click)="launchById('configuracoes')"><lx-icon name="Settings" /></button>
					<button type="button" class="btn power-menu-button" data-size="small" data-icon aria-label="Energia" title="Bloquear, sair, suspender, reiniciar ou desligar" aria-haspopup="menu" (click)="openPower($event)"><lx-icon name="Power" /></button>
				</div>
			</div>
		</lx-popover>
	`,
})
export class StartMenuView {
	readonly position = input.required<TPanelPosition>()
	readonly categoryLabels = CATEGORY_LABELS
	readonly current = fromReactive(account)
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

	openPower(event: MouseEvent): void {
		openPowerMenu(event, () => this.control().hide())
	}

	openItemMenu(event: MouseEvent, app: TAppDefinition): void {
		openContextMenu(event, [
			{ label: 'Abrir', run: () => this.launch(app) },
			...anotherWindowActions(app, () => { this.control().hide(); openAnotherWindow(app) }),
			{ label: 'Adicionar à área de trabalho', run: () => addShortcut({ appId: app.id, label: app.title }, deskArea()) },
		])
	}
}
