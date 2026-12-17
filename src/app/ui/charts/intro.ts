import { effect } from '@angular/core'
import type { Signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { EasingUtils, Tween } from '@lotexiu/typescript'

const INTRO_DURATION = 900

export function createIntro(restartKey: () => unknown, enabled: () => boolean): Signal<number> {
	const tween = new Tween(1, { duration: INTRO_DURATION, easing: EasingUtils.easeOut })
	effect((onCleanup) => {
		restartKey()
		if (!enabled()) {
			tween.jump(1)
			return
		}
		tween.jump(0)
		tween.to(1)
		onCleanup(tween.stop)
	})
	return fromReactive(tween.value)
}
