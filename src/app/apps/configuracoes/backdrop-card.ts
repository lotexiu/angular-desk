import { ChangeDetectionStrategy, Component } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { createBackdropControls } from '@lotexiu/atlas/apps/configuracoes/backdrop-controls'
import { backdropSummary } from '@lotexiu/atlas/render/backdrop-pace'
import { RadioGroupView, SliderView, SwitchView } from '../../ui/controls'
import { SettingView } from './setting'

@Component({
	selector: 'lx-backdrop-card',
	imports: [SettingView, SliderView, SwitchView, RadioGroupView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'card', 'data-settings': 'backdrop' },
	template: `
		<h3>Fundo animado</h3>
		<lx-setting label="Limite de quadros"><lx-slider [control]="controls.frames" label="Limite de quadros por segundo do fundo" /></lx-setting>
		<lx-setting label="Resolução"><lx-slider [control]="controls.resolution" label="Resolução do fundo" /></lx-setting>
		<lx-setting label="Janela maximizada"><lx-radio-group [control]="controls.covered" label="Com uma janela maximizada" /></lx-setting>
		<lx-setting label="Navegador sem foco"><lx-radio-group [control]="controls.away" label="Com o navegador sem foco" /></lx-setting>
		<lx-setting label="Aliviar se travar"><lx-switch [control]="controls.adapts" label="Reduzir o fundo quando a mesa perde quadros" /></lx-setting>
		<lx-setting label="Som do fundo"><lx-switch [control]="controls.sound" label="Tocar o som do fundo" /></lx-setting>
		<lx-setting label="Volume do fundo"><lx-slider [control]="controls.volume" label="Volume do som do fundo" /></lx-setting>
		<p class="muted small">{{ summary() }}</p>
	`,
})
export class BackdropCardView {
	readonly controls = createBackdropControls()
	readonly summary = fromReactive(backdropSummary)
}
