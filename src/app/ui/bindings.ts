import { Directive, effect, ElementRef, inject, input } from '@angular/core'
import type { OnInit } from '@angular/core'
import type { Signal } from '@angular/core'
import { PointerUtils } from '@lotexiu/dom'
import type { LayerStack } from '@lotexiu/typescript'

type TKeyboardTarget = { keydown(event: KeyboardEvent): unknown }

type TLayerOwner = { readonly id: string; readonly layers: LayerStack }

@Directive({
	selector: '[lxKeys]',
	host: { '(keydown)': 'forward($event)' },
})
export class LxKeys {
	readonly lxKeys = input.required<TKeyboardTarget>()

	forward(event: KeyboardEvent): void {
		this.lxKeys().keydown(event)
	}
}

@Directive({ selector: '[lxPortal]' })
export class LxPortal implements OnInit {
	readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement

	ngOnInit(): void {
		document.body.appendChild(this.#element)
	}
}

export function bindLayer(owner: () => TLayerOwner, active: () => boolean): void {
	effect((onCleanup) => {
		const current = owner()
		if (!active()) return
		current.layers.push(current.id)
		onCleanup(() => current.layers.remove(current.id))
	})
}

export function bindOutsidePointer(inside: () => readonly (Element | null | undefined)[], handler: () => void, active: Signal<boolean>): void {
	effect((onCleanup) => {
		if (!active()) return
		onCleanup(PointerUtils.onOutside(inside, handler))
	})
}

@Directive({ selector: '[lxHtml]' })
export class LxHtml {
	readonly lxHtml = input.required<string>()
	readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement

	constructor() {
		effect(() => {
			this.#element.innerHTML = this.lxHtml()
		})
	}
}

@Directive({ selector: '[lxAutofocus]' })
export class LxAutofocus {
	constructor() {
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
		queueMicrotask(() => element.focus())
	}
}
