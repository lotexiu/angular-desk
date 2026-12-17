import { Directive, effect, ElementRef, inject, input } from '@angular/core'
import type { WritableSignal } from '@angular/core'
import type { OnInit } from '@angular/core'
import type { Signal } from '@angular/core'
import { GestureUtils, PointerUtils, ScrollUtils } from '@lotexiu/dom'
import type { LayerStack, PanZoom, Virtualizer } from '@lotexiu/typescript'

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

@Directive({ selector: '[lxPanZoom]' })
export class LxPanZoom {
	readonly lxPanZoom = input.required<PanZoom>()

	constructor() {
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
		effect((onCleanup) => onCleanup(GestureUtils.panZoom(element, this.lxPanZoom())))
	}
}

@Directive({ selector: '[lxVirtualize]' })
export class LxVirtualize {
	readonly lxVirtualize = input.required<Virtualizer>()

	constructor() {
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
		effect((onCleanup) => onCleanup(ScrollUtils.virtualize(element, this.lxVirtualize())))
	}
}

type TElementSize = { readonly width: number; readonly height: number }

@Directive({ selector: '[lxSize]' })
export class LxSize {
	readonly lxSize = input.required<WritableSignal<TElementSize>>()

	constructor() {
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
		effect((onCleanup) => {
			const target = this.lxSize()
			const measure = () => target.set({ width: element.clientWidth, height: element.clientHeight })
			measure()
			if (typeof ResizeObserver === 'undefined') return
			const observer = new ResizeObserver(measure)
			observer.observe(element)
			onCleanup(() => observer.disconnect())
		})
	}
}
