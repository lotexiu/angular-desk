import { ChangeDetectionStrategy, Component, effect, ElementRef, input, viewChild } from '@angular/core'
import { mountThumbnail } from '@lotexiu/atlas/system/files/thumbnails'
import type { TEntry } from '@lotexiu/atlas/system/files/types'

@Component({
	selector: 'lx-file-thumb',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `<span #host class="files-thumb"></span>`,
})
export class FileThumbView {
	readonly entry = input.required<TEntry>()
	readonly iconSize = input(46)
	readonly host = viewChild.required<ElementRef<HTMLElement>>('host')

	constructor() {
		effect((onCleanup) => onCleanup(mountThumbnail(this.host().nativeElement, this.entry(), this.iconSize())))
	}
}
