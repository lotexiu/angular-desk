import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Slider, Switch } from '@lotexiu/typescript'
import { POWER_ACTIONS } from '@lotexiu/atlas/shell/system-actions'
import { keepAwake, lockAfterRest, REST_MINUTES, rest, restMinutes } from '@lotexiu/atlas/system/idle'
import { askOnOpen } from '@lotexiu/atlas/system/phase'
import { nightLight, nightWarmth, SCREEN_LIMITS, screenBrightness } from '@lotexiu/atlas/system/screen'
import { SliderView, SwitchView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import { SettingView } from './setting'

const percent = (value: number) => `${Math.round(value * 100)}%`

@Component({
	selector: 'lx-energy-card',
	imports: [SettingView, SliderView, SwitchView, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'card' },
	template: `
		<h3>Tela e energia</h3>
		<lx-setting label="Brilho"><lx-slider [control]="brightness" label="Brilho da tela" /></lx-setting>
		<lx-setting label="Luz noturna"><lx-switch [control]="night" label="Luz noturna" /></lx-setting>
		<lx-setting label="Calor da luz"><lx-slider [control]="warmth" label="Calor da luz noturna" /></lx-setting>
		<lx-setting label="Descanso de tela"><lx-slider [control]="minutes" label="Minutos até o descanso de tela" /></lx-setting>
		<lx-setting label="Pedir senha ao voltar"><lx-switch [control]="locks" label="Pedir senha ao voltar do descanso" /></lx-setting>
		<lx-setting label="Manter a tela acesa"><lx-switch [control]="awake" label="Manter a tela acesa" /></lx-setting>
		<lx-setting label="Tela de entrada ao abrir"><lx-switch [control]="asks" label="Tela de entrada ao abrir" /></lx-setting>
		<div class="row" style="gap: 6px">
			<button type="button" class="btn" data-size="small" (click)="rest()">Ver o descanso</button>
			@for (action of actions; track action.id) {
				<button type="button" class="btn" data-size="small" (click)="action.run()"><lx-icon [name]="action.icon" [size]="14" /> {{ action.title }}</button>
			}
		</div>
	`,
})
export class EnergyCardView {
	readonly actions = POWER_ACTIONS
	readonly rest = rest
	readonly minutes = new Slider({ min: REST_MINUTES.MINIMUM, max: REST_MINUTES.MAXIMUM, step: 1, value: restMinutes, format: (value) => (value === 0 ? 'nunca' : `${value} min`) })
	readonly brightness = new Slider({ min: SCREEN_LIMITS.BRIGHTNESS, max: 1, step: 0.05, value: screenBrightness, format: percent })
	readonly warmth = new Slider({ min: SCREEN_LIMITS.WARMTH, max: 1, step: 0.05, value: nightWarmth, format: percent })
	readonly night = new Switch({ value: nightLight })
	readonly awake = new Switch({ value: keepAwake })
	readonly locks = new Switch({ value: lockAfterRest })
	readonly asks = new Switch({ value: askOnOpen })
}
