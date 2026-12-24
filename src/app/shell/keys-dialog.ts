import { ChangeDetectionStrategy, Component } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { keysDialog } from '@lotexiu/atlas/shell/key-shortcuts'
import { KeysGuideView } from '../ui/keys-guide'
import { DialogView } from '../ui/overlay-controls'

@Component({
	selector: 'lx-keys-dialog',
	imports: [DialogView, KeysGuideView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lx-dialog [control]="dialog" title="Atalhos de teclado" width="min(920px, 94vw)">
			@if (open()) {
				<lx-keys-guide [focusSearch]="true" />
			}
		</lx-dialog>
	`,
})
export class KeysDialogView {
	readonly dialog = keysDialog
	readonly open = fromReactive(keysDialog.value)
}
