import { ChangeDetectionStrategy, Component, ElementRef, effect, viewChild } from '@angular/core'
import { Spring } from '@lotexiu/typescript'
import { createLensMap } from '@lotexiu/atlas/effects/lens/map'

const LENS_DIAMETER = 210
const MAGNIFICATION = 2.2
const FILTER_IDENTIFIER = 'atlas-lens'
const FOLLOW = { stiffness: 380, damping: 30 }
const PRESS = { stiffness: 320, damping: 13 }
const PRESSED_SCALE = 1.22
const HIDDEN_POSITION = -1000

@Component({
	selector: 'lx-lens-layer',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		@if (refracts) {
			<svg width="0" height="0" style="position: absolute" aria-hidden="true">
				<filter
					[attr.id]="filterIdentifier"
					filterUnits="userSpaceOnUse"
					x="0"
					y="0"
					[attr.width]="diameter"
					[attr.height]="diameter"
					color-interpolation-filters="sRGB"
				>
					<feImage [attr.href]="map.url" x="0" y="0" [attr.width]="diameter" [attr.height]="diameter" result="map" />
					<feDisplacementMap in="SourceGraphic" in2="map" [attr.scale]="map.scale" xChannelSelector="R" yChannelSelector="G" />
				</filter>
			</svg>
		}
		<div
			#lens
			class="lens"
			[attr.data-refract]="refracts"
			[style.width.px]="diameter"
			[style.height.px]="diameter"
			[style.backdrop-filter]="refracts ? 'url(#' + filterIdentifier + ') saturate(1.25)' : null"
			aria-hidden="true"
		></div>
	`,
})
export class LensLayerView {
	readonly diameter = LENS_DIAMETER
	readonly filterIdentifier = FILTER_IDENTIFIER
	readonly refracts = typeof navigator !== 'undefined' && navigator.userAgent.includes('Chrome')
	readonly map = createLensMap(LENS_DIAMETER, MAGNIFICATION)
	readonly lens = viewChild.required<ElementRef<HTMLDivElement>>('lens')

	constructor() {
		const horizontal = new Spring(HIDDEN_POSITION, FOLLOW)
		const vertical = new Spring(HIDDEN_POSITION, FOLLOW)
		const press = new Spring(1, PRESS)
		effect((onCleanup) => {
			const element = this.lens().nativeElement
			const offset = LENS_DIAMETER / 2
			const place = () => {
				element.style.transform = `translate3d(${horizontal.value() - offset}px, ${vertical.value() - offset}px, 0) scale(${press.value()})`
			}
			let seen = false
			const handleMove = (event: PointerEvent) => {
				if (!seen) {
					seen = true
					horizontal.jump(event.clientX)
					vertical.jump(event.clientY)
					element.dataset['visible'] = ''
				}
				horizontal.set(event.clientX)
				vertical.set(event.clientY)
			}
			const handleDown = () => press.set(PRESSED_SCALE)
			const handleUp = () => press.set(1)
			const handleLeave = () => {
				seen = false
				delete element.dataset['visible']
			}
			const stopHorizontal = horizontal.value.subscribe(place)
			const stopVertical = vertical.value.subscribe(place)
			const stopPress = press.value.subscribe(place)
			window.addEventListener('pointermove', handleMove, { passive: true })
			window.addEventListener('pointerdown', handleDown, { passive: true })
			window.addEventListener('pointerup', handleUp, { passive: true })
			document.documentElement.addEventListener('pointerleave', handleLeave)
			onCleanup(() => {
				stopHorizontal()
				stopVertical()
				stopPress()
				window.removeEventListener('pointermove', handleMove)
				window.removeEventListener('pointerdown', handleDown)
				window.removeEventListener('pointerup', handleUp)
				document.documentElement.removeEventListener('pointerleave', handleLeave)
				horizontal.stop()
				vertical.stop()
				press.stop()
			})
		})
	}
}
