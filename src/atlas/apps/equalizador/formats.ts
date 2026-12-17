import { BIQUAD_GAIN_TYPES } from '@lotexiu/typescript'
import type { TBiquadType } from '@lotexiu/typescript'
import { activeBands, filtersOf } from './filters'
import { LIMITS, clamp } from './limits'
import type { TBand, TCurvePoint, TProfile, TSetting } from './types'

const EASY_EFFECTS_TYPES: Readonly<Record<TBiquadType, string>> = {
	peaking: 'Bell',
	lowshelf: 'Lo-shelf',
	highshelf: 'Hi-shelf',
	lowpass: 'Lo-pass',
	highpass: 'Hi-pass',
	notch: 'Notch',
	bandpass: 'Bandpass',
	allpass: 'Allpass',
}

const APO_TYPES: Readonly<Record<TBiquadType, string>> = {
	peaking: 'PK',
	lowshelf: 'LSC',
	highshelf: 'HSC',
	lowpass: 'LPQ',
	highpass: 'HPQ',
	notch: 'NO',
	bandpass: 'BP',
	allpass: 'AP',
}

const SHELF_QUALITY = 0.7071
const DIRECT_MODE = 'APO (DR)'
const ANALOG_MODE = 'RLC (BT)'

export function fromAnalogQuality(type: TBiquadType, quality: number, gain: number, slope: number): number {
	if (type === 'lowpass' || type === 'highpass') return (1 + quality) / 2
	if (type !== 'peaking') return Math.max(quality, SHELF_QUALITY)
	const linear = 10 ** (gain / slope / 20)
	return (Math.sqrt(linear) * (1 + (2 * quality) / slope)) / (2 * Math.sqrt(1 + linear * linear))
}

export function writeEasyEffects({ bands, preamp }: TSetting, profile: TProfile): string {
	const channel = Object.fromEntries(
		bands.map((band, index) => [
			`band${index}`,
			{ type: EASY_EFFECTS_TYPES[band.type], mode: DIRECT_MODE, slope: `x${band.slope}`, solo: band.solo, mute: band.mute, gain: band.gain, frequency: band.frequency, q: band.quality, width: 4 },
		]),
	)
	const equalizer = { bypass: false, 'input-gain': preamp, 'output-gain': 0, mode: 'IIR', 'split-channels': false, balance: 0, 'pitch-left': 0, 'pitch-right': 0, 'num-bands': bands.length, left: channel, right: channel }
	return JSON.stringify({ [profile]: { blocklist: [], 'equalizer#0': equalizer, plugins_order: ['equalizer#0'] } }, null, 2)
}

type TStoredBand = { type?: string; mode?: string; slope?: string; solo?: boolean; mute?: boolean; gain?: number; frequency?: number; q?: number }
type TStoredEqualizer = { 'input-gain'?: number; 'num-bands'?: number; left?: Record<string, TStoredBand> }

const numberWithin = (value: unknown, range: { readonly minimum: number; readonly maximum: number }, fallback: number) => (Number.isFinite(Number(value)) ? clamp(Number(value), range) : fallback)

export function readEasyEffects(text: string): TSetting & { readonly profile: TProfile; readonly approximated: number } {
	const parsed = JSON.parse(text) as Partial<Record<TProfile, Record<string, unknown>>>
	const profile: TProfile = parsed.output === undefined ? 'input' : 'output'
	const section = parsed[profile]
	const key = section === undefined ? undefined : Object.keys(section).find((name) => name.startsWith('equalizer'))
	const equalizer = key === undefined ? undefined : (section![key] as TStoredEqualizer)
	if (equalizer?.left === undefined) throw new Error('O arquivo não tem um equalizador do Easy Effects.')
	let approximated = 0
	const bands: TBand[] = []
	const count = numberWithin(equalizer['num-bands'], { minimum: 1, maximum: LIMITS.bands }, LIMITS.bands)
	for (let index = 0; index < count; index++) {
		const stored = equalizer.left[`band${index}`]
		if (stored === undefined) continue
		const known = (Object.keys(EASY_EFFECTS_TYPES) as TBiquadType[]).find((type) => EASY_EFFECTS_TYPES[type] === stored.type)
		const type = known ?? 'peaking'
		const slope = Math.round(numberWithin(String(stored.slope ?? 'x1').slice(1), LIMITS.slope, 1))
		const gain = BIQUAD_GAIN_TYPES.includes(type) ? numberWithin(stored.gain, LIMITS.gain, 0) : 0
		const quality = numberWithin(stored.q, { minimum: 0, maximum: 100 }, 1.4)
		const analog = stored.mode === undefined || stored.mode === ANALOG_MODE
		if ((known === undefined && stored.type !== 'Off') || (!analog && stored.mode !== DIRECT_MODE)) approximated++
		bands.push({
			type,
			gain,
			slope,
			frequency: numberWithin(stored.frequency, LIMITS.frequency, 1000),
			quality: Math.round(clamp(analog ? fromAnalogQuality(type, quality, gain, slope) : quality, LIMITS.quality) * 100) / 100,
			solo: stored.solo === true,
			mute: stored.mute === true || stored.type === 'Off',
		})
	}
	if (bands.length === 0) throw new Error('O arquivo não tem bandas.')
	return { bands, profile, approximated, preamp: numberWithin(equalizer['input-gain'], LIMITS.preamp, 0) }
}

export function writeEqualizerApo({ bands, preamp }: TSetting): string {
	const lines = activeBands(bands)
		.flatMap(filtersOf)
		.map((filter, index) => {
			const gain = BIQUAD_GAIN_TYPES.includes(filter.type) ? ` Gain ${filter.gain.toFixed(2)} dB` : ''
			const quality = filter.type === 'lowshelf' || filter.type === 'highshelf' ? SHELF_QUALITY : filter.quality
			return `Filter ${index + 1}: ON ${APO_TYPES[filter.type]} Fc ${filter.frequency.toFixed(1)} Hz${gain} Q ${quality.toFixed(4)}`
		})
	return [`Preamp: ${preamp.toFixed(1)} dB`, ...lines, ''].join('\n')
}

export function levelAt(curve: readonly TCurvePoint[] | undefined, frequency: number): number {
	if (curve === undefined) return 0
	const next = curve.findIndex(([pointFrequency]) => pointFrequency >= frequency)
	if (next === 0) return curve[0][1]
	if (next < 0) return curve[curve.length - 1][1]
	const [lowerFrequency, lowerLevel] = curve[next - 1]
	const [upperFrequency, upperLevel] = curve[next]
	return lowerLevel + ((upperLevel - lowerLevel) * Math.log(frequency / lowerFrequency)) / Math.log(upperFrequency / lowerFrequency)
}

export function readCurve(text: string): readonly TCurvePoint[] {
	const points: TCurvePoint[] = []
	for (const line of text.split(/\r?\n/)) {
		const trimmed = line.trim()
		if (!/^\d/.test(trimmed)) continue
		const [frequency, level] = (/[;\t]/.test(trimmed) ? trimmed.replace(/,/g, '.') : trimmed).split(/[;\s,]+/).map(Number)
		if (frequency > 0 && Number.isFinite(level)) points.push([frequency, level])
	}
	points.sort((left, right) => left[0] - right[0])
	if (points.length < 10) throw new Error('A curva precisa de pelo menos 10 linhas com frequência e dB.')
	const reference = Array.from({ length: 50 }, (_unused, index) => levelAt(points, 300 * 10 ** (index / 49)))
	const average = reference.reduce((total, level) => total + level, 0) / reference.length
	return points.map(([frequency, level]) => [frequency, level - average])
}
