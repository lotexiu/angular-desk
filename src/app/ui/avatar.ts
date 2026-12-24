import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { account, avatarMarkup } from '@lotexiu/atlas/system/account'
import { LxHtml } from './bindings'

@Component({
	selector: 'lx-avatar',
	imports: [LxHtml],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `<span class="avatar" aria-hidden="true" [lxHtml]="markup()"></span>`,
})
export class AvatarView {
	readonly current = fromReactive(account)
	readonly markup = computed(() => avatarMarkup(this.current()))
}
