import type { TBiquadType } from '@lotexiu/typescript'
import { fromAnalogQuality } from './formats'
import type { TBand } from './types'

const band = (type: TBiquadType, frequency: number, gain = 0, quality = 0.71, slope = 1): TBand => ({ type, frequency, gain, quality, slope, solo: false, mute: false })

const analog = (type: TBiquadType, frequency: number, gain: number, quality: number, slope = 1): TBand => band(type, frequency, gain, Math.round(fromAnalogQuality(type, quality, gain, slope) * 100) / 100, slope)

const peak = (frequency: number, gain: number) => band('peaking', frequency, gain, 1.4)

const OCTAVES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]

const graphic = (gains: readonly number[]): readonly TBand[] => OCTAVES.map((frequency, index) => peak(frequency, gains[index]))

const RADIO = [analog('highpass', 350, 0, 0.4, 2), analog('lowpass', 3200, 0, 0.4, 2)]
const HEADSET = [analog('highpass', 60, 0, 0.4), analog('peaking', 280, -3, 1), analog('peaking', 3000, 2, 1), analog('peaking', 7000, -2.5, 2), analog('highshelf', 10000, 1, 0.3)]
const CLEAR_VOICE = [analog('highpass', 90, 0, 0.4), analog('peaking', 300, -3, 1), analog('peaking', 3500, 3, 1), analog('highshelf', 8000, 2, 0.3)]

export type TRecipe = { readonly name: string; readonly description: string; readonly bands: readonly TBand[] }

export const RECIPES: readonly TRecipe[] = [
	{ name: 'Neutro', description: 'Tudo em zero, para comparar.', bands: graphic([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) },
	{ name: 'Rádio / telefone', description: 'Passa-alta em 350 Hz e passa-baixa em 3200 Hz: somem o ronco e o brilho.', bands: RADIO },
	{ name: 'Rádio só com sino', description: 'Parecido, feito com cortes largos e um morro no meio. É menos radical, porque o sino não apaga tudo.', bands: [analog('peaking', 100, -15, 0.3), analog('peaking', 250, -8, 0.8), analog('peaking', 1300, 8, 0.7), analog('peaking', 5000, -10, 0.5), analog('peaking', 11000, -15, 0.3)] },
	{ name: 'Mais ronco grave', description: 'Prateleira grave com +7 dB em 130 Hz: mais corpo, e o resto continua.', bands: [analog('lowshelf', 130, 7, 0.3)] },
	{ name: 'Atrás da parede', description: 'Passa-baixa em 600 Hz.', bands: [analog('lowpass', 600, 0, 0.4)] },
	{ name: 'A armadilha', description: 'Um passa-baixa em 299 Hz com Q alto faz os aumentos em 3 e 8 kHz quase sumirem. Silencie a primeira banda e compare.', bands: [analog('lowpass', 299, 0, 4.36), analog('peaking', 3000, 9, 1.5), analog('peaking', 8000, 9, 1.5)] },
	{ name: 'Voz mais clara (microfone)', description: 'Para usar com o microfone captado: corta o ronco, reduz o abafado e dá presença. É um chute inicial.', bands: CLEAR_VOICE },
	{ name: 'Ponto de partida para headset', description: 'Ajustes suaves: limpa o subgrave, reduz o abafado, dá clareza e segura o “sss”. É um chute inicial.', bands: HEADSET },
]

export const PRESETS: Readonly<Record<string, { readonly label: string; readonly bands: readonly TBand[] }>> = {
	flat: { label: 'Plano', bands: graphic([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) },
	rock: { label: 'Rock', bands: graphic([4, 3, 2, 0, -1, -1, 1, 3, 4, 4]) },
	pop: { label: 'Pop', bands: graphic([-1, 0, 2, 3, 4, 3, 1, 0, 0, -1]) },
	jazz: { label: 'Jazz', bands: graphic([3, 2, 1, 2, -1, -1, 0, 1, 2, 3]) },
	classical: { label: 'Clássica', bands: graphic([3, 2, 1, 0, 0, 0, -1, 0, 2, 3]) },
	electronic: { label: 'Eletrônica', bands: graphic([5, 4, 1, 0, -2, 0, 1, 1, 4, 5]) },
	hipHop: { label: 'Hip-hop', bands: graphic([5, 4, 2, 3, -1, -1, 1, 0, 2, 3]) },
	acoustic: { label: 'Acústico', bands: graphic([3, 3, 2, 0, 1, 1, 3, 3, 2, 1]) },
	podcast: { label: 'Voz / podcast', bands: graphic([-6, -4, -1, -1, 1, 3, 4, 3, 1, -1]) },
	bass: { label: 'Mais grave', bands: graphic([6, 5, 3, 1, 0, 0, 0, 0, 0, 0]) },
	treble: { label: 'Mais agudo', bands: graphic([0, 0, 0, 0, 0, 1, 2, 4, 5, 5]) },
	radio: { label: 'Rádio', bands: RADIO },
	wall: { label: 'Atrás da parede', bands: [analog('lowpass', 600, 0, 0.4)] },
	headset: { label: 'Headset (ponto de partida)', bands: HEADSET },
	voice: { label: 'Microfone: voz clara', bands: CLEAR_VOICE },
}

export const DEFAULT_PRESET = 'rock'
