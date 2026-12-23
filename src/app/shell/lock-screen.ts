import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { FocusUtils } from '@lotexiu/dom'
import { now } from '@lotexiu/atlas/core/clock'
import { locked, unlockScreen } from '@lotexiu/atlas/core/lock'
import { IconView } from '../ui/icon'

const timeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const dateFormat = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

@Component({
	selector: 'lx-lock-screen',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (isLocked()) {
			<div #panel class="lock-screen" role="dialog" aria-modal="true" aria-label="Tela de bloqueio">
				<strong class="lock-time">{{ time() }}</strong>
				<span class="lock-date">{{ date() }}</span>
				<button type="button" class="btn" data-kind="primary" (click)="unlock()"><lx-icon name="LockOpen" /> Desbloquear</button>
				<span class="small">ou pressione Enter. É só demonstração: não há senha.</span>
			</div>
		}
	`,
})
export class LockScreenView {
	readonly isLocked = fromReactive(locked)
	readonly current = fromReactive(now)
	readonly time = computed(() => timeFormat.format(this.current()))
	readonly date = computed(() => dateFormat.format(this.current()))
	readonly panel = viewChild<ElementRef<HTMLElement>>('panel')
	readonly unlock = unlockScreen

	constructor() {
		effect((onCleanup) => {
			const panel = this.panel()
			if (panel === undefined) return
			const stopTrap = FocusUtils.trap(panel.nativeElement)
			const handleKey = (event: KeyboardEvent) => {
				if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
					event.preventDefault()
					unlockScreen()
				}
			}
			window.addEventListener('keydown', handleKey, true)
			onCleanup(() => {
				stopTrap()
				window.removeEventListener('keydown', handleKey, true)
			})
		})
	}
}
