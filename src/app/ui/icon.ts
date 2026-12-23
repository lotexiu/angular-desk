import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core'
import { DomSanitizer } from '@angular/platform-browser'
import { iconMarkup } from '@lotexiu/atlas/ui/icons'

@Component({
	selector: 'lx-icon',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[innerHTML]': 'markup()', style: 'display: inline-flex; flex: none' },
	template: '',
})
export class IconView {
	readonly name = input.required<string>()
	readonly size = input(16)
	readonly #sanitizer = inject(DomSanitizer)
	readonly markup = computed(() => this.#sanitizer.bypassSecurityTrustHtml(iconMarkup(this.name(), this.size())))
}
