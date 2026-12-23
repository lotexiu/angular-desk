import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { wallpaper, wallpaperBlur, wallpaperDim, wallpaperFit } from '@lotexiu/atlas/core/wallpaper'
import { deskTheme } from '@lotexiu/atlas/themes/engine'

@Component({
	selector: 'lx-wallpaper-layer',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (current(); as media) {
			<div style="position: absolute; inset: 0; overflow: hidden; background: var(--bg)">
				@if (media.kind === 'video') {
					<video #video [src]="media.url" muted loop playsinline autoplay [style]="mediaStyle()"></video>
				} @else {
					<img [src]="media.url" alt="" [style]="mediaStyle()" />
				}
				<div style="position: absolute; inset: 0" [style.background]="'rgba(0, 0, 0, ' + dim() + ')'"></div>
			</div>
		}
	`,
})
export class WallpaperLayerView {
	readonly current = fromReactive(wallpaper)
	readonly dim = fromReactive(wallpaperDim)
	readonly blur = fromReactive(wallpaperBlur)
	readonly fit = fromReactive(wallpaperFit)
	readonly adjustments = fromReactive(deskTheme.activeAdjustments)
	readonly video = viewChild<ElementRef<HTMLVideoElement>>('video')
	readonly mediaStyle = computed(() => {
		const blur = this.blur()
		return `position: absolute; inset: 0; width: 100%; height: 100%; object-fit: ${this.fit() === 'contain' ? 'contain' : 'cover'};${blur > 0 ? ` filter: blur(${blur}px); transform: scale(1.06);` : ''}`
	})

	constructor() {
		effect(() => {
			const video = this.video()?.nativeElement
			if (video === undefined) return
			if (this.adjustments().animated) video.play().catch(() => undefined)
			else video.pause()
		})
	}
}
