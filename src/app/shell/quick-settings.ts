import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { track } from '@lotexiu/angular'
import { Popover, Slider } from '@lotexiu/typescript'
import type { TPanelPosition } from '@lotexiu/atlas/core/panel'
import { openAppById } from '@lotexiu/atlas/shell/actions'
import { QUICK_TILES } from '@lotexiu/atlas/shell/quick-tiles'
import type { TQuickTile } from '@lotexiu/atlas/shell/quick-tiles'
import { lockScreen } from '@lotexiu/atlas/system/phase'
import { nightWarmth, SCREEN_LIMITS, screenBrightness } from '@lotexiu/atlas/system/screen'
import { takeScreenshot } from '@lotexiu/atlas/system/screenshot'
import { AvatarView } from '../ui/avatar'
import { SliderView } from '../ui/controls'
import { IconView } from '../ui/icon'
import { PopoverView } from '../ui/overlay-controls'

const PLACEMENTS = { bottom: 'top-end', top: 'bottom-end', left: 'right-end', right: 'left-end' } as const

const percent = (value: number) => `${Math.round(value * 100)}%`

@Component({
	selector: 'lx-quick-tile',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `<button type="button" class="quick-tile" [attr.aria-pressed]="pressed()" (click)="tile().run()"><lx-icon [name]="tile().icon" [size]="18" /> {{ tile().label }}</button>`,
})
export class QuickTileView {
	readonly tile = input.required<TQuickTile>()
	readonly pressed = track(this.tile, (tile) => tile.pressed())
}

@Component({
	selector: 'lx-quick-settings',
	imports: [PopoverView, AvatarView, QuickTileView, SliderView, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lx-popover [control]="control()" triggerName="Ajustes rápidos" triggerClass="btn quick-button">
			<lx-avatar triggerLabel />
			<div class="quick-settings">
				<div class="quick-tiles">
					@for (tile of tiles; track tile.id) {
						<lx-quick-tile [tile]="tile" />
					}
					<button type="button" class="quick-tile" (click)="capture()"><lx-icon name="Camera" [size]="18" /> Capturar a tela</button>
				</div>
				<div class="quick-slider" title="Brilho"><lx-icon name="Sun" [size]="18" /><lx-slider [control]="brightness" label="Brilho da tela" /></div>
				<div class="quick-slider" title="Calor da luz noturna"><lx-icon name="Sunrise" [size]="18" /><lx-slider [control]="warmth" label="Calor da luz noturna" /></div>
				<div class="row">
					<button type="button" class="btn grow" data-size="small" (click)="openSettings()"><lx-icon name="Settings" [size]="14" /> Configurações</button>
					<button type="button" class="btn grow" data-size="small" (click)="lock()"><lx-icon name="Lock" [size]="14" /> Bloquear</button>
				</div>
			</div>
		</lx-popover>
	`,
})
export class QuickSettingsView {
	readonly position = input.required<TPanelPosition>()
	readonly control = computed(() => new Popover({ placement: PLACEMENTS[this.position()], offset: 10 }))
	readonly tiles = QUICK_TILES
	readonly brightness = new Slider({ min: SCREEN_LIMITS.BRIGHTNESS, max: 1, step: 0.05, value: screenBrightness, format: percent })
	readonly warmth = new Slider({ min: SCREEN_LIMITS.WARMTH, max: 1, step: 0.05, value: nightWarmth, format: percent })

	capture(): void {
		this.control().hide()
		void takeScreenshot()
	}

	openSettings(): void {
		this.control().hide()
		openAppById('configuracoes')
	}

	lock(): void {
		this.control().hide()
		lockScreen()
	}
}
