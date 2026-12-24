import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { notify } from '@lotexiu/atlas/core/notifications'
import { openAppById } from '@lotexiu/atlas/shell/actions'
import { account, accountProblem, AVATAR_ICONS, changePassword, chooseAvatarIcon, chooseAvatarImage, hasPassword, isAvatarIcon, NAME_LIMIT, renameAccount } from '@lotexiu/atlas/system/account'
import { AvatarView } from '../../ui/avatar'
import { IconView } from '../../ui/icon'
import { PasswordFieldView } from '../../ui/password-field'

@Component({
	selector: 'lx-password-form',
	imports: [PasswordFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<form class="grid" style="gap: 8px" (submit)="save($event)">
			@if (secured()) {
				<lx-password-field label="Senha atual" autoComplete="current-password" [focused]="true" [(value)]="current" />
			}
			<lx-password-field [label]="secured() ? 'Senha nova (vazia remove)' : 'Senha nova'" autoComplete="new-password" [focused]="!secured()" [(value)]="next" />
			@if (next() !== '') {
				<input #field class="field" aria-label="Dica" placeholder="Dica para lembrar (opcional)" [value]="hint()" (input)="hint.set(field.value)" />
			}
			<div class="row">
				<button type="submit" class="btn" data-size="small" data-kind="primary" [disabled]="!secured() && next() === ''">Guardar</button>
				<button type="button" class="btn" data-size="small" (click)="closed.emit()">Cancelar</button>
			</div>
		</form>
	`,
})
export class PasswordFormView {
	readonly closed = output<void>()
	readonly secured = fromReactive(hasPassword)
	readonly current = signal('')
	readonly next = signal('')
	readonly hint = signal('')

	async save(event: Event): Promise<void> {
		event.preventDefault()
		if (!(await changePassword(this.current(), this.next(), this.hint()))) return
		const removed = this.next() === ''
		notify(removed ? 'Conta sem senha' : 'Senha guardada', removed ? 'Agora é só apertar Entrar.' : 'Ela será pedida ao entrar e ao desbloquear.')
		this.closed.emit()
	}
}

@Component({
	selector: 'lx-account-card',
	imports: [AvatarView, IconView, PasswordFormView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'card' },
	template: `
		<h3>Conta</h3>
		<div class="account-head">
			<lx-avatar />
			<div class="grid grow" style="gap: 8px">
				<input #name class="field" aria-label="Seu nome" [maxLength]="nameLimit" [value]="current().name" (blur)="rename(name)" (keydown.enter)="name.blur()" />
				<div class="row" style="gap: 6px">
					<button type="button" class="btn" data-size="small" (click)="picker.click()"><lx-icon name="ImagePlus" [size]="14" /> Escolher foto</button>
					<button type="button" class="btn" data-size="small" (click)="openCamera()">Tirar foto</button>
					<input #picker type="file" accept="image/*" hidden (change)="receive(picker)" />
				</div>
			</div>
		</div>
		<div class="avatar-choices">
			<button type="button" class="avatar-choice" aria-label="Iniciais" title="Iniciais" [attr.aria-pressed]="current().picture === undefined" (click)="chooseIcon(undefined)"><b>Aa</b></button>
			@for (icon of icons; track icon) {
				<button type="button" class="avatar-choice" [attr.aria-label]="'Desenho ' + icon" [attr.aria-pressed]="isIcon(current().picture, icon)" (click)="chooseIcon(icon)"><lx-icon [name]="icon" [size]="20" /></button>
			}
		</div>
		@if (editing()) {
			<lx-password-form (closed)="editing.set(false)" />
		} @else {
			<div class="row"><button type="button" class="btn" data-size="small" (click)="edit()"><lx-icon name="KeyRound" [size]="14" /> {{ secured() ? 'Trocar ou remover a senha' : 'Criar uma senha' }}</button></div>
		}
		@if (problem(); as message) {
			<p class="small" role="alert" style="color: var(--danger)">{{ message }}</p>
		}
		<p class="muted small">A conta fica só neste navegador. A senha é guardada embaralhada e serve contra curiosos: quem mexe nas ferramentas do navegador consegue passar por ela.</p>
	`,
})
export class AccountCardView {
	readonly icons = AVATAR_ICONS
	readonly nameLimit = NAME_LIMIT
	readonly current = fromReactive(account)
	readonly secured = fromReactive(hasPassword)
	readonly problem = fromReactive(accountProblem)
	readonly editing = signal(false)
	readonly chooseIcon = chooseAvatarIcon
	readonly isIcon = isAvatarIcon

	rename(field: HTMLInputElement): void {
		renameAccount(field.value)
		field.value = account().name
	}

	receive(picker: HTMLInputElement): void {
		const file = picker.files?.[0]
		if (file !== undefined) void chooseAvatarImage(file)
		picker.value = ''
	}

	openCamera(): void {
		openAppById('camera')
	}

	edit(): void {
		accountProblem.set(undefined)
		this.editing.set(true)
	}
}
