import { afterRenderEffect, ChangeDetectionStrategy, Component, ElementRef, input, viewChild } from '@angular/core'
import { LxKeys, LxPart, track } from '@lotexiu/angular'
import { FloatingUtils, FocusUtils } from '@lotexiu/dom'
import type { Dialog, Popover } from '@lotexiu/typescript'
import { bindLayer, bindOutsidePointer, LxPortal } from './bindings'

@Component({
	selector: 'lx-dialog',
	imports: [LxPart, LxKeys, LxPortal],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (open()) {
			<div lxPortal class="scrim" [lxPart]="control()" partName="backdrop" (pointerdown)="dismissFromBackdrop($event)">
				<div #panel class="card" tabindex="-1" [style.width]="width()" style="background: var(--surface); box-shadow: var(--window-shadow-active, 0 10px 30px rgba(0, 0, 0, 0.4)); outline: none" [lxPart]="control()" partName="content" [lxKeys]="control()">
					<strong [lxPart]="control()" partName="title">{{ title() }}</strong>
					@if (description()) {
						<span class="muted small" [lxPart]="control()" partName="description">{{ description() }}</span>
					}
					<div class="row" style="justify-content: flex-end"><ng-content /></div>
				</div>
			</div>
		}
	`,
})
export class DialogView {
	readonly control = input.required<Dialog>()
	readonly title = input.required<string>()
	readonly description = input<string>()
	readonly width = input('360px')
	readonly open = track(this.control, (control) => control.value())
	readonly panel = viewChild<ElementRef<HTMLElement>>('panel')

	dismissFromBackdrop(event: PointerEvent): void {
		if (event.target === event.currentTarget) this.control().interactOutside()
	}

	constructor() {
		bindLayer(this.control, this.open)
		afterRenderEffect((onCleanup) => {
			const panel = this.panel()
			if (panel === undefined) return
			onCleanup(FocusUtils.trap(panel.nativeElement))
		})
	}
}

@Component({
	selector: 'lx-popover',
	imports: [LxPart, LxKeys, LxPortal],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button #trigger type="button" [class]="triggerClass()" [lxPart]="control()" partName="trigger" [attr.aria-label]="triggerName()" [attr.title]="triggerName()" [lxKeys]="control()" (click)="control().toggle()">
			<ng-content select="[triggerLabel]" />
		</button>
		@if (open()) {
			<div
				lxPortal
				#content
				class="popup"
				[lxPart]="control()"
				partName="content"
				[lxKeys]="control()"
				[style.left.px]="position()?.x ?? 0"
				[style.top.px]="position()?.y ?? 0"
				[style.visibility]="position() === undefined ? 'hidden' : 'visible'"
			>
				<ng-content />
			</div>
		}
	`,
})
export class PopoverView {
	readonly control = input.required<Popover>()
	readonly triggerName = input<string>()
	readonly triggerClass = input('btn')
	readonly open = track(this.control, (control) => control.value())
	readonly position = track(this.control, (control) => control.position())
	readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger')
	readonly content = viewChild<ElementRef<HTMLElement>>('content')

	constructor() {
		bindLayer(this.control, this.open)
		bindOutsidePointer(() => [this.trigger().nativeElement, this.content()?.nativeElement], () => this.control().interactOutside(), this.open)
		afterRenderEffect((onCleanup) => {
			const content = this.content()
			if (!this.open() || content === undefined) return
			onCleanup(FloatingUtils.follow(this.control(), this.trigger().nativeElement, content.nativeElement))
		})
	}
}
