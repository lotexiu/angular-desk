import { ChangeDetectionStrategy, Component, effect, ElementRef, signal, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { signal as reactiveSignal, Tabs } from '@lotexiu/typescript'
import { EqualizerEngine } from '../../../atlas/apps/equalizador/engine'
import { activeBands } from '../../../atlas/apps/equalizador/filters'
import { DEFAULT_VOLUME, SPECTRUM_RATES } from '../../../atlas/apps/equalizador/limits'
import type { TRecipe } from '../../../atlas/apps/equalizador/presets'
import { applyBands, equalizerBands, equalizerComparison, equalizerEnabled, equalizerPreamp, hearingComparison } from '../../../atlas/apps/equalizador/state'
import { TabsView } from '../../ui/navigation-controls'
import { EqualizerGuideView, ResponseGraphView, SpectrumView } from './graphs'
import { BandBarView, BandPanelView, ComparePanelView, GeneralPanelView, SourceBarView } from './panels'
import { EqualizerSources } from './sources'

@Component({
	selector: 'lx-equalizer-lab',
	host: { style: 'display: contents' },
	imports: [BandBarView, BandPanelView, ComparePanelView, EqualizerGuideView, GeneralPanelView, ResponseGraphView, SourceBarView, SpectrumView, TabsView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #screen class="equalizer">
			<lx-tabs [control]="sections" label="Seções do equalizador">
				<ng-template let-section>
					@if (section === 'guide') {
						<div class="equalizer-guide">
							<lx-equalizer-guide (apply)="applyRecipe($event)" />
						</div>
					} @else {
						<div class="equalizer-studio">
							<lx-source-bar [sources]="sources" [spectrumShown]="spectrumShown" [spectrumRate]="spectrumRate" [screen]="screenElement" [report]="report" [message]="message()" />
							<div class="equalizer-main">
								<div class="equalizer-graphs">
									@if (showSpectrum()) {
										<div class="card equalizer-graph">
											<p class="equalizer-legend">
												<span style="color: var(--accent)">━ processado</span>
												<span class="muted">━ original</span>
												<span class="muted">espectro do que está tocando</span>
											</p>
											<div class="equalizer-plot">
												<lx-spectrum [engine]="engine" [playing]="sources.source() !== null" [framesPerSecond]="framesPerSecond()" />
											</div>
										</div>
									}
									<div class="card equalizer-graph equalizer-curve">
										<p class="equalizer-legend">
											<span style="color: var(--success)">━ original</span>
											<span style="color: var(--accent)">━ com todas as bandas</span>
											<span class="muted">┅ só a selecionada</span>
										</p>
										<lx-response-graph />
										<lx-compare-panel [report]="report" />
									</div>
								</div>
								<div class="equalizer-side">
									<lx-band-panel />
									<lx-general-panel [volume]="volumeValue" [report]="report" />
								</div>
							</div>
							<lx-band-bar [report]="report" />
						</div>
					}
				</ng-template>
			</lx-tabs>
		</div>
	`,
})
export class EqualizerLabView {
	readonly engine = new EqualizerEngine()
	readonly volumeValue = reactiveSignal(DEFAULT_VOLUME)
	readonly spectrumShown = reactiveSignal(true)
	readonly spectrumRate = reactiveSignal<string | undefined>(String(SPECTRUM_RATES[0]))
	readonly sections = new Tabs<unknown, string>({
		items: [
			{ value: 'studio', label: 'Estúdio' },
			{ value: 'guide', label: 'Guia e receitas' },
		],
	})
	readonly screen = viewChild.required<ElementRef<HTMLDivElement>>('screen')
	readonly message = signal('Escolha uma fonte de som.')
	readonly report = (text: string): void => this.message.set(text)
	readonly screenElement = (): HTMLElement | null => this.screen().nativeElement
	readonly sources = new EqualizerSources(this.engine, this.report)
	readonly bands = fromReactive(equalizerBands)
	readonly preamp = fromReactive(equalizerPreamp)
	readonly enabled = fromReactive(equalizerEnabled)
	readonly comparison = fromReactive(equalizerComparison)
	readonly hearing = fromReactive(hearingComparison)
	readonly volume = fromReactive(this.volumeValue)
	readonly showSpectrum = fromReactive(this.spectrumShown)
	readonly rate = fromReactive(this.spectrumRate)
	readonly monitor = fromReactive(this.sources.monitor)

	constructor() {
		effect((onCleanup) => {
			this.engine.open()
			onCleanup(() => this.engine.dispose())
		})
		effect(() => {
			const comparison = this.comparison()
			const heard = this.hearing() && comparison !== undefined ? comparison : { bands: this.bands(), preamp: this.preamp() }
			const enabled = this.enabled()
			this.engine.apply({ bands: enabled ? activeBands(heard.bands) : [], preamp: enabled ? heard.preamp : 0, volume: this.volume() })
		})
		effect(() => {
			this.sources.applyMonitor(this.monitor())
		})
	}

	framesPerSecond(): number {
		return Number(this.rate())
	}

	applyRecipe(recipe: TRecipe): void {
		applyBands(recipe.bands)
		this.report(`Receita aplicada: ${recipe.name}.`)
		this.sections.choose('studio')
	}
}
