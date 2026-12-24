import { ChangeDetectionStrategy, Component, computed, effect } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { wallpaper, wallpaperEnabled } from '@lotexiu/atlas/core/wallpaper'
import { desk } from '@lotexiu/atlas/core/desk'
import { cursorChoice } from '@lotexiu/atlas/core/panel'
import { startMetrics } from '@lotexiu/atlas/core/metrics'
import { installSounds } from '@lotexiu/atlas/core/sounds'
import { followViewport } from '@lotexiu/atlas/core/viewport'
import { installWindowKeys } from '@lotexiu/atlas/shell/window-keys'
import { BackdropView } from './backdrop'
import { ContextMenuHostView } from './context-menu-host'
import { DesktopIconsView } from './desktop-icons'
import { KeysDialogView } from './keys-dialog'
import { LauncherView } from './launcher'
import { NotificationToastsView } from './notifications'
import { PhysicsLayerView } from './physics-layer'
import { ShortcutDialogView } from './shortcut-dialog'
import { SnapPreviewView } from './snap-preview'
import { SystemScreenView } from './system-screen'
import { TaskbarView } from './taskbar'
import { WallpaperLayerView } from './wallpaper-layer'
import { WindowOverviewView } from './window-overview'
import { WindowSwitcherView } from './window-switcher'
import { WindowView } from './window-view'

const SHEEN_SELECTOR = '.window-sheen'
const SHEEN_REACH = 300
const SHEEN_STYLE = 'glass'

@Component({
	selector: 'lx-desktop',
	imports: [BackdropView, WallpaperLayerView, DesktopIconsView, WindowView, TaskbarView, ShortcutDialogView, ContextMenuHostView, NotificationToastsView, LauncherView, KeysDialogView, SystemScreenView, PhysicsLayerView, SnapPreviewView, WindowOverviewView, WindowSwitcherView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="desk">
			<div class="desk-background">
				@if (showWallpaper()) {
					<lx-wallpaper-layer />
				} @else {
					<lx-backdrop />
				}
			</div>
			<lx-desktop-icons />
			@for (managed of orderedWindows(); track managed.id) {
				<lx-window [managed]="managed" />
			}
			<lx-snap-preview />
			<lx-physics-layer />
			<lx-taskbar />
			<lx-shortcut-dialog />
			<lx-window-overview />
			<lx-window-switcher />
			<lx-context-menu-host />
			<lx-notification-toasts />
			<lx-launcher />
			<lx-keys-dialog />
			<lx-system-screen />
		</div>
	`,
})
export class DesktopView {
	readonly windows = fromReactive(desk.windows)
	readonly cursor = fromReactive(cursorChoice)
	readonly wallpaperOn = fromReactive(wallpaperEnabled)
	readonly currentWallpaper = fromReactive(wallpaper)
	readonly showWallpaper = computed(() => this.wallpaperOn() && this.currentWallpaper() !== undefined)
	readonly orderedWindows = computed(() => [...this.windows()].sort((left, right) => left.id.localeCompare(right.id)))

	constructor() {
		effect(() => {
			document.documentElement.dataset['cursor'] = this.cursor() ?? 'default'
		})
		effect((onCleanup) => {
			onCleanup(installSounds())
		})
		effect((onCleanup) => {
			onCleanup(installWindowKeys())
		})
		effect((onCleanup) => {
			const stops = [startMetrics(), followViewport()]
			onCleanup(() => stops.forEach((stop) => stop()))
		})
		effect((onCleanup) => {
			let frame = 0
			const follow = (event: PointerEvent) => {
				cancelAnimationFrame(frame)
				frame = requestAnimationFrame(() => {
					if (document.documentElement.dataset['style'] !== SHEEN_STYLE) return
					for (const sheen of document.querySelectorAll<HTMLElement>(SHEEN_SELECTOR)) {
						const bounds = (sheen.parentElement ?? sheen).getBoundingClientRect()
						const offsetX = event.clientX - bounds.left
						const offsetY = event.clientY - bounds.top
						const reachable = offsetX > -SHEEN_REACH && offsetY > -SHEEN_REACH && offsetX < bounds.width + SHEEN_REACH && offsetY < bounds.height + SHEEN_REACH
						if (!reachable) continue
						sheen.style.setProperty('--sheen-x', `${offsetX}px`)
						sheen.style.setProperty('--sheen-y', `${offsetY}px`)
					}
				})
			}
			window.addEventListener('pointermove', follow, { passive: true })
			onCleanup(() => {
				cancelAnimationFrame(frame)
				window.removeEventListener('pointermove', follow)
			})
		})
	}
}
