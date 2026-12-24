import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject } from '@angular/core'
import { RadioGroup, Slider, Switch, writable } from '@lotexiu/typescript'
import { doNotDisturb, notify } from '@lotexiu/atlas/core/notifications'
import { CURSOR_CHOICES, cursorChoice, PANEL_ALIGNMENTS, PANEL_POSITIONS, PANEL_SIZE, panelAlignment, panelAutoHide, panelFitContent, panelFloating, panelFrameRate, panelLabels, panelPosition, panelSize } from '@lotexiu/atlas/core/panel'
import { alignShortcuts, ICON_FLOWS, ICON_SIZE_KEYS, restoreDefaultShortcuts, shortcutFlow, shortcutIconSize, shortcutSnap } from '@lotexiu/atlas/core/shortcuts'
import type { TIconFlow, TIconSize } from '@lotexiu/atlas/core/shortcuts'
import { deskArea } from '@lotexiu/atlas/core/viewport'
import { revealSettingsTarget } from '@lotexiu/atlas/shell/actions'
import { reopenWindows } from '@lotexiu/atlas/shell/session'
import { soundsEnabled } from '@lotexiu/atlas/core/sounds'
import { RadioGroupView, SliderView, SwitchView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import { PageHeaderView } from '../../ui/page-header'
import { AccountCardView } from './account-card'
import { BackdropCardView } from './backdrop-card'
import { EnergyCardView } from './energy-card'
import { ResetCardView } from './reset-card'
import { SettingView } from './setting'

const LABELS: Readonly<Record<string, string>> = {
	bottom: 'Embaixo',
	top: 'Em cima',
	left: 'Esquerda',
	right: 'Direita',
	start: 'Início',
	center: 'Centro',
	default: 'Do sistema',
	neon: 'Neon',
	pixel: 'Pixel',
	large: 'Grande',
	small: 'Pequeno',
	medium: 'Médio',
	columns: 'Em colunas',
	rows: 'Em linhas',
}

const labelOf = (key: string) => LABELS[key]

@Component({
	selector: 'lx-settings-lab',
	imports: [PageHeaderView, AccountCardView, EnergyCardView, BackdropCardView, ResetCardView, SettingView, RadioGroupView, SliderView, SwitchView, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<lx-page-header title="Configurações" summary="Cada opção é um signal guardado no navegador; os controles headless escrevem direto nele e a mesa reage." />
			<div class="settings-columns">
			<lx-account-card />
			<lx-energy-card />
			<lx-backdrop-card />
			<div class="card" data-settings="panel">
				<h3>Painel</h3>
				<lx-setting label="Posição"><lx-radio-group [control]="position" /></lx-setting>
				<lx-setting label="Alinhamento"><lx-radio-group [control]="alignment" /></lx-setting>
				<lx-setting label="Altura ou largura"><lx-slider [control]="size" label="Altura ou largura do painel" /></lx-setting>
				<lx-setting label="Flutuante"><lx-switch [control]="floating" label="Painel flutuante" /></lx-setting>
				<lx-setting label="Largura só do conteúdo"><lx-switch [control]="fitContent" label="Largura só do conteúdo" /></lx-setting>
				<lx-setting label="Ocultar automaticamente"><lx-switch [control]="autoHide" label="Ocultar automaticamente" /></lx-setting>
				<lx-setting label="Nome nas tarefas"><lx-switch [control]="labels" label="Nome nas tarefas" /></lx-setting>
				<lx-setting label="Mostrar fps"><lx-switch [control]="frameRate" label="Mostrar fps" /></lx-setting>
			</div>
			<div class="card">
				<h3>Área de trabalho</h3>
				<lx-setting label="Tamanho dos ícones"><lx-radio-group [control]="iconSize" /></lx-setting>
				<lx-setting label="Organizar"><lx-radio-group [control]="iconFlow" /></lx-setting>
				<lx-setting label="Alinhar à grade"><lx-switch [control]="snap" label="Alinhar à grade" /></lx-setting>
				<p class="muted small">Nos atalhos: setas mudam a seleção (Shift soma), Enter abre, Delete remove, F2 renomeia, Ctrl+A seleciona todos e Esc limpa.</p>
				<div class="row"><button type="button" class="btn" (click)="alignNow()">Alinhar agora</button></div>
			</div>
			<div class="card">
				<h3>Cursor</h3>
				<lx-radio-group [control]="cursor" />
			</div>
			<div class="card">
				<h3>Sons e notificações</h3>
				<lx-setting label="Sons do sistema"><lx-switch [control]="sounds" label="Sons do sistema" /></lx-setting>
				<lx-setting label="Não perturbe"><lx-switch [control]="silence" label="Não perturbe" /></lx-setting>
				<div class="row">
					<button type="button" class="btn" (click)="testNotification()"><lx-icon name="Bell" /> Testar notificação</button>
				</div>
			</div>
			<div class="card">
				<h3>Sessão</h3>
				<lx-setting label="Reabrir janelas"><lx-switch [control]="reopen" label="Reabrir as janelas ao voltar" /></lx-setting>
				<p class="muted small">Guarda posição, tamanho e área das janelas; o conteúdo delas não.</p>
				<div class="row">
					<button type="button" class="btn" (click)="restoreShortcuts()">Restaurar atalhos padrão</button>
				</div>
			</div>
			<lx-reset-card />
			</div>
		</div>
	`,
})
export class SettingsLabView {
	readonly position = new RadioGroup<string, string>({ items: PANEL_POSITIONS, label: labelOf, value: panelPosition })
	readonly alignment = new RadioGroup<string, string>({ items: PANEL_ALIGNMENTS, label: labelOf, value: panelAlignment })
	readonly cursor = new RadioGroup<string, string>({ items: CURSOR_CHOICES, label: labelOf, value: cursorChoice })
	readonly size = new Slider({ min: PANEL_SIZE.MINIMUM, max: PANEL_SIZE.MAXIMUM, step: 2, value: panelSize, format: (value) => `${value}px` })
	readonly floating = new Switch({ value: panelFloating })
	readonly fitContent = new Switch({ value: panelFitContent })
	readonly autoHide = new Switch({ value: panelAutoHide })
	readonly labels = new Switch({ value: panelLabels })
	readonly frameRate = new Switch({ value: panelFrameRate })
	readonly sounds = new Switch({ value: soundsEnabled })
	readonly silence = new Switch({ value: doNotDisturb })
	readonly iconSize = new RadioGroup<string, string>({ items: ICON_SIZE_KEYS, label: labelOf, value: writable<string | undefined>(() => shortcutIconSize(), (value) => shortcutIconSize.set(value as TIconSize)) })
	readonly iconFlow = new RadioGroup<string, string>({ items: ICON_FLOWS, label: labelOf, value: writable<string | undefined>(() => shortcutFlow(), (value) => shortcutFlow.set(value as TIconFlow)) })
	readonly reopen = new Switch({ value: reopenWindows })
	readonly snap = new Switch({ value: shortcutSnap })

	constructor() {
		const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
		const destroyed = inject(DestroyRef)
		afterNextRender(() => destroyed.onDestroy(revealSettingsTarget(page)))
	}

	alignNow(): void {
		alignShortcuts(deskArea())
	}

	testNotification(): void {
		notify('Teste', 'É assim que uma notificação aparece.')
	}

	restoreShortcuts(): void {
		restoreDefaultShortcuts()
	}
}
