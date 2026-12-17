import { signal } from '@lotexiu/typescript'

export function persistedSignal<Value>(key: string, initial: Value, accept: (stored: unknown) => boolean) {
	const state = signal<Value>(read(key, initial, accept))
	state.subscribe(() => {
		try {
			localStorage.setItem(key, JSON.stringify(state()))
		} catch {
			return
		}
	})
	return state
}

function read<Value>(key: string, initial: Value, accept: (stored: unknown) => boolean): Value {
	try {
		const stored = localStorage.getItem(key)
		if (stored === null) return initial
		const parsed: unknown = JSON.parse(stored)
		return accept(parsed) ? (parsed as Value) : initial
	} catch {
		return initial
	}
}

export const isBoolean = (stored: unknown): boolean => typeof stored === 'boolean'

export const isOneOf = (choices: readonly string[]) => (stored: unknown): boolean => typeof stored === 'string' && choices.includes(stored)

export const isBetween = (minimum: number, maximum: number) => (stored: unknown): boolean => typeof stored === 'number' && stored >= minimum && stored <= maximum
