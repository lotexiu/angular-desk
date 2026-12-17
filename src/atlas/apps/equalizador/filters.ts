import { BIQUAD_GAIN_TYPES, BiquadUtils } from '@lotexiu/typescript'
import type { TBiquadFilter } from '@lotexiu/typescript'
import { LIMITS, clamp } from './limits'
import type { TBand } from './types'

export const SAMPLE_RATE = 48000

export const frequencyRange = (count: number) => Array.from({ length: count }, (_unused, index) => LIMITS.frequency.minimum * (LIMITS.frequency.maximum / LIMITS.frequency.minimum) ** (index / (count - 1)))

const PEAK_FREQUENCIES = frequencyRange(300)

export function activeBands(bands: readonly TBand[]): readonly TBand[] {
	const soloed = bands.some((band) => band.solo)
	return bands.filter((band) => !band.mute && (!soloed || band.solo))
}

export function filtersOf({ type, frequency, gain, quality, slope }: TBand): Required<TBiquadFilter>[] {
	return Array.from({ length: slope }, () => ({ type, frequency, quality, gain: BIQUAD_GAIN_TYPES.includes(type) ? gain / slope : 0 }))
}

export const filtersFor = (bands: readonly TBand[]) => activeBands(bands).flatMap(filtersOf)

export const responseOf = (bands: readonly TBand[], frequencies: readonly number[]) => BiquadUtils.response(bands.flatMap(filtersOf), frequencies, SAMPLE_RATE)

export const peakOf = (bands: readonly TBand[], preamp: number) => preamp + Math.max(...responseOf(activeBands(bands), PEAK_FREQUENCIES))

export const headroomFor = (bands: readonly TBand[]) => clamp(-Math.ceil(Math.max(0, peakOf(bands, 0)) * 2) / 2, LIMITS.preamp) || 0
