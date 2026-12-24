import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, input, viewChild } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import { RadioGroup } from '@lotexiu/typescript'
import type { TManagedWindow } from '@lotexiu/typescript'
import { openContextMenu } from '@lotexiu/atlas/core/context-menu'
import { windowDesk, WORKSPACES } from '@lotexiu/atlas/core/desk'
import { framesPerSecond } from '@lotexiu/atlas/core/metrics'
import { liveBlurLimit } from '@lotexiu/atlas/core/quality'
import { PANEL_FLOAT_MARGIN, panelAlignment, panelAutoHide, panelFitContent, panelFloating, panelFrameRate, panelLabels, panelPosition, panelSize, panelThickness } from '@lotexiu/atlas/core/panel'
import type { TPanelPosition } from '@lotexiu/atlas/core/panel'
import type { TAppWindowData } from '@lotexiu/atlas/core/types'
import { cycleEffect, EFFECT_CHOICE_BY_ID, mouseEffect } from '@lotexiu/atlas/effects/registry'
import { openAppById, panelActions, windowActions } from '@lotexiu/atlas/shell/actions'
import { connectTaskElement } from '@lotexiu/atlas/shell/task-element'
import { overviewDialog } from '@lotexiu/atlas/shell/overview'
import { deskTheme, toggleMode } from '@lotexiu/atlas/themes/engine'
import { RadioGroupView } from '../ui/controls'
import { IconView } from '../ui/icon'
import { ClockPopupView } from './clock-popup'
import { NotificationBellView } from './notifications'
import { QuickSettingsView } from './quick-settings'
import { StartMenuView } from './start-menu'

@Component({
	selector: 'lx-task-button',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			#button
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
	readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button')

	constructor() {
		effect((onCleanup) => onCleanup(connectTaskElement(this.button().nativeElement, this.managed())))
	}

	toggle(): void {
		windowDesk.toggle(this.managed().id)
	}

	openMenu(event: MouseEvent): void {
		openContextMenu(event, windowActions(this.managed()))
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
	imports: [TaskButtonView, FrameRateView, RadioGroupView, StartMenuView, ClockPopupView, NotificationBellView, QuickSettingsView, IconView],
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
					@for (managed of windows(); track managed.id) {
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
					<button type="button" class="btn" data-icon aria-label="Visão geral das janelas" title="Visão geral das janelas (Alt + W)" (click)="overview.show()"><lx-icon name="GalleryVerticalEnd" /></button>
					<button type="button" class="btn" data-icon aria-label="Trocar efeito do mouse" [attr.title]="effectTitle()" [attr.data-kind]="effect() === 'none' ? null : 'primary'" (click)="cycleEffect()"><lx-icon name="Sparkles" /></button>
					<button type="button" class="btn" data-icon aria-label="Abrir temas" title="Temas" (click)="openThemes()"><lx-icon name="Palette" /></button>
					<button type="button" class="btn" data-icon [attr.aria-label]="mode() === 'dark' ? 'Usar modo claro' : 'Usar modo escuro'" title="Claro / escuro" (click)="toggleMode()"><lx-icon [name]="mode() === 'dark' ? 'Sun' : 'Moon'" /></button>
					<lx-notification-bell [position]="position()" />
					<lx-quick-settings [position]="position()" />
					<lx-clock-popup [position]="position()" />
					<button type="button" class="btn" data-icon aria-label="Mostrar a área de trabalho" title="Mostrar a área de trabalho" (click)="showDesktop()"><lx-icon name="Monitor" /></button>
				</div>
			</div>
		</footer>
	`,
})
export class TaskbarView {
	readonly cycleEffect = cycleEffect
	readonly overview = overviewDialog
	readonly panelMargin = PANEL_FLOAT_MARGIN
	readonly windows = fromReactive(windowDesk.tasksHere)
	readonly active = fromReactive(windowDesk.active)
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
	readonly pager = new RadioGroup<string, string>({ items: WORKSPACES, label: (key) => key, value: windowDesk.workspace })
	readonly vertical = computed(() => this.position() === 'left' || this.position() === 'right')
	readonly thickness = computed(() => panelThickness(this.position(), this.size()))
	readonly effectTitle = computed(() => `Efeito do mouse: ${EFFECT_CHOICE_BY_ID.get(this.effect())?.label ?? 'nenhum'}`)

	showDesktop(): void {
		windowDesk.toggleDesktop()
	}

	openThemes(): void {
		openAppById('temas')
	}

	toggleMode(): void {
		toggleMode()
	}

	openPanelMenu(event: MouseEvent): void {
		openContextMenu(event, panelActions())
	}
}

