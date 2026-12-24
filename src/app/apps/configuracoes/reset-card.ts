import { ChangeDetectionStrategy, Component } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { askReset, chosenReset, confirmReset, RESET_CHOICES, resetDialog } from '@lotexiu/atlas/apps/configuracoes/factory-reset'
import { IconView } from '../../ui/icon'
import { DialogView } from '../../ui/overlay-controls'

@Component({
	selector: 'lx-reset-card',
	imports: [DialogView, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'card', 'data-settings': 'reset' },
	template: `
		<h3>Restauração de fábrica</h3>
		@for (choice of choices; track choice.kind) {
			<div class="row">
				<p class="muted small grow">{{ choice.summary }}</p>
				<button type="button" class="btn" [attr.data-kind]="choice.kind === 'everything' ? 'danger' : null" (click)="ask(choice)"><lx-icon name="RotateCcw" [size]="16" /> {{ choice.label }}</button>
			</div>
		}
		<lx-dialog [control]="dialog" [title]="chosen().label + '?'" [description]="chosen().description">
			<button type="button" class="btn" (click)="dialog.hide()">Cancelar</button>
			<button type="button" class="btn" data-kind="danger" (click)="confirm()">{{ chosen().confirm }}</button>
		</lx-dialog>
	`,
})
export class ResetCardView {
	readonly choices = RESET_CHOICES
	readonly dialog = resetDialog
	readonly chosen = fromReactive(chosenReset)
	readonly ask = askReset
	readonly confirm = confirmReset
}
