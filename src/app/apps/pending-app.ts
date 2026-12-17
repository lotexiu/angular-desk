import { ChangeDetectionStrategy, Component } from '@angular/core'
import { IconView } from '../ui/icon'

@Component({
	selector: 'lx-pending-app',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<div class="empty">
				<lx-icon name="Wand2" [size]="28" />
				<p>Este exemplo ainda não foi portado para o Angular.</p>
				<p class="muted small">A vitrine React já tem ele funcionando: lotexiu.github.io/ts-monorepo/react-desk/</p>
			</div>
		</div>
	`,
})
export class PendingAppView {}
