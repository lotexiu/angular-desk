import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, input, output, signal } from '@angular/core'

@Component({
	selector: 'lx-sandbox-frame',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: block; width: 100%; height: 100%' },
	template: '',
})
export class SandboxFrameView {
	readonly sandbox = input.required<string>()
	readonly frameTitle = input.required<string>()
	readonly source = input<string>()
	readonly markup = input<string>()
	readonly allow = input<string>()
	readonly frameStyle = input('width: 100%; height: 100%; border: 0; display: block')
	readonly frameClass = input('')
	readonly referrer = input<ReferrerPolicy>('strict-origin-when-cross-origin')
	readonly loaded = output<HTMLIFrameElement>()
	readonly element = signal<HTMLIFrameElement | null>(null)
	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement

	constructor() {
		effect((onCleanup) => {
			const frame = document.createElement('iframe')
			frame.setAttribute('sandbox', this.sandbox())
			frame.title = this.frameTitle()
			frame.setAttribute('style', this.frameStyle())
			frame.className = this.frameClass()
			frame.referrerPolicy = this.referrer()
			const allow = this.allow()
			if (allow !== undefined) frame.allow = allow
			frame.addEventListener('load', () => this.loaded.emit(frame))
			const markup = this.markup()
			if (markup !== undefined) frame.srcdoc = markup
			else frame.src = this.source() ?? 'about:blank'
			this.#host.appendChild(frame)
			this.element.set(frame)
			onCleanup(() => {
				frame.remove()
				this.element.set(null)
			})
		})
	}
}
