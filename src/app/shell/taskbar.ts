import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import { RadioGroup } from '@lotexiu/typescript'
import type { TManagedWindow } from '@lotexiu/typescript'
import { APP_BY_ID } from '@lotexiu/atlas/apps/registry'
import { openContextMenu } from '@lotexiu/atlas/core/context-menu'
import { currentWorkspace, desk, moveToWorkspace, openApp, windowWorkspaces, windowsHere, workspaceOf, WORKSPACES } from '@lotexiu/atlas/core/desk'
import { framesPerSecond } from '@lotexiu/atlas/core/metrics'
import { liveBlurLimit } from '@lotexiu/atlas/core/quality'
import { PANEL_FLOAT_MARGIN, panelAlignment, panelAutoHide, panelFitContent, panelFloating, panelFrameRate, panelLabels, panelPosition, panelSize, panelThickness } from '@lotexiu/atlas/core/panel'
import type { TPanelPosition } from '@lotexiu/atlas/core/panel'
import type { TAppWindowData } from '@lotexiu/atlas/core/types'
import { cycleEffect, EFFECT_CHOICE_BY_ID, mouseEffect } from '@lotexiu/atlas/effects/registry'
import { deskTheme } from '@lotexiu/atlas/themes/engine'
import { RadioGroupView } from '../ui/controls'
import { IconView } from '../ui/icon'
import { ClockPopupView } from './clock-popup'
import { NotificationBellView } from './notifications'
import { StartMenuView } from './start-menu'

function openById(appId: string): void {
	const app = APP_BY_ID.get(appId)
	if (app !== undefined) openApp(app)
}

function showDesktop(): void {
	const windows = windowsHere()
	const anyVisible = windows.some((managed) => managed.frame.state() !== 'minimized')
	for (const managed of windows) {
		if (anyVisible) managed.frame.minimize()
		else managed.frame.restore()
	}
}

@Component({
	selector: 'lx-task-button',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			type="button"
			class="task"
			[attr.title]="managed().data.app.title"
			[attr.data-active]="active() ? '' : null"
			[attr.data-minimized]="state() === 'minimized' ? '' : null"
			(click)="toggle()"
			(contextmenu)="openMenu($event)"
		>
			<lx-icon [name]="managed().data.app.icon" [size]="16" />
			@if (showLabel()) {
				<span>{{ managed().data.app.title }}</span>
			}
		</button>
	`,
})
export class TaskButtonView {
	readonly managed = input.required<TManagedWindow<TAppWindowData>>()
	readonly active = input.required<boolean>()
	readonly showLabel = input.required<boolean>()
	readonly state = track(this.managed, (managed) => managed.frame.state())

	toggle(): void {
		desk.toggle(this.managed().id)
	}

	openMenu(event: MouseEvent): void {
		const managed = this.managed()
		openContextMenu(event, [
			{ label: 'Minimizar', run: () => managed.frame.minimize() },
			{ label: 'Maximizar / restaurar', run: () => { desk.focus(managed.id); managed.frame.toggleMaximize() } },
			...WORKSPACES.filter((workspace) => workspace !== workspaceOf(managed.id)).map((workspace) => ({ label: `Mover para a área ${workspace}`, run: () => moveToWorkspace(managed.id, workspace) })),
			{ label: 'Fechar', run: () => desk.close(managed.id) },
		])
	}
}

@Component({
	selector: 'lx-frame-rate',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<span title="Quadros por segundo">{{ latest() === undefined ? '—' : roundedRate() }} fps</span>`,
})
export class FrameRateView {
	readonly latest = fromReactive(framesPerSecond.latest)
	readonly roundedRate = computed(() => Math.round(this.latest() ?? 0))
}

@Component({
	selector: 'lx-taskbar',
	imports: [TaskButtonView, FrameRateView, RadioGroupView, StartMenuView, ClockPopupView, NotificationBellView, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<footer
			class="taskbar"
			role="toolbar"
			aria-label="Barra de tarefas"
			[attr.data-position]="position()"
			[attr.data-floating]="floating() ? '' : null"
			[attr.data-fit]="fitContent() ? '' : null"
			[attr.data-autohide]="autoHide() ? '' : null"
			[attr.data-align]="alignment()"
			[attr.data-lod]="liveLimit() > 0 ? 'live' : 'flat'"
			[style.width.px]="vertical() ? thickness() : null"
			[style.height.px]="vertical() ? null : thickness()"
			[style.--panel-margin]="(floating() ? panelMargin : 0) + 'px'"
			(contextmenu)="openPanelMenu($event)"
		>
			<div class="taskbar-content">
				<lx-start-menu [position]="position()" />
				<div class="taskbar-tasks">
					@for (managed of visibleWindows(); track managed.id) {
						<lx-task-button [managed]="managed" [active]="active()?.id === managed.id" [showLabel]="labels() && !vertical()" />
					}
				</div>
				<div class="taskbar-tray">
					<div class="taskbar-workspaces" title="Áreas de trabalho">
						<lx-radio-group [control]="pager" />
					</div>
					@if (showFrameRate()) {
						<lx-frame-rate />
					}
					<button type="button" class="btn" data-icon aria-label="Trocar efeito do mouse" [attr.title]="effectTitle()" [attr.data-kind]="effect() === 'none' ? null : 'primary'" (click)="cycleEffect()"><lx-icon name="Sparkles" /></button>
					<button type="button" class="btn" data-icon aria-label="Abrir temas" title="Temas" (click)="openThemes()"><lx-icon name="Palette" /></button>
					<button type="button" class="btn" data-icon [attr.aria-label]="mode() === 'dark' ? 'Usar modo claro' : 'Usar modo escuro'" title="Claro / escuro" (click)="toggleMode()"><lx-icon [name]="mode() === 'dark' ? 'Sun' : 'Moon'" /></button>
					<lx-notification-bell [position]="position()" />
					<lx-clock-popup [position]="position()" />
					<button type="button" class="btn" data-icon aria-label="Mostrar a área de trabalho" title="Mostrar a área de trabalho" (click)="showDesktop()"><lx-icon name="Monitor" /></button>
				</div>
			</div>
		</footer>
	`,
})
export class TaskbarView {
	readonly cycleEffect = cycleEffect
	readonly showDesktop = showDesktop
	readonly panelMargin = PANEL_FLOAT_MARGIN
	readonly windows = fromReactive(desk.windows)
	readonly active = fromReactive(desk.active)
	readonly mode = fromReactive(deskTheme.mode)
	readonly effect = fromReactive(mouseEffect)
	readonly position = computed(() => this.rawPosition() as TPanelPosition)
	readonly rawPosition = fromReactive(panelPosition)
	readonly size = fromReactive(panelSize)
	readonly floating = fromReactive(panelFloating)
	readonly fitContent = fromReactive(panelFitContent)
	readonly autoHide = fromReactive(panelAutoHide)
	readonly alignment = fromReactive(panelAlignment)
	readonly labels = fromReactive(panelLabels)
	readonly showFrameRate = fromReactive(panelFrameRate)
	readonly liveLimit = fromReactive(liveBlurLimit)
	readonly workspace = fromReactive(currentWorkspace)
	readonly assignments = fromReactive(windowWorkspaces)
	readonly pager = new RadioGroup<string, string>({ items: WORKSPACES, label: (key) => key, value: currentWorkspace })
	readonly vertical = computed(() => this.position() === 'left' || this.position() === 'right')
	readonly thickness = computed(() => panelThickness(this.position(), this.size()))
	readonly visibleWindows = computed(() => this.windows().filter((managed) => (this.assignments().get(managed.id) ?? WORKSPACES[0]) === this.workspace()).sort((left, right) => left.id.localeCompare(right.id)))
	readonly effectTitle = computed(() => `Efeito do mouse: ${EFFECT_CHOICE_BY_ID.get(this.effect())?.label ?? 'nenhum'}`)

	openThemes(): void {
		openById('temas')
	}

	toggleMode(): void {
		deskTheme.mode.set(this.mode() === 'dark' ? 'light' : 'dark')
	}

	openPanelMenu(event: MouseEvent): void {
		openContextMenu(event, [
			{ label: 'Configurar painel…', run: () => openById('configuracoes') },
			{ label: 'Mostrar a área de trabalho', run: showDesktop },
			{ label: this.floating() ? 'Encostar na borda' : 'Deixar flutuante', run: () => panelFloating.set(!this.floating()) },
			{ label: this.alignment() === 'center' ? 'Alinhar ao início' : 'Centralizar', run: () => panelAlignment.set(this.alignment() === 'center' ? 'start' : 'center') },
			{ label: this.autoHide() ? 'Sempre visível' : 'Ocultar automaticamente', run: () => panelAutoHide.set(!this.autoHide()) },
			{ label: 'Monitor de recursos', run: () => openById('monitor') },
		])
	}
}

