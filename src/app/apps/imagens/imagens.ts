import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, viewChild } from '@angular/core'
import { fromReactive, LxPart } from '@lotexiu/angular'
import { PanZoom } from '@lotexiu/typescript'
import { applyAsAvatar, applyAsWallpaper, downloadEntry, gallery, handleImageKey, removeImage, resumeImages, rotateImage, runSlideshow, showImage, slideshow, stepImage, viewed, viewedAddress, viewedLoading, viewedPosition, viewedRotation } from '@lotexiu/atlas/apps/imagens/state'
import { isImage } from '@lotexiu/atlas/system/files/tree'
import { LxPanZoom } from '../../ui/bindings'
import { FileThumbView } from '../../ui/file-thumb'
import { IconView } from '../../ui/icon'

@Component({
	selector: 'lx-image-viewer',
	imports: [IconView, FileThumbView, LxPanZoom, LxPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div class="images">
			<div class="images-toolbar">
				<strong>{{ entry()?.name ?? 'Imagens' }}</strong>
				@if (list().length > 0) {
					<span class="muted small">{{ position() + 1 }} de {{ list().length }}</span>
				}
				<button type="button" class="btn" data-size="small" data-icon aria-label="Afastar" title="Afastar" [disabled]="!picture()" (click)="zoom(1 / view.stepFactor)"><lx-icon name="Minus" /></button>
				<button type="button" class="btn" data-size="small" data-icon aria-label="Aproximar" title="Aproximar" [disabled]="!picture()" (click)="zoom(view.stepFactor)"><lx-icon name="Plus" /></button>
				<button type="button" class="btn" data-size="small" data-icon aria-label="Ajustar à janela" title="Ajustar à janela" [disabled]="!picture()" (click)="fit()"><lx-icon name="Maximize" /></button>
				<button type="button" class="btn" data-size="small" data-icon aria-label="Girar para a esquerda" title="Girar para a esquerda" [disabled]="!picture()" (click)="rotate(-1)"><lx-icon name="RotateCcw" /></button>
				<button type="button" class="btn" data-size="small" data-icon aria-label="Girar para a direita" title="Girar para a direita" [disabled]="!picture()" (click)="rotate(1)"><lx-icon name="RotateCw" /></button>
				<button type="button" class="btn" data-size="small" data-icon [attr.aria-label]="playing() ? 'Parar apresentação' : 'Apresentação'" [title]="playing() ? 'Parar apresentação' : 'Apresentação'" [attr.aria-pressed]="playing()" [disabled]="list().length < 2" (click)="togglePlaying()"><lx-icon [name]="playing() ? 'Pause' : 'Play'" /></button>
				<button type="button" class="btn" data-size="small" data-icon aria-label="Usar como papel de parede" title="Usar como papel de parede" [disabled]="!picture()" (click)="useAsWallpaper(entry()!.id)"><lx-icon name="Image" /></button>
				<button type="button" class="btn" data-size="small" data-icon aria-label="Usar como foto de perfil" title="Usar como foto de perfil" [disabled]="!picture()" (click)="useAsAvatar(entry()!.id)"><lx-icon name="User" /></button>
				<button type="button" class="btn" data-size="small" data-icon aria-label="Baixar" title="Baixar" [disabled]="entry() === undefined" (click)="download(entry()!.id)"><lx-icon name="Download" /></button>
				<button type="button" class="btn" data-size="small" data-icon aria-label="Mover para a lixeira" title="Mover para a lixeira" [disabled]="entry() === undefined" (click)="remove()"><lx-icon name="Trash2" /></button>
			</div>
			<div style="position: relative; display: grid; min-height: 0">
				<div #stage data-window-keys class="images-stage" [lxPanZoom]="view" [lxPart]="view" partName="root" [attr.aria-label]="entry()?.name ?? 'Imagem'" (dblclick)="fit()" (keydown)="handleKey($event)">
					@if (entry() === undefined) {
						<p class="empty">Nenhuma imagem por aqui. Tire uma foto na Câmera ou traga uma pelo app Arquivos.</p>
					}
					@if (address(); as source) {
						@if (picture()) {
							<div class="images-moved" [style.transform]="transform()"><img #image [src]="source" [alt]="entry()!.name" draggable="false" [style.rotate]="rotation() + 'deg'" (load)="fit()" /></div>
						} @else if (entry()?.type?.startsWith('video/')) {
							<video [src]="source" controls></video>
						} @else if (entry()?.type?.startsWith('audio/')) {
							<audio [src]="source" controls></audio>
						}
					}
					@if (loading()) {
						<span class="badge" role="status" style="position: absolute; left: 12px; bottom: 12px">Abrindo…</span>
					}
				</div>
				@if (list().length > 1) {
					<button type="button" class="btn images-step" data-side="left" data-icon aria-label="Anterior" (click)="step(-1)"><lx-icon name="ChevronLeft" [size]="18" /></button>
					<button type="button" class="btn images-step" data-side="right" data-icon aria-label="Próxima" (click)="step(1)"><lx-icon name="ChevronRight" [size]="18" /></button>
				}
			</div>
			<div class="images-strip">
				@for (item of list(); track item.id) {
					<button type="button" [title]="item.name" [attr.aria-label]="item.name" [attr.aria-current]="item.id === entry()?.id" (click)="show(item.id)"><lx-file-thumb [entry]="item" [iconSize]="22" /></button>
				}
			</div>
		</div>
	`,
})
export class ImageViewerView {
	readonly view = new PanZoom({ minimumScale: 0.05, maximumScale: 12 })
	readonly entry = fromReactive(viewed)
	readonly list = fromReactive(gallery)
	readonly position = fromReactive(viewedPosition)
	readonly address = fromReactive(viewedAddress)
	readonly loading = fromReactive(viewedLoading)
	readonly rotation = fromReactive(viewedRotation)
	readonly playing = fromReactive(slideshow)
	readonly placement = fromReactive(this.view.value)
	readonly transform = computed(() => `translate(${this.placement().x}px, ${this.placement().y}px) scale(${this.placement().scale})`)
	readonly picture = computed(() => this.entry() !== undefined && isImage(this.entry()!))
	readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage')
	readonly image = viewChild<ElementRef<HTMLImageElement>>('image')
	readonly rotate = rotateImage
	readonly step = stepImage
	readonly show = showImage
	readonly remove = removeImage
	readonly download = downloadEntry
	readonly useAsWallpaper = applyAsWallpaper
	readonly useAsAvatar = applyAsAvatar

	constructor() {
		resumeImages()
		effect((onCleanup) => onCleanup(runSlideshow()))
		effect((onCleanup) => {
			const observer = new ResizeObserver(() => this.fit())
			observer.observe(this.stage().nativeElement)
			onCleanup(() => observer.disconnect())
		})
	}

	fit(): void {
		const image = this.image()?.nativeElement
		const stage = this.stage().nativeElement
		if (image !== undefined && image.naturalWidth > 0) this.view.fit({ width: image.naturalWidth, height: image.naturalHeight }, { width: stage.clientWidth, height: stage.clientHeight })
	}

	zoom(factor: number): void {
		const { clientWidth, clientHeight } = this.stage().nativeElement
		this.view.zoomAt(factor, { x: clientWidth / 2, y: clientHeight / 2 })
	}

	togglePlaying(): void {
		slideshow.set(!this.playing())
	}

	handleKey(event: KeyboardEvent): void {
		handleImageKey(event, this.view)
		if (!event.defaultPrevented) this.view.keydown(event)
	}
}
