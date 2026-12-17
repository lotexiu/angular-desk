import { computed, signal } from '@lotexiu/typescript'
import { notify } from './notifications'
import { persistedSignal } from './persisted'
import { deskArea } from './viewport'

export type TShortcut = {
	readonly id: string
	readonly label: string
	readonly appId?: string
	readonly url?: string
	readonly x: number
	readonly y: number
}

export const ICON_CELL = { width: 92, height: 92, margin: 14 } as const

const DEFAULT_APP_IDS = ['vitrine', 'monitor', 'temas', 'papel-de-parede', 'equalizador', 'navegador', 'criador', 'janelas', 'configuracoes', 'feedback', 'ajuda']

export const DEFAULT_LABELS: Readonly<Record<string, string>> = {
	vitrine: 'Vitrine',
	monitor: 'Monitor de recursos',
	temas: 'Temas',
	'papel-de-parede': 'Papel de parede',
	equalizador: 'Equalizador',
	navegador: 'Navegador',
	criador: 'Criador de apps',
	janelas: 'Janelas',
	configuracoes: 'Configurações',
	feedback: 'Enviar feedback',
	ajuda: 'Ajuda',
}

type TPoint = { readonly x: number; readonly y: number }
type TArea = { readonly width: number; readonly height: number }

const clamp = (value: number, maximum: number) => Math.min(Math.max(0, value), Math.max(0, maximum))

const rowsIn = (areaHeight: number) => Math.max(1, Math.floor((areaHeight - ICON_CELL.margin) / ICON_CELL.height))

const columnsIn = (areaWidth: number) => Math.max(1, Math.floor((areaWidth - ICON_CELL.margin) / ICON_CELL.width))

function gridPosition(index: number, areaHeight: number): TPoint {
	const rows = rowsIn(areaHeight)
	return { x: ICON_CELL.margin + Math.floor(index / rows) * ICON_CELL.width, y: ICON_CELL.margin + (index % rows) * ICON_CELL.height }
}

const overlaps = (first: TPoint, second: TPoint) => Math.abs(first.x - second.x) < ICON_CELL.width / 2 && Math.abs(first.y - second.y) < ICON_CELL.height / 2

const fits = (point: TPoint, area: TArea) => point.x <= area.width - ICON_CELL.width && point.y <= area.height - ICON_CELL.height

function freeCellsIn(area: TArea, taken: readonly TPoint[]): TPoint[] {
	const count = rowsIn(area.height) * columnsIn(area.width)
	return Array.from({ length: count }, (_unused, index) => gridPosition(index, area.height)).filter((cell) => !taken.some((other) => overlaps(other, cell)))
}

function placeWithin(list: readonly TShortcut[], area: TArea): readonly TShortcut[] {
	const placed: TPoint[] = list.filter((shortcut) => fits(shortcut, area))
	return list.map((shortcut) => {
		if (fits(shortcut, area)) return shortcut
		const cell = freeCellsIn(area, placed)[0] ?? { x: clamp(shortcut.x, area.width - ICON_CELL.width), y: clamp(shortcut.y, area.height - ICON_CELL.height) }
		placed.push(cell)
		return { ...shortcut, ...cell }
	})
}

function defaultShortcuts(): readonly TShortcut[] {
	const { height } = deskArea()
	return DEFAULT_APP_IDS.map((appId, index) => ({ id: appId, appId, label: DEFAULT_LABELS[appId], ...gridPosition(index, height) }))
}

const isShortcutList = (stored: unknown): boolean => Array.isArray(stored) && stored.every((entry) => typeof entry?.id === 'string' && typeof entry?.label === 'string' && typeof entry?.x === 'number' && typeof entry?.y === 'number')

export const shortcuts = persistedSignal<readonly TShortcut[]>('atlas.shortcuts', defaultShortcuts(), isShortcutList)

export const placedShortcuts = computed(() => placeWithin(shortcuts(), deskArea()))

export const selectedShortcuts = signal<ReadonlySet<string>>(new Set())

function place(positions: ReadonlyMap<string, TPoint>): void {
	shortcuts.update((list) => list.map((shortcut) => ({ ...shortcut, ...positions.get(shortcut.id) })))
}

export function moveShortcuts(ids: ReadonlySet<string>, deltaX: number, deltaY: number, area: TArea): void {
	const moved = placedShortcuts().filter((shortcut) => ids.has(shortcut.id))
	if (moved.length === 0) return
	const within = (delta: number, coordinates: readonly number[], maximum: number) => Math.min(Math.max(delta, -Math.min(...coordinates)), Math.max(0, maximum - Math.max(...coordinates)))
	const horizontal = within(deltaX, moved.map((shortcut) => shortcut.x), area.width - ICON_CELL.width)
	const vertical = within(deltaY, moved.map((shortcut) => shortcut.y), area.height - ICON_CELL.height)
	if (horizontal === 0 && vertical === 0) return
	place(new Map(moved.map((shortcut) => [shortcut.id, { x: shortcut.x + horizontal, y: shortcut.y + vertical }])))
}

export function settleShortcuts(ids: ReadonlySet<string>, area: TArea): void {
	const taken: TPoint[] = placedShortcuts().filter((shortcut) => !ids.has(shortcut.id))
	const positions = new Map<string, TPoint>()
	for (const shortcut of placedShortcuts().filter((candidate) => ids.has(candidate.id))) {
		const distance = (cell: TPoint) => Math.hypot(cell.x - shortcut.x, cell.y - shortcut.y)
		const covering = taken.some((other) => overlaps(other, shortcut))
		const cell = covering ? freeCellsIn(area, taken).sort((first, second) => distance(first) - distance(second))[0] : undefined
		if (cell !== undefined) positions.set(shortcut.id, cell)
		taken.push(cell ?? shortcut)
	}
	if (positions.size > 0) place(positions)
}

export function addShortcut(shortcut: Omit<TShortcut, 'id' | 'x' | 'y'>, area: TArea): void {
	const id = `${shortcut.appId ?? 'link'}-${Date.now()}`
	const cell = freeCellsIn(area, placedShortcuts())[0] ?? { x: ICON_CELL.margin, y: ICON_CELL.margin }
	shortcuts.update((list) => [...list, { ...shortcut, id, ...cell }])
	notify('Atalho criado', `${shortcut.label} está na área de trabalho.`)
}

export function removeShortcuts(ids: ReadonlySet<string>): void {
	shortcuts.update((list) => list.filter((shortcut) => !ids.has(shortcut.id)))
	selectedShortcuts.set(new Set())
}

export function arrangeShortcuts(area: TArea): void {
	shortcuts.update((list) => list.map((shortcut, index) => ({ ...shortcut, ...gridPosition(index, area.height) })))
}

export function restoreDefaultShortcuts(): void {
	shortcuts.set(defaultShortcuts())
}
