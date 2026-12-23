import { NgComponentOutlet } from '@angular/common'
import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, input, signal, viewChild } from '@angular/core'
import { fromReactive, LxPart, track } from '@lotexiu/angular'
import { GestureUtils } from '@lotexiu/dom'
import type { TManagedWindow, TResizeDirection } from '@lotexiu/typescript'
import { openHelpTopic } from '@lotexiu/atlas/apps/help/state'
import { desk, windowDesk } from '@lotexiu/atlas/core/desk'
import { connectWindowElement } from '@lotexiu/atlas/shell/window-element'
import { observeWindowUpdates } from '@lotexiu/atlas/core/window-updates'
import { liveBlurLimit } from '@lotexiu/atlas/core/quality'
import type { TAppWindowData } from '@lotexiu/atlas/core/types'
import { glassRefracts } from '@lotexiu/atlas/themes/glass/support'
import { frameMarkup } from '@lotexiu/atlas/themes/backdrops'
import { deskTheme } from '@lotexiu/atlas/themes/engine'
import type { TStyleInfo } from '@lotexiu/atlas/themes/types'
import { APP_COMPONENTS } from '../apps/app-components'
import { UserAppWindowView } from '../apps/criador/criador'
import { PendingAppView } from '../apps/pending-app'
import { LxHtml } from '../ui/bindings'
import { IconView } from '../ui/icon'
import { GlassRimView } from './glass-rim'
import { WindowInfoView } from './window-info'

const DIRECTIONS: readonly TResizeDirection[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

@Component({
	selector: 'lx-window',
	imports: [LxPart, LxHtml, IconView, NgComponentOutlet, GlassRimView, WindowInfoView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		@if (refracting()) {
			<lx-glass-rim [windowId]="managed().id" [x]="rectangle().x" [y]="rectangle().y" [width]="rectangle().width" [height]="rectangle().height" [layer]="layer()" />
		}
		<section
			#root
			class="window"
			[lxPart]="managed().frame"
			partName="root"
			[attr.data-active]="active() ? '' : null"
			[attr.data-away]="away() ? '' : null"
			[attr.data-lod]="live() ? 'live' : 'flat'"
			[attr.data-framed]="frameIdentifier() === undefined ? null : ''"
			[style.translate]="rectangle().x + 'px ' + rectangle().y + 'px'"
			[style.width.px]="rectangle().width"
			[style.height.px]="rectangle().height"
			[style.z-index]="layer() + 1"
			(pointerdown)="focusWindow()"
		>
			@if (frameHtml(); as markup) {
				<div style="display: contents" [lxHtml]="markup"></div>
			}
			<i class="window-sheen" aria-hidden="true"></i>
			<header class="titlebar" [lxPart]="managed().frame" partName="titlebar" (dblclick)="toggleMaximizeFromTitle($event)">
				<span class="window-title" [lxPart]="managed().frame" partName="title">
					<lx-icon [name]="app().icon" [size]="16" />
					{{ app().title }}
				</span>
				<span class="window-buttons">
					<button class="window-button" aria-label="O que esta janela usa" title="O que esta janela usa" [attr.aria-pressed]="showInfo()" (click)="showInfo.set(!showInfo())"><lx-icon name="Info" [size]="14" /></button>
					<button class="window-button" aria-label="Ajuda desta janela" title="Ajuda desta janela" (click)="openHelp()"><lx-icon name="CircleHelp" [size]="14" /></button>
					<button class="window-button" aria-label="Minimizar" title="Minimizar" (click)="managed().frame.minimize()"><lx-icon name="Minus" [size]="14" /></button>
					<button class="window-button" [attr.aria-label]="maximized() ? 'Restaurar' : 'Maximizar'" [attr.title]="maximized() ? 'Restaurar' : 'Maximizar'" (click)="managed().frame.toggleMaximize()">
						<lx-icon [name]="maximized() ? 'SquareStack' : 'Square'" [size]="14" />
					</button>
					<button class="window-button" data-kind="close" aria-label="Fechar" title="Fechar" (click)="close()"><lx-icon name="X" [size]="14" /></button>
				</span>
			</header>
			<div #body class="window-body">
				<ng-container *ngComponentOutlet="content(); inputs: contentInputs()" />
			</div>
			@if (showInfo()) {
				<lx-window-info [app]="app()" />
			}
			@for (direction of directions; track direction) {
				<i [lxPart]="managed().frame" partName="handle" [partKey]="direction"></i>
			}
		</section>
	`,
})
export class WindowView {
	readonly managed = input.required<TManagedWindow<TAppWindowData>>()
	readonly directions = DIRECTIONS
	readonly showInfo = signal(false)
	readonly section = viewChild<ElementRef<HTMLElement>>('root')
	readonly body = viewChild<ElementRef<HTMLElement>>('body')
	readonly app = computed(() => this.managed().data.app)
	readonly content = computed(() => APP_COMPONENTS.get(this.app().id) ?? (this.app().category === 'meus' ? UserAppWindowView : PendingAppView))
	readonly contentInputs = computed(() => (this.app().category === 'meus' ? { appId: this.app().id } : undefined))
	readonly rectangle = track(this.managed, (managed) => managed.frame.frame())
	readonly state = track(this.managed, (managed) => managed.frame.state())
	readonly maximized = computed(() => this.state() === 'maximized')
	readonly active = track(this.managed, (managed) => windowDesk.active()?.id === managed.id)
	readonly layer = track(this.managed, (managed) => desk.layerOf(managed.id))
	readonly windowsAbove = track(this.managed, (managed) => windowDesk.visibleHere().filter((other) => desk.layerOf(other.id) > desk.layerOf(managed.id)).length)
	readonly away = track(this.managed, (managed) => windowDesk.workspaceOf(managed.id) !== windowDesk.workspace())
	readonly liveLimit = fromReactive(liveBlurLimit)
	readonly live = computed(() => this.windowsAbove() < this.liveLimit())
	readonly info = fromReactive(deskTheme.components)
	readonly adjustments = fromReactive(deskTheme.activeAdjustments)
	readonly styleName = fromReactive(deskTheme.style)
	readonly frameIdentifier = computed(() => (this.info() as TStyleInfo).frame)
	readonly frameHtml = computed(() => {
		const identifier = this.frameIdentifier()
		const { width, height } = this.rectangle()
		return identifier === undefined ? undefined : frameMarkup(identifier, width, height, this.managed().id)
	})
	readonly refracting = computed(() => glassRefracts && this.styleName().name === 'glass' && this.adjustments().refraction !== false && this.state() === 'normal' && this.live() && !this.away())

	constructor() {
		afterRenderEffect((onCleanup) => {
			const section = this.section()
			if (section === undefined) return
			onCleanup(GestureUtils.windowFrame(section.nativeElement, this.managed().frame))
			onCleanup(connectWindowElement(section.nativeElement, this.managed()))
		})
		afterRenderEffect((onCleanup) => {
			const body = this.body()
			if (body === undefined) return
			onCleanup(observeWindowUpdates(body.nativeElement, this.app().id))
		})
	}

	focusWindow(): void {
		if (!this.active()) desk.focus(this.managed().id)
	}

	toggleMaximizeFromTitle(event: MouseEvent): void {
		if ((event.target as Element).closest('button') === null) this.managed().frame.toggleMaximize()
	}

	openHelp(): void {
		openHelpTopic(this.app().helpTopic)
	}

	close(): void {
		desk.close(this.managed().id)
	}
}
