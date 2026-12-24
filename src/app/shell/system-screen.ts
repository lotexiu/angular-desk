import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, effect, ElementRef, input, signal, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { FocusUtils } from '@lotexiu/dom'
import { now } from '@lotexiu/atlas/core/clock'
import { unreadNotifications } from '@lotexiu/atlas/core/notifications'
import { account, hasPassword } from '@lotexiu/atlas/system/account'
import { hintIsVisible, loginBusy, loginProblem, loginStage, loginText, openLoginForm, openRecovery, submitLogin, submitRecovery } from '@lotexiu/atlas/system/login'
import { systemPhase } from '@lotexiu/atlas/system/phase'
import { powerMessage, restart, shutDown, suspend, wake } from '@lotexiu/atlas/system/power'
import { AvatarView } from '../ui/avatar'
import { LxAutofocus } from '../ui/bindings'
import { IconView } from '../ui/icon'
import { PasswordFieldView } from '../ui/password-field'

const timeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const dateFormat = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

@Component({
	selector: 'lx-clock-face',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `<div class="login-clock"><strong>{{ time() }}</strong><span>{{ date() }}</span></div>`,
})
export class ClockFaceView {
	readonly current = fromReactive(now)
	readonly time = computed(() => timeFormat.format(this.current()))
	readonly date = computed(() => dateFormat.format(this.current()))
}

@Component({
	selector: 'lx-sign-in-form',
	imports: [IconView, PasswordFieldView, LxAutofocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		@if (secured()) {
			<form class="login-form" [attr.data-problem]="problem() === undefined ? null : ''" (submit)="submit($event)">
				<lx-password-field label="Senha" autoComplete="current-password" [focused]="true" [value]="text()" (valueChange)="typed($event)">
					<button type="submit" class="window-button" aria-label="Entrar" [disabled]="busy()"><lx-icon name="ArrowRight" /></button>
				</lx-password-field>
				<p class="login-problem" role="alert">{{ problem() }}@if (hintIsShown()) { Dica: {{ current().hint }} }</p>
				<button type="button" class="login-link" (click)="openRecovery()">Esqueci a senha</button>
			</form>
		} @else {
			<form class="login-form" (submit)="submit($event)"><button lxAutofocus type="submit" class="btn" data-kind="primary"><lx-icon name="LogIn" /> Entrar</button></form>
		}
	`,
})
export class SignInFormView {
	readonly current = fromReactive(account)
	readonly secured = fromReactive(hasPassword)
	readonly text = fromReactive(loginText)
	readonly problem = fromReactive(loginProblem)
	readonly busy = fromReactive(loginBusy)
	readonly hintIsShown = fromReactive(hintIsVisible)
	readonly openRecovery = openRecovery

	typed(text: string): void {
		loginText.set(text)
		loginProblem.set(undefined)
	}

	submit(event: Event): void {
		event.preventDefault()
		void submitLogin()
	}
}

@Component({
	selector: 'lx-recovery-form',
	imports: [PasswordFieldView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<form class="login-form" (submit)="submit($event)">
			@if (current().hint !== '') {
				<p class="login-note">Sua dica: <strong>{{ current().hint }}</strong></p>
			}
			<p class="login-note">Esta conta só existe neste navegador, então você mesmo troca a senha. Seus arquivos continuam aqui. Deixe em branco para entrar sem senha.</p>
			<lx-password-field label="Senha nova" autoComplete="new-password" [focused]="true" [value]="text()" (valueChange)="typed($event)" />
			@if (text() !== '') {
				<input class="field" aria-label="Dica" placeholder="Dica para lembrar (opcional)" [value]="hint()" (input)="hint.set($any($event.target).value)" />
			}
			<p class="login-problem" role="alert">{{ problem() }}</p>
			<button type="submit" class="btn" data-kind="primary" [disabled]="busy()">{{ text() === '' ? 'Entrar sem senha' : 'Trocar a senha e entrar' }}</button>
			<button type="button" class="login-link" (click)="back()">Voltar</button>
		</form>
	`,
})
export class RecoveryFormView {
	readonly current = fromReactive(account)
	readonly text = fromReactive(loginText)
	readonly problem = fromReactive(loginProblem)
	readonly busy = fromReactive(loginBusy)
	readonly hint = signal('')
	readonly back = openLoginForm

	typed(text: string): void {
		loginText.set(text)
	}

	submit(event: Event): void {
		event.preventDefault()
		void submitRecovery(this.hint())
	}
}

@Component({
	selector: 'lx-login-screen',
	imports: [ClockFaceView, AvatarView, IconView, SignInFormView, RecoveryFormView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div #panel class="login-screen" [attr.data-stage]="stage()" role="dialog" aria-modal="true" aria-label="Tela de entrada" tabindex="-1" (click)="openFromCover()">
			<div class="login-center">
				<lx-clock-face />
				@if (stage() === 'cover') {
					@if (unread() > 0) {
						<span class="login-notices"><lx-icon name="Bell" [size]="15" /> {{ unread() === 1 ? '1 notificação nova' : unread() + ' notificações novas' }}</span>
					}
				} @else {
					<div class="login-person">
						<lx-avatar />
						<strong>{{ current().name }}</strong>
						@if (stage() === 'form') {
							<lx-sign-in-form />
						} @else {
							<lx-recovery-form />
						}
					</div>
				}
			</div>
			@if (stage() === 'cover') {
				<div class="login-invite"><lx-icon name="ChevronUp" [size]="20" /> Clique ou aperte uma tecla para entrar</div>
			}
			<div class="login-actions">
				<button type="button" class="btn" data-icon aria-label="Suspender" title="Suspender" (click)="suspend()"><lx-icon name="Moon" /></button>
				<button type="button" class="btn" data-icon aria-label="Reiniciar" title="Reiniciar" (click)="restart()"><lx-icon name="RotateCw" /></button>
				<button type="button" class="btn" data-icon aria-label="Desligar" title="Desligar" (click)="shutDown()"><lx-icon name="Power" /></button>
			</div>
		</div>
	`,
})
export class LoginScreenView {
	readonly stage = fromReactive(loginStage)
	readonly unread = fromReactive(unreadNotifications)
	readonly current = fromReactive(account)
	readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel')
	readonly suspend = suspend
	readonly restart = restart
	readonly shutDown = shutDown

	constructor() {
		afterRenderEffect((onCleanup) => onCleanup(FocusUtils.trap(this.panel().nativeElement)))
	}

	openFromCover(): void {
		if (this.stage() === 'cover') openLoginForm()
	}
}

@Component({
	selector: 'lx-power-screen',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		@if (dark()) {
			<div class="power-screen" [attr.data-phase]="phase()">
				<button #button type="button" class="power-button" [attr.aria-label]="phase() === 'off' ? 'Ligar' : 'Acordar'" (click)="wake()"><lx-icon name="Power" [size]="30" /></button>
				<small>{{ phase() === 'off' ? 'Desligado. Aperte o botão ou uma tecla para ligar.' : 'Suspenso. Aperte uma tecla para voltar.' }}</small>
			</div>
		} @else {
			<div class="power-screen" [attr.data-phase]="phase()" role="status">
				<span class="power-logo"><lx-icon name="LayoutGrid" [size]="40" /></span>
				<span class="power-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
				<p>{{ message() }}…</p>
			</div>
		}
	`,
})
export class PowerScreenView {
	readonly phase = input.required<string>()
	readonly dark = computed(() => this.phase() === 'off' || this.phase() === 'suspended')
	readonly message = fromReactive(powerMessage)
	readonly button = viewChild<ElementRef<HTMLButtonElement>>('button')
	readonly wake = wake

	constructor() {
		effect(() => this.button()?.nativeElement.focus())
	}
}

@Component({
	selector: 'lx-system-screen',
	imports: [LoginScreenView, PowerScreenView, ClockFaceView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@switch (phase()) {
			@case ('desktop') {}
			@case ('login') { <lx-login-screen /> }
			@case ('locked') { <lx-login-screen /> }
			@case ('resting') { <div class="rest-screen" role="img" aria-label="Descanso de tela"><div><div><lx-clock-face /></div></div></div> }
			@default { <lx-power-screen [phase]="phase()" /> }
		}
	`,
})
export class SystemScreenView {
	readonly phase = fromReactive(systemPhase)
}
