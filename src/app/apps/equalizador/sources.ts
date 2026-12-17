import { signal as angularSignal } from '@angular/core'
import { Select, signal, writable } from '@lotexiu/typescript'
import type { Signal } from '@lotexiu/typescript'
import { FileUtils } from '@lotexiu/dom'
import { canChooseOutput } from '../../../atlas/apps/equalizador/engine'
import type { EqualizerEngine } from '../../../atlas/apps/equalizador/engine'
import { switchProfile } from '../../../atlas/apps/equalizador/state'

export type TSource = 'demo' | 'file' | 'microphone' | 'tab'

type TDevice = { readonly value: string; readonly label: string }

const RAW_AUDIO = { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
const SILENCED_TAB_AUDIO = { ...RAW_AUDIO, suppressLocalAudioPlayback: true }
const SMALL_VIDEO = { frameRate: { max: 1 }, width: { max: 320 } }
const ALIAS_OUTPUTS = ['default', 'communications']
const SYSTEM_OUTPUT: TDevice = { value: 'system', label: 'Saída padrão do sistema' }

const SOURCE_MESSAGES: Readonly<Record<TSource, string>> = {
	demo: 'Tocando um loop sintetizado no navegador.',
	file: 'Tocando o arquivo escolhido em repetição. Nada é enviado para fora do navegador.',
	microphone: 'Ouvindo o microfone, com configuração separada da música. O retorno fica mudo; ligue só com fone.',
	tab: 'Captando outra aba, com o som original dela silenciado enquanto a captura durar. Se ouvir dobrado, o seu navegador não permite silenciar: abaixe o volume da aba original.',
}

async function devicesOf(kind: MediaDeviceKind, fallback: string): Promise<TDevice[]> {
	const devices = await navigator.mediaDevices.enumerateDevices()
	return devices
		.filter((device) => device.kind === kind && device.deviceId !== '' && !(kind === 'audiooutput' && ALIAS_OUTPUTS.includes(device.deviceId)))
		.map((device, index) => ({
			value: device.deviceId,
			label: device.label === '' ? `${fallback} ${index + 1}` : device.label,
		}))
}

async function listOutputsInto(outputs: Signal<readonly TDevice[]>) {
	outputs.set([SYSTEM_OUTPUT, ...(await devicesOf('audiooutput', 'Saída'))])
}

export class EqualizerSources {
	readonly source = angularSignal<TSource | null>(null)
	readonly canChooseOutput = canChooseOutput
	readonly monitor = signal(false)
	readonly microphoneSelect: Select<unknown, string>
	readonly outputSelect: Select<unknown, string>

	private readonly microphones = signal<readonly TDevice[]>([])
	private readonly outputs = signal<readonly TDevice[]>([SYSTEM_OUTPUT])
	private readonly chosenMicrophone = signal<string | undefined>(undefined)
	private readonly chosenOutput = signal<string | undefined>(SYSTEM_OUTPUT.value)
	private attempt = 0

	constructor(
		private readonly engine: EqualizerEngine,
		private readonly report: (message: string) => void,
	) {
		this.microphoneSelect = new Select<unknown, string>({
			items: this.microphones,
			value: writable<string | undefined>(
				() => this.chosenMicrophone(),
				(deviceId) => {
					if (deviceId !== undefined && deviceId !== this.chosenMicrophone()) void this.listenTo(deviceId)
				},
			),
		})
		this.outputSelect = new Select<unknown, string>({
			items: this.outputs,
			value: writable<string | undefined>(
				() => this.chosenOutput(),
				(deviceId) => {
					if (deviceId === undefined) return
					this.chosenOutput.set(deviceId)
					this.engine.setOutputDevice(deviceId === SYSTEM_OUTPUT.value ? '' : deviceId).catch(() => this.report('Não consegui usar essa saída.'))
				},
			),
		})
		if (canChooseOutput) void listOutputsInto(this.outputs)
	}

	stop = () => {
		this.attempt++
		this.engine.stop()
		this.source.set(null)
		this.report('Captura encerrada.')
	}

	playDemo = () => this.start('demo', () => this.engine.playDemo())

	playFile = async () => {
		const file = await FileUtils.choose({ accept: 'audio/*' })
		if (file !== undefined) await this.start('file', () => this.engine.playFile(file))
	}

	captureTab = () =>
		this.start('tab', async () => {
			const capture = async () => {
				const stream = await navigator.mediaDevices.getDisplayMedia({
					video: SMALL_VIDEO,
					audio: SILENCED_TAB_AUDIO,
				})
				if (stream.getAudioTracks().length > 0) return stream
				stream.getTracks().forEach((track) => track.stop())
				throw new Error('A captura veio sem áudio. Escolha uma aba e marque a opção de compartilhar o áudio.')
			}
			return (await this.engine.listen(capture, true, this.stop)) !== undefined
		})

	listen = () => this.listenTo()

	revealOutputs = async () => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
			stream.getTracks().forEach((track) => track.stop())
			await listOutputsInto(this.outputs)
			this.report('Agora escolha a saída na lista.')
		} catch {
			this.report('Sem a permissão de áudio o navegador não mostra as saídas.')
		}
	}

	applyMonitor(audible: boolean) {
		if (this.source() === 'microphone') this.engine.setAudible(audible)
	}

	private async start(next: TSource, begin: () => Promise<boolean>) {
		const attempt = ++this.attempt
		this.source.set(null)
		try {
			const started = await begin()
			if (!started || attempt !== this.attempt) return
			switchProfile(next === 'microphone' ? 'input' : 'output')
			this.source.set(next)
			this.report(SOURCE_MESSAGES[next])
		} catch (error) {
			if (attempt !== this.attempt) return
			this.engine.stop()
			this.report(error instanceof Error ? error.message : 'Não foi possível abrir essa fonte de áudio.')
		}
	}

	private listenTo(deviceId?: string) {
		return this.start('microphone', async () => {
			this.monitor.set(false)
			const stream = await this.engine.listen(
				() =>
					navigator.mediaDevices.getUserMedia({
						audio: deviceId === undefined ? RAW_AUDIO : { ...RAW_AUDIO, deviceId: { exact: deviceId } },
					}),
				false,
				this.stop,
			)
			if (stream === undefined) return false
			this.microphones.set(await devicesOf('audioinput', 'Microfone'))
			this.chosenMicrophone.set(stream.getAudioTracks()[0].getSettings().deviceId)
			await listOutputsInto(this.outputs)
			return true
		})
	}
}
