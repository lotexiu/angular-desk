import type { TBiquadFilter } from '@lotexiu/typescript'

export type TBand = Required<TBiquadFilter> & { readonly slope: number; readonly solo: boolean; readonly mute: boolean }

export type TSetting = { readonly bands: readonly TBand[]; readonly preamp: number }

export type TProfile = 'output' | 'input'

export type TCurvePoint = readonly [frequency: number, level: number]

export type TComparison = TSetting & { readonly name: string }
