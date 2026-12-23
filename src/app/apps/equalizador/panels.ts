import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, input, output, viewChild } from '@angular/core'
import { fromReactive, LxPart } from '@lotexiu/angular'
import { AnalogBandUtils, computed as reactiveComputed, Disclosure, NumberField, Select, signal as reactiveSignal, Slider, Switch, writable } from '@lotexiu/typescript'
import type { TNumberFieldOptions, TWritable } from '@lotexiu/typescript'
import { FileUtils } from '@lotexiu/dom'
import { activeBands, headroomFor, peakOf } from '@lotexiu/atlas/apps/equalizador/filters'
import { readCurve, readEasyEffects, writeEasyEffects, writeEqualizerApo } from '@lotexiu/atlas/apps/equalizador/formats'
import { regionOf, TYPE_GUIDE } from '@lotexiu/atlas/apps/equalizador/guide-texts'
import { BAND_KIND_KEYS, BAND_KINDS, hasGain, hasSlope, usesControl } from '@lotexiu/atlas/apps/equalizador/kinds'
import { LIMITS, SPECTRUM_RATES } from '@lotexiu/atlas/apps/equalizador/limits'
import { PRESETS } from '@lotexiu/atlas/apps/equalizador/presets'
import { addBand, applySetting, bandCount, currentSetting, distributeBands, equalizerBands, equalizerComparison, equalizerEnabled, equalizerPreamp, equalizerProfile, equalizerSelected, equalizerUndo, flattenGains, formatFrequency, frequencyOfPitch, hearingComparison, measurementCurve, originalShown, removeBand, resetBand, selectBand, selectedFrequency, selectedGain, selectedKey, selectedLineShown, selectedPitch, selectedPreset, selectedQuality, selectedSlope, selectedType, selectedWidth, targetCurve, undoSetting, updateBand } from '@lotexiu/atlas/apps/equalizador/state'
import type { TBand, TComparison, TCurvePoint } from '@lotexiu/atlas/apps/equalizador/types'
import { SelectView } from '../../ui/choice-controls'
import { NumberInputView, SliderView, SwitchView } from '../../ui/controls'
import { linearSteps, semitoneSteps, shortNumber } from '@lotexiu/atlas/apps/equalizador/steps'
import { IconView } from '../../ui/icon'
import type { EqualizerSources } from './sources'

@Component({
	selector: 'lx-number-field',
	imports: [NumberInputView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="equalizer-number">
			<lx-number-input [control]="control()" [label]="label()" />
		</div>
	`,
})
export class EqualizerNumberView {
	readonly label = input.required<string>()
	readonly options = input.required<TNumberFieldOptions>()
	readonly control = computed(() => new NumberField({ format: shortNumber, ...this.options() }))
}

@Component({
	selector: 'lx-general-panel',
	host: { style: 'display: contents' },
	imports: [EqualizerNumberView, SliderView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="card">
			<div class="row equalizer-line" data-typed title="Volume antes dos filtros">
				<span class="small equalizer-label">Entrada</span>
				<div class="grow"><lx-slider [control]="preampSlider" label="Entrada" /></div>
				<lx-number-field label="Entrada em dB" [options]="preampField" />
			</div>
			<div class="row equalizer-line">
				<span class="small equalizer-label">Volume</span>
				<div class="grow"><lx-slider [control]="volumeSlider()" label="Volume" /></div>
			</div>
			<div class="row">
				<button type="button" class="btn" data-size="small" (click)="avoidClipping()">Evitar estouro</button>
				<span class="badge" role="status" [attr.data-tone]="peak() > 0.05 ? 'danger' : 'success'">{{ peakText() }}</span>
			</div>
		</div>
	`,
})
export class GeneralPanelView {
	readonly volume = input.required<TWritable<number>>()
	readonly report = input.required<(message: string) => void>()
	readonly bands = fromReactive(equalizerBands)
	readonly preamp = fromReactive(equalizerPreamp)
	readonly preampField: TNumberFieldOptions = { value: equalizerPreamp, min: LIMITS.preamp.minimum, max: LIMITS.preamp.maximum, stepper: linearSteps(0.5, 1) }
	readonly preampSlider = new Slider({ min: LIMITS.preamp.minimum, max: LIMITS.preamp.maximum, step: 0.5, value: equalizerPreamp, format: (value) => `${value} dB` })
	readonly volumeSlider = computed(() => new Slider({ min: 0, max: 1, step: 0.01, value: this.volume(), format: (value) => `${Math.round(value * 100)}%` }))
	readonly peak = computed(() => peakOf(activeBands(this.bands()), this.preamp()))
	readonly peakText = computed(() => (this.peak() > 0.05 ? `pico +${this.peak().toFixed(1)} dB: estoura` : `pico ${Math.min(this.peak(), 0).toFixed(1)} dB: ok`))

	avoidClipping(): void {
		const next = headroomFor(activeBands(this.bands()))
		equalizerPreamp.set(next)
		this.report()(`Entrada ajustada para ${next} dB.`)
	}
}

@Component({
	selector: 'lx-source-bar',
	host: { style: 'display: contents' },
	imports: [IconView, SelectView, SwitchView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="card">
			<div class="row equalizer-tools">
				@for (choice of choices; track choice.key) {
					<button type="button" class="btn" data-size="small" [attr.data-kind]="sources().source() === choice.key ? 'primary' : null" (click)="choose(choice.key)">
						<lx-icon [name]="choice.icon" [size]="16" /> {{ choice.label }}
					</button>
				}
				<button type="button" class="btn" data-size="small" (click)="sources().stop()" [disabled]="sources().source() === null"><lx-icon name="Square" [size]="16" /> Parar</button>
				<button type="button" class="btn" data-size="small" (click)="toggleScreen()"><lx-icon name="Maximize" [size]="16" /> Tela cheia</button>
				@if (comparison(); as other) {
					<button type="button" class="btn" data-size="small" [attr.aria-pressed]="hearing()" [attr.data-kind]="hearing() ? 'primary' : null" (click)="toggleHearing()">
						<lx-icon name="AudioLines" [size]="16" /> {{ hearing() ? 'Ouvindo: ' + other.name : 'Ouvindo: o seu' }}
					</button>
				}
				<span class="small">EQ</span>
				<lx-switch [control]="power" label="Equalizador ligado" />
				<span class="small">Espectro</span>
				<lx-switch [control]="spectrum()" label="Espectro ligado" />
				<div class="equalizer-short"><lx-select [control]="rate()" label="Atualização do espectro" /></div>
				@if (sources().source() === 'microphone') {
					<span class="small">Ouvir retorno</span>
					<lx-switch [control]="monitor()" label="Ouvir retorno do microfone" />
					<div class="equalizer-wide"><lx-select [control]="sources().microphoneSelect" label="Microfone" /></div>
				}
				@if (sources().canChooseOutput) {
					<div class="equalizer-wide"><lx-select [control]="sources().outputSelect" label="Saída de áudio" /></div>
					<button type="button" class="btn" data-size="small" data-icon aria-label="Listar saídas de áudio" title="Listar saídas de áudio" (click)="sources().revealOutputs()"><lx-icon name="RefreshCw" [size]="14" /></button>
				}
				<p class="muted small equalizer-message" role="status" [title]="message()">{{ message() }}</p>
			</div>
		</div>
	`,
})
export class SourceBarView {
	readonly sources = input.required<EqualizerSources>()
	readonly spectrumShown = input.required<TWritable<boolean>>()
	readonly spectrumRate = input.required<TWritable<string | undefined>>()
	readonly screen = input.required<() => HTMLElement | null>()
	readonly report = input.required<(message: string) => void>()
	readonly message = input.required<string>()
	readonly power = new Switch({ value: equalizerEnabled })
	readonly spectrum = computed(() => new Switch({ value: this.spectrumShown() }))
	readonly monitor = computed(() => new Switch({ value: this.sources().monitor }))
	readonly rate = computed(() => new Select<unknown, string>({ items: SPECTRUM_RATES.map((value) => ({ value: String(value), label: `${value} fps` })), value: this.spectrumRate() }))
	readonly comparison = fromReactive(equalizerComparison)
	readonly hearing = fromReactive(hearingComparison)
	readonly choices = [
		{ key: 'demo', label: 'Demonstração', icon: 'Music' },
		{ key: 'file', label: 'Arquivo', icon: 'FileAudio' },
		{ key: 'microphone', label: 'Microfone', icon: 'Mic' },
		{ key: 'tab', label: 'Outra aba', icon: 'MonitorSpeaker' },
	]

	choose(key: string): void {
		const sources = this.sources()
		const actions: Record<string, () => unknown> = { demo: sources.playDemo, file: sources.playFile, microphone: sources.listen, tab: sources.captureTab }
		void actions[key]()
	}

	toggleHearing(): void {
		hearingComparison.set(!this.hearing())
	}

	toggleScreen(): void {
		const change = document.fullscreenElement === null ? this.screen()()!.requestFullscreen() : document.exitFullscreen()
		change.catch(() => this.report()('Tela cheia não disponível aqui.'))
	}
}

@Component({
	selector: 'lx-band-panel',
	host: { style: 'display: contents' },
	imports: [IconView, EqualizerNumberView, SelectView, SliderView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="card">
			<div class="row equalizer-line">
				<button type="button" class="btn" data-icon aria-label="Banda anterior" (click)="step(-1)"><lx-icon name="ChevronLeft" [size]="16" /></button>
				<div class="grow"><lx-select [control]="chooser" label="Banda" /></div>
				<button type="button" class="btn" data-icon aria-label="Próxima banda" (click)="step(1)"><lx-icon name="ChevronRight" [size]="16" /></button>
			</div>
			<div class="row equalizer-line" [title]="guide().label + '. ' + guide().does + ' Lembra: ' + guide().reminds + ' Bom para: ' + guide().goodFor">
				<div class="grow"><lx-select [control]="type" label="Tipo de filtro" /></div>
				<div class="equalizer-short" [attr.data-off]="slopeUsed() ? null : ''" [inert]="!slopeUsed()"><lx-select [control]="slope" label="Slope" /></div>
			</div>
			<div class="row equalizer-line" data-typed [attr.data-off]="uses('frequency') ? null : ''" [inert]="!uses('frequency')">
				<span class="small equalizer-label">Freq.</span>
				<div class="grow"><lx-slider [control]="frequency" label="Frequência" /></div>
				<lx-number-field label="Frequência em Hz" [options]="frequencyField" />
			</div>
			<div class="row equalizer-line" data-typed [attr.data-off]="uses('gain') ? null : ''" [inert]="!uses('gain')">
				<span class="small equalizer-label">Ganho</span>
				<div class="grow"><lx-slider [control]="gain" label="Ganho" /></div>
				<lx-number-field label="Ganho em dB" [options]="gainField" />
			</div>
			<div class="row equalizer-line" data-typed [attr.data-off]="uses('quality') ? null : ''" [inert]="!uses('quality')">
				<span class="small equalizer-label">Q</span>
				<div class="grow"><lx-slider [control]="quality" label="Q" /></div>
				<lx-number-field label="Valor do Q" [options]="qualityField" />
			</div>
			<div class="row equalizer-line" data-typed [attr.data-off]="uses('width') ? null : ''" [inert]="!uses('width')">
				<span class="small equalizer-label">Width</span>
				<div class="grow"><lx-slider [control]="width" label="Width em oitavas" /></div>
				<lx-number-field label="Width em oitavas" [options]="widthField" />
			</div>
			<div class="row">
				<button type="button" class="btn" data-size="small" [attr.aria-pressed]="band().solo" [attr.data-kind]="band().solo ? 'primary' : null" (click)="change({ solo: !band().solo })">Solo</button>
				<button type="button" class="btn" data-size="small" [attr.aria-pressed]="band().mute" [attr.data-kind]="band().mute ? 'primary' : null" (click)="change({ mute: !band().mute })">Mute</button>
				<button type="button" class="btn" data-size="small" data-icon aria-label="Resetar a banda" title="Resetar a banda" (click)="reset()"><lx-icon name="RotateCcw" [size]="14" /></button>
				<button type="button" class="btn" data-size="small" data-icon aria-label="Remover a banda" title="Remover a banda" (click)="remove()" [disabled]="bands().length <= 1"><lx-icon name="Trash2" [size]="14" /></button>
				<button type="button" class="btn" data-size="small" (click)="add()" [disabled]="bands().length >= limits.bands"><lx-icon name="Plus" [size]="14" /> Banda</button>
			</div>
			<div class="equalizer-about">
				<p class="muted small"><b>{{ region().name }}</b> ({{ region().range }}). {{ region().description }}</p>
				<p class="muted small"><b>{{ guide().label }}.</b> {{ guide().does }}</p>
			</div>
		</div>
	`,
})
export class BandPanelView {
	readonly limits = LIMITS
	readonly bands = fromReactive(equalizerBands)
	readonly selected = fromReactive(equalizerSelected)
	readonly chooser = new Select<unknown, string>({ items: reactiveComputed(() => equalizerBands().map((band, index) => ({ value: String(index), label: `Banda ${index + 1} · ${formatFrequency(band.frequency)}` }))), value: selectedKey })
	readonly type = new Select<unknown, string>({ items: BAND_KIND_KEYS.map((value) => ({ value, label: BAND_KINDS[value].label })), value: selectedType })
	readonly slope = new Select<unknown, string>({ items: [1, 2, 3, 4].map((value) => ({ value: String(value), label: `Slope x${value}` })), value: selectedSlope })
	readonly frequency = new Slider({ min: 0, max: 1, step: 0.005, value: selectedPitch, format: (ratio) => formatFrequency(frequencyOfPitch(ratio)) })
	readonly gain = new Slider({ min: LIMITS.gain.minimum, max: LIMITS.gain.maximum, step: 0.5, value: selectedGain, format: (value) => `${value} dB` })
	readonly width = new Slider({ min: LIMITS.width.minimum, max: LIMITS.width.maximum, step: 0.1, value: selectedWidth, format: (value) => `${value} oit.` })
	readonly frequencyField: TNumberFieldOptions = { value: selectedFrequency, min: LIMITS.storedFrequency.minimum, max: LIMITS.storedFrequency.maximum, stepper: semitoneSteps }
	readonly gainField: TNumberFieldOptions = { value: selectedGain, min: LIMITS.gain.minimum, max: LIMITS.gain.maximum, stepper: linearSteps(0.1, 1) }
	readonly qualityField: TNumberFieldOptions = { value: selectedQuality, min: LIMITS.quality.minimum, max: LIMITS.quality.maximum, stepper: linearSteps(0.01, 0.1) }
	readonly widthField: TNumberFieldOptions = { value: selectedWidth, min: LIMITS.width.minimum, max: LIMITS.width.maximum, stepper: linearSteps(0.1, 1) }
	readonly quality = new Slider({ min: LIMITS.sliderQuality.minimum, max: LIMITS.sliderQuality.maximum, step: 0.1, value: selectedQuality, format: (value) => value.toFixed(2) })
	readonly band = computed(() => this.bands()[this.selected()])
	readonly region = computed(() => regionOf(this.band().frequency))
	readonly guide = computed(() => TYPE_GUIDE[this.band().type])
	readonly slopeUsed = computed(() => hasSlope(this.band().type))

	uses(control: 'frequency' | 'gain' | 'quality' | 'width'): boolean {
		return usesControl(this.band().type, control)
	}

	step(direction: number): void {
		selectBand(this.selected() + direction)
	}

	change(changes: Partial<TBand>): void {
		updateBand(this.selected(), changes)
	}

	reset(): void {
		resetBand(this.selected())
	}

	remove(): void {
		removeBand(this.selected())
	}

	add(): void {
		addBand(1000, 0)
	}
}

const FILE_NAMES = { output: 'headset', input: 'microfone' } as const

@Component({
	selector: 'lx-band-bar',
	host: { style: 'display: contents' },
	imports: [IconView, EqualizerNumberView, SelectView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="card equalizer-dock">
			<div class="row equalizer-tools">
				<span class="small">Bandas</span>
				<lx-number-field label="Quantidade de bandas" [options]="countField" />
				<button type="button" class="btn" data-size="small" title="Redistribui as frequências de 20 Hz a 20 kHz" (click)="distribute()">Distribuir</button>
				<button type="button" class="btn" data-size="small" (click)="flatten()">Zerar ganhos</button>
				<div class="equalizer-wide"><lx-select [control]="preset" label="Preset" placeholder="Personalizado" [opensUpward]="true" /></div>
				@if (previous() !== undefined) {
					<button type="button" class="btn" data-size="small" (click)="undo()"><lx-icon name="Undo2" [size]="14" /> Desfazer preset</button>
				}
				<button type="button" class="btn" data-size="small" (click)="load()"><lx-icon name="Upload" [size]="14" /> Carregar</button>
				<button type="button" class="btn" data-size="small" title="Baixar preset para o Easy Effects" (click)="savePreset()"><lx-icon name="Download" [size]="14" /> .json</button>
				<button type="button" class="btn" data-size="small" title="Reescreve as bandas só com filtros biquad (Bell, shelves, pass, notch); Ladder-pass vira dois shelves e a curva continua a mesma" (click)="convertToBiquad()"><lx-icon name="Shuffle" [size]="14" /> Converter</button>
				<button type="button" class="btn" data-size="small" title="Baixar o preset no modo APO (DR) do Easy Effects, só com filtros biquad" (click)="savePresetBiquad()"><lx-icon name="Download" [size]="14" /> Biquad</button>
				<button type="button" class="btn" data-size="small" title="Baixar no formato do Equalizer APO" (click)="saveApo()"><lx-icon name="Download" [size]="14" /> APO</button>
				<button type="button" class="btn" data-size="small" title="Copiar o preset" (click)="copy()"><lx-icon name="Copy" [size]="14" /> Copiar</button>
			</div>
			<div #strip class="equalizer-strip" role="toolbar" tabindex="-1" aria-label="Bandas" (keydown)="removeFromStrip($event)">
				@for (band of bands(); track $index; let index = $index) {
					<button
						type="button"
						class="btn equalizer-chip"
						[attr.data-kind]="index === selected() ? 'primary' : null"
						[attr.data-inactive]="isActive(band) ? null : ''"
						[attr.aria-pressed]="index === selected()"
						[title]="'Banda ' + (index + 1) + ' · ' + format(band.frequency) + ' · ' + regionName(band)"
						(click)="select(index)"
					>
						<b>{{ index + 1 }}</b>
						<span>{{ format(band.frequency) }}</span>
						<span>{{ summaryOf(band) }}</span>
					</button>
				}
			</div>
		</div>
	`,
})
export class BandBarView {
	readonly report = input.required<(message: string) => void>()
	readonly bands = fromReactive(equalizerBands)
	readonly selected = fromReactive(equalizerSelected)
	readonly previous = fromReactive(equalizerUndo)
	readonly preset = new Select<unknown, string>({ items: Object.entries(PRESETS).map(([value, { label }]) => ({ value, label })), value: selectedPreset })
	readonly strip = viewChild.required<ElementRef<HTMLDivElement>>('strip')
	readonly active = computed(() => activeBands(this.bands()))
	readonly countField: TNumberFieldOptions = { value: bandCount, min: 1, max: LIMITS.bands, step: 1 }
	readonly distribute = distributeBands
	readonly flatten = flattenGains
	readonly undo = undoSetting
	readonly select = selectBand
	readonly format = formatFrequency

	isActive(band: TBand): boolean {
		return this.active().includes(band)
	}

	regionName(band: TBand): string {
		return regionOf(band.frequency).name
	}

	summaryOf(band: TBand): string {
		return hasGain(band.type) ? `${band.gain > 0 ? '+' : ''}${band.gain} dB` : TYPE_GUIDE[band.type].label
	}

	async load(): Promise<void> {
		const file = await FileUtils.choose({ accept: '.json,application/json' })
		if (file === undefined) return
		try {
			const loaded = readEasyEffects(await file.text())
			applySetting(loaded)
			const warning = loaded.otherMode === 0 ? '' : ` Há ${loaded.otherMode} banda(s) em outro modo; aqui elas são tratadas como RLC (BT).`
			this.report()(`Preset ${file.name} carregado.${warning}`)
		} catch {
			this.report()('Não consegui ler esse arquivo. Use um preset .json do Easy Effects que tenha equalizador.')
		}
	}

	savePreset(): void {
		const profile = equalizerProfile()
		const name = `${FILE_NAMES[profile]}.json`
		FileUtils.download(name, writeEasyEffects(currentSetting(), profile), 'application/json')
		this.report()(`${name} baixado. Importe nos presets de ${profile === 'input' ? 'entrada' : 'saída'} do Easy Effects.`)
	}

	savePresetBiquad(): void {
		const profile = equalizerProfile()
		const name = `${FILE_NAMES[profile]}-biquad.json`
		FileUtils.download(name, writeEasyEffects(currentSetting(), profile, 'biquad'), 'application/json')
		this.report()(`${name} baixado no modo APO (DR) do Easy Effects, só com filtros biquad. Importe nos presets de ${profile === 'input' ? 'entrada' : 'saída'}.`)
	}

	convertToBiquad(): void {
		const { bands: converted, approximated } = AnalogBandUtils.toBiquad(this.bands())
		applySetting({ bands: converted, preamp: currentSetting().preamp })
		const warning = approximated === 0 ? ' A curva continua a mesma.' : ` ${approximated} banda(s) não têm equivalente exato em biquad (Bandpass, ou bordas além de 22 kHz) e ficaram aproximadas.`
		this.report()(`Convertido para filtros biquad: ${converted.length} banda(s).${warning}`)
	}

	saveApo(): void {
		const name = `${FILE_NAMES[equalizerProfile()]}-apo.txt`
		const { text, filters, skipped } = writeEqualizerApo(currentSetting())
		FileUtils.download(name, text)
		const skippedWarning = skipped === 0 ? '' : ` Ficaram de fora ${skipped} banda(s) de um tipo que não é convertido para APO; para elas use o .json.`
		const limitWarning = filters > LIMITS.bands ? ' Passou de 32 filtros, o limite do equalizador.' : ''
		this.report()(`${name} baixado. No Easy Effects, abra o Equalizador e use “Import APO”.${skippedWarning}${limitWarning}`)
	}

	copy(): void {
		navigator.clipboard.writeText(writeEasyEffects(currentSetting(), equalizerProfile())).then(
			() => this.report()('Preset copiado.'),
			() => this.report()('O navegador não deixou copiar. Use o botão “.json”.'),
		)
	}

	removeFromStrip(event: KeyboardEvent): void {
		if (event.key !== 'Delete' && event.key !== 'Backspace') return
		event.preventDefault()
		event.stopPropagation()
		removeBand(equalizerSelected())
		requestAnimationFrame(() => requestAnimationFrame(() => this.strip().nativeElement.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true })))
	}
}

const NONE = 'none'
const SNAPSHOT = 'snapshot'
const FILE = 'file'

@Component({
	selector: 'lx-compare-panel',
	host: { style: 'display: contents' },
	imports: [IconView, LxPart, SelectView, SwitchView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="equalizer-compare">
			<button type="button" [lxPart]="disclosure" partName="trigger" class="btn" data-size="small" (click)="disclosure.toggle()">
				Comparar <lx-icon name="ChevronDown" [size]="14" />
			</button>
			<div [lxPart]="disclosure" partName="content">
				@if (open()) {
					<div class="card equalizer-compare-panel">
						<div class="row">
							<span class="small">Linha original</span>
							<lx-switch [control]="original" label="Mostrar linha original" />
							<span class="small">Banda selecionada</span>
							<lx-switch [control]="selectedLine" label="Mostrar só a banda selecionada" />
							<div class="equalizer-wide"><lx-select [control]="other" label="Outro preset" /></div>
						</div>
						<div class="row">
							<button type="button" class="btn" data-size="small" (click)="loadMeasurement()">Carregar medição do fone…</button>
							<button type="button" class="btn" data-size="small" (click)="loadTarget()">Carregar curva alvo…</button>
							@if (measurement() !== undefined || target() !== undefined) {
								<button type="button" class="btn" data-size="small" (click)="clearCurves()">Remover medição e alvo</button>
							}
						</div>
						<p class="muted small">Medição e alvo: arquivo .txt ou .csv com frequência e dB em cada linha.</p>
					</div>
				}
			</div>
		</div>
	`,
})
export class ComparePanelView {
	readonly report = input.required<(message: string) => void>()
	readonly disclosure = new Disclosure()
	readonly open = fromReactive(this.disclosure.value)
	readonly measurement = fromReactive(measurementCurve)
	readonly target = fromReactive(targetCurve)
	readonly original = new Switch({ value: originalShown })
	readonly selectedLine = new Switch({ value: selectedLineShown })
	readonly chosen = reactiveSignal<string | undefined>(NONE)
	readonly other = new Select<unknown, string>({
		items: [{ value: NONE, label: 'Comparar com: nada' }, { value: SNAPSHOT, label: 'Foto da configuração atual' }, { value: FILE, label: 'Um arquivo .json…' }, ...Object.entries(PRESETS).map(([value, { label }]) => ({ value, label }))],
		value: writable<string | undefined>(
			() => this.chosen(),
			(key) => this.choose(key),
		),
	})

	compareWith(comparison: TComparison | undefined): void {
		equalizerComparison.set(comparison)
		if (comparison === undefined) hearingComparison.set(false)
	}

	async loadFile(): Promise<void> {
		const file = await FileUtils.choose({ accept: '.json,application/json' })
		if (file === undefined) return
		try {
			const { bands, preamp } = readEasyEffects(await file.text())
			this.compareWith({ name: file.name.replace(/\.json$/i, ''), bands, preamp })
			this.chosen.set(FILE)
			this.report()(`Comparando com ${file.name}. A linha tracejada curta é o outro preset.`)
		} catch {
			this.report()('Não consegui ler esse preset.')
		}
	}

	choose(key: string | undefined): void {
		if (key === undefined) return
		if (key === FILE) {
			void this.loadFile()
			return
		}
		this.chosen.set(key)
		if (key === NONE) this.compareWith(undefined)
		else if (key === SNAPSHOT) this.compareWith({ name: 'foto salva', ...currentSetting() })
		else this.compareWith({ name: PRESETS[key].label, bands: PRESETS[key].bands, preamp: headroomFor(PRESETS[key].bands) })
	}

	async loadCurve(apply: (curve: readonly TCurvePoint[]) => void, explanation: string): Promise<void> {
		const file = await FileUtils.choose({ accept: '.txt,.csv' })
		if (file === undefined) return
		try {
			apply(readCurve(await file.text()))
			this.report()(explanation)
		} catch {
			this.report()('Não consegui ler a curva. Use um .txt ou .csv com frequência e dB em cada linha.')
		}
	}

	loadMeasurement(): void {
		void this.loadCurve((curve) => measurementCurve.set(curve), 'Medição carregada: a linha original agora é o seu fone.')
	}

	loadTarget(): void {
		void this.loadCurve((curve) => targetCurve.set(curve), 'Alvo carregado: aproxime a linha do resultado da linha pontilhada.')
	}

	clearCurves(): void {
		measurementCurve.set(undefined)
		targetCurve.set(undefined)
	}
}
