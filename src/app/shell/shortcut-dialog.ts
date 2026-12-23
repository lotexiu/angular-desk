import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { Select, signal, TextField } from '@lotexiu/typescript'
import { APP_BY_ID, appList } from '@lotexiu/atlas/apps/registry'
import { shortcutDialog } from '@lotexiu/atlas/core/shortcut-dialog'
import { addShortcut } from '@lotexiu/atlas/core/shortcuts'
import { deskArea } from '@lotexiu/atlas/core/viewport'
import { SelectView } from '../ui/choice-controls'
import { TextFieldView } from '../ui/controls'
import { DialogView } from '../ui/overlay-controls'

const LINK_TARGET = 'link'

function isWebAddress(text: string): boolean {
	try {
		return ['http:', 'https:'].includes(new URL(text).protocol)
	} catch {
		return false
	}
}

@Component({
	selector: 'lx-shortcut-dialog',
	imports: [DialogView, SelectView, TextFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lx-dialog [control]="dialog" title="Novo atalho" description="Aponte para um aplicativo da mesa ou para um endereço da web.">
			<div class="grid" style="gap: 8px; width: 100%">
				<lx-select [control]="select()" label="Destino do atalho" />
				@if (isLink()) {
					<lx-text-field [control]="address" label="Endereço" placeholder="https://…" />
				}
				<lx-text-field [control]="name" label="Nome" placeholder="Nome (opcional)" />
				<div class="row" style="justify-content: flex-end">
					<button type="button" class="btn" (click)="dialog.hide()">Cancelar</button>
					<button type="button" class="btn" data-kind="primary" [disabled]="!ready()" (click)="create()">Criar</button>
				</div>
			</div>
		</lx-dialog>
	`,
})
export class ShortcutDialogView {
	readonly dialog = shortcutDialog
	readonly target = signal<string | undefined>(LINK_TARGET)
	readonly apps = fromReactive(appList)
	readonly select = computed(() => new Select<unknown, string>({ items: [{ value: LINK_TARGET, label: 'Um endereço da web' }, ...this.apps().map((app) => ({ value: app.id, label: app.title }))], value: this.target }))
	readonly address = new TextField<unknown>({ validators: [(text) => (text === '' || isWebAddress(text) ? undefined : 'Use um endereço http ou https')] })
	readonly name = new TextField<unknown>({ maxLength: 28 })
	readonly chosen = fromReactive(this.target)
	readonly addressText = fromReactive(this.address.value)
	readonly nameText = fromReactive(this.name.value)
	readonly isLink = computed(() => this.chosen() === LINK_TARGET)
	readonly ready = computed(() => (this.isLink() ? isWebAddress(this.addressText()) : this.chosen() !== undefined))

	create(): void {
		const chosen = this.chosen()
		const app = chosen === undefined ? undefined : APP_BY_ID.get(chosen)
		const name = this.nameText().trim()
		if (this.isLink()) addShortcut({ url: this.addressText(), label: name || new URL(this.addressText()).hostname }, deskArea())
		else if (app !== undefined) addShortcut({ appId: app.id, label: name || app.title }, deskArea())
		shortcutDialog.hide()
	}
}
