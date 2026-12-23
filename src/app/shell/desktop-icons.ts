import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, input, output, signal, viewChild } from '@angular/core'
import { fromReactive, LxPart } from '@lotexiu/angular'
import { PointerUtils } from '@lotexiu/dom'
import { Drag, writable } from '@lotexiu/typescript'
import { APP_BY_ID } from '@lotexiu/atlas/apps/registry'
import { openContextMenu } from '@lotexiu/atlas/core/context-menu'
import { openApp } from '@lotexiu/atlas/core/desk'
import { lockScreen } from '@lotexiu/atlas/core/lock'
import { shortcutDialog } from '@lotexiu/atlas/core/shortcut-dialog'
import { alignShortcuts, arrangeShortcuts, iconCell, moveShortcuts, placedShortcuts, removeShortcuts, renameShortcut, restoreDefaultShortcuts, selectedShortcuts, settleShortcuts, shortcutInDirection, shortcutSnap } from '@lotexiu/atlas/core/shortcuts'
import type { TDirection, TIconCell, TShortcut } from '@lotexiu/atlas/core/shortcuts'
import { deskArea } from '@lotexiu/atlas/core/viewport'
import { IconView } from '../ui/icon'

const ICON_GAP = 6

const DIRECTIONS: Readonly<Record<string, TDirection>> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }

type TSelectionBox = { readonly startX: number; readonly startY: number; readonly endX: number; readonly endY: number }

function openShortcut(shortcut: TShortcut): void {
	if (shortcut.url !== undefined) {
		window.open(shortcut.url, '_blank', 'noopener,noreferrer')
		return
	}
	const app = shortcut.appId === undefined ? undefined : APP_BY_ID.get(shortcut.appId)
	if (app !== undefined) openApp(app)
}

function openById(appId: string): void {
	const app = APP_BY_ID.get(appId)
	if (app !== undefined) openApp(app)
}

function touches(box: TSelectionBox, shortcut: TShortcut, cell: TIconCell): boolean {
	const left = Math.min(box.startX, box.endX)
	const top = Math.min(box.startY, box.endY)
	const right = Math.max(box.startX, box.endX)
	const bottom = Math.max(box.startY, box.endY)
	return shortcut.x < right && shortcut.x + cell.width > left && shortcut.y < bottom && shortcut.y + cell.height > top
}

@Component({
	selector: 'lx-desktop-icon',
	imports: [LxPart, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			#button
			type="button"
			class="desk-icon"
			[lxPart]="drag()"
			partName="root"
			[attr.data-selected]="selected() ? '' : null"
			[attr.data-shortcut-id]="shortcut().id"
			[attr.aria-pressed]="selected()"
			[style.translate]="shortcut().x + 'px ' + shortcut().y + 'px'"
			[style.width.px]="cell().width"
			[style.height.px]="cell().height - gap"
			[attr.title]="shortcut().label + ' — duplo clique ou Enter para abrir, F2 renomeia'"
			(focus)="takeFocus($event)"
			(pointerdown)="select($event)"
			(dblclick)="open()"
			(click)="openFromKeyboard($event)"
			(contextmenu)="openMenu($event)"
		>
			<lx-icon [name]="iconName()" [size]="cell().glyph" />
			@if (renaming()) {
				<input
					#field
					class="desk-icon-rename"
					aria-label="Novo nome do atalho"
					[value]="shortcut().label"
					(pointerdown)="$event.stopPropagation()"
					(click)="$event.stopPropagation()"
					(keydown)="renameKey($event)"
					(blur)="finishRename(true)"
				/>
			} @else {
				<span>{{ shortcut().label }}</span>
			}
		</button>
	`,
})
export class DesktopIconView {
	readonly shortcut = input.required<TShortcut>()
	readonly selection = input.required<ReadonlySet<string>>()
	readonly cell = input.required<TIconCell>()
	readonly renaming = input(false)
	readonly rename = output<string | undefined>()
	readonly gap = ICON_GAP
	readonly button = viewChild.required<ElementRef<HTMLElement>>('button')
	readonly field = viewChild<ElementRef<HTMLInputElement>>('field')
	readonly selected = computed(() => this.selection().has(this.shortcut().id))
	readonly iconName = computed(() => {
		const appIdentifier = this.shortcut().appId
		return (appIdentifier === undefined ? undefined : APP_BY_ID.get(appIdentifier)?.icon) ?? 'ExternalLink'
	})
	readonly shortcutIdentifier = computed(() => this.shortcut().id)
	readonly drag = computed(() => {
		const identifier = this.shortcutIdentifier()
		const position = writable(
			() => {
				const current = placedShortcuts().find((candidate) => candidate.id === identifier)
				return { x: current?.x ?? 0, y: current?.y ?? 0 }
			},
			(next) => {
				const current = placedShortcuts().find((candidate) => candidate.id === identifier)
				if (current === undefined) return
				const moving = selectedShortcuts().has(identifier) ? selectedShortcuts() : new Set([identifier])
				moveShortcuts(moving, next.x - current.x, next.y - current.y, deskArea())
			}
		)
		return new Drag({ value: position })
	})
	#renameFinished = false

	constructor() {
		effect((onCleanup) => {
			const element = this.button().nativeElement
			const stopDragging = PointerUtils.drag(element, this.drag(), {})
			const settleAfterGesture = () => this.settle()
			element.addEventListener('pointerup', settleAfterGesture)
			onCleanup(() => {
				stopDragging()
				element.removeEventListener('pointerup', settleAfterGesture)
			})
		})
		effect(() => {
			const element = this.field()?.nativeElement
			if (element === undefined) return
			this.#renameFinished = false
			element.focus()
			element.select()
		})
	}

	takeFocus(event: FocusEvent): void {
		const identifier = this.shortcut().id
		if ((event.currentTarget as HTMLElement).matches(':focus-visible') && !selectedShortcuts().has(identifier)) selectedShortcuts.set(new Set([identifier]))
	}

	select(event: PointerEvent): void {
		const selection = this.selection()
		const identifier = this.shortcut().id
		if (event.ctrlKey || event.metaKey || event.shiftKey) selectedShortcuts.set(new Set(this.selected() ? [...selection].filter((candidate) => candidate !== identifier) : [...selection, identifier]))
		else if (!this.selected()) selectedShortcuts.set(new Set([identifier]))
	}

	settle(): void {
		const identifier = this.shortcut().id
		settleShortcuts(selectedShortcuts().has(identifier) ? selectedShortcuts() : new Set([identifier]), deskArea())
	}

	open(): void {
		openShortcut(this.shortcut())
	}

	openFromKeyboard(event: MouseEvent): void {
		if (event.detail === 0 && !this.renaming()) this.open()
	}

	renameKey(event: KeyboardEvent): void {
		event.stopPropagation()
		if (event.key !== 'Enter' && event.key !== 'Escape') return
		event.preventDefault()
		this.finishRename(event.key === 'Enter', true)
	}

	finishRename(keep: boolean, refocus = false): void {
		if (this.#renameFinished) return
		this.#renameFinished = true
		const typed = this.field()?.nativeElement.value
		if (keep && typed !== undefined) renameShortcut(this.shortcut().id, typed)
		if (refocus) this.button().nativeElement.focus({ preventScroll: true })
		this.rename.emit(undefined)
	}

	openMenu(event: MouseEvent): void {
		const targets = this.selected() ? this.selection() : new Set([this.shortcut().id])
		openContextMenu(event, [
			{ label: 'Abrir', run: () => this.open() },
			{ label: 'Renomear', run: () => this.rename.emit(this.shortcut().id), disabled: targets.size > 1 },
			{ label: targets.size > 1 ? `Remover ${targets.size} atalhos` : 'Remover atalho', run: () => removeShortcuts(targets) },
		])
	}
}

@Component({
	selector: 'lx-desktop-icons',
	imports: [DesktopIconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			#surface
			class="desk-surface"
			role="group"
			tabindex="-1"
			aria-label="Área de trabalho"
			[style.left.px]="area().x"
			[style.top.px]="area().y"
			[style.width.px]="area().width"
			[style.height.px]="area().height"
			(pointerdown)="startSelection($event)"
			(pointermove)="extendSelection($event)"
			(pointerup)="box.set(undefined)"
			(pointercancel)="box.set(undefined)"
			(keydown)="pressKey($event)"
			(contextmenu)="openMenu($event)"
		>
			@for (shortcut of list(); track shortcut.id) {
				<lx-desktop-icon [shortcut]="shortcut" [selection]="selection()" [cell]="cell()" [renaming]="renamingId() === shortcut.id" (rename)="renamingId.set($event)" />
			}
			@if (box(); as current) {
				<div class="selection-box" [style.left.px]="min(current.startX, current.endX)" [style.top.px]="min(current.startY, current.endY)" [style.width.px]="distance(current.startX, current.endX)" [style.height.px]="distance(current.startY, current.endY)"></div>
			}
		</div>
	`,
})
export class DesktopIconsView {
	readonly list = fromReactive(placedShortcuts)
	readonly area = fromReactive(deskArea)
	readonly selection = fromReactive(selectedShortcuts)
	readonly cell = fromReactive(iconCell)
	readonly snap = fromReactive(shortcutSnap)
	readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface')
	readonly box = signal<TSelectionBox | undefined>(undefined)
	readonly renamingId = signal<string | undefined>(undefined)
	#kept: readonly string[] = []

	min = Math.min

	distance(start: number, end: number): number {
		return Math.abs(end - start)
	}

	#localPoint(event: PointerEvent) {
		const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
		return { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
	}

	#focusShortcut(identifier: string): void {
		this.surface().nativeElement.querySelector<HTMLElement>(`[data-shortcut-id="${CSS.escape(identifier)}"]`)?.focus()
	}

	startSelection(event: PointerEvent): void {
		if (event.button !== 0 || event.target !== event.currentTarget) return
		;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
		const { x, y } = this.#localPoint(event)
		this.#kept = event.ctrlKey || event.metaKey || event.shiftKey ? [...this.selection()] : []
		selectedShortcuts.set(new Set(this.#kept))
		this.box.set({ startX: x, startY: y, endX: x, endY: y })
	}

	extendSelection(event: PointerEvent): void {
		const current = this.box()
		if (current === undefined) return
		const { x, y } = this.#localPoint(event)
		const next = { ...current, endX: x, endY: y }
		this.box.set(next)
		selectedShortcuts.set(new Set([...this.#kept, ...this.list().filter((shortcut) => touches(next, shortcut, this.cell())).map((shortcut) => shortcut.id)]))
	}

	#openSelected(): void {
		this.list().filter((shortcut) => selectedShortcuts().has(shortcut.id)).forEach(openShortcut)
	}

	#removeSelected(): void {
		const identifiers = selectedShortcuts()
		if (identifiers.size === 0) return
		const next = this.list().find((shortcut) => !identifiers.has(shortcut.id))
		removeShortcuts(identifiers)
		requestAnimationFrame(() => (next === undefined ? this.surface().nativeElement.focus() : this.#focusShortcut(next.id)))
	}

	pressKey(event: KeyboardEvent): void {
		const owner = (event.target as HTMLElement).closest<HTMLElement>('[data-shortcut-id]')
		const identifier = owner?.dataset['shortcutId']
		if (identifier !== undefined) {
			const direction = DIRECTIONS[event.key]
			if (direction !== undefined) {
				event.preventDefault()
				const target = shortcutInDirection(identifier, direction)
				if (target === undefined) return
				selectedShortcuts.set(new Set(event.shiftKey ? [...selectedShortcuts(), target] : [target]))
				this.#focusShortcut(target)
				return
			}
			const list = this.list()
			const actions: Record<string, () => void> = {
				Enter: () => this.#openSelected(),
				F2: () => this.renamingId.set(identifier),
				Home: () => list[0] !== undefined && this.#focusShortcut(list[0].id),
				End: () => list.at(-1) !== undefined && this.#focusShortcut(list.at(-1)!.id),
			}
			const action = actions[event.key]
			if (action !== undefined) {
				event.preventDefault()
				action()
				return
			}
		}
		if (event.key === 'Delete') this.#removeSelected()
		if (event.key === 'Escape') selectedShortcuts.set(new Set())
		if (event.key.toLowerCase() === 'a' && (event.ctrlKey || event.metaKey)) {
			event.preventDefault()
			selectedShortcuts.set(new Set(this.list().map((shortcut) => shortcut.id)))
		}
	}

	openMenu(event: MouseEvent): void {
		if (event.target !== event.currentTarget) return
		const snap = this.snap()
		openContextMenu(event, [
			{ label: 'Novo atalho…', run: () => shortcutDialog.show() },
			{ label: 'Organizar atalhos', run: () => arrangeShortcuts(deskArea()) },
			{ label: snap ? 'Desligar alinhar à grade' : 'Alinhar à grade', run: () => shortcutSnap.set(!snap) },
			{ label: 'Alinhar agora', run: () => alignShortcuts(deskArea()), disabled: snap },
			{ label: 'Restaurar atalhos padrão', run: restoreDefaultShortcuts },
			{ label: 'Papel de parede', run: () => openById('papel-de-parede') },
			{ label: 'Temas', run: () => openById('temas') },
			{ label: 'Configurar painel', run: () => openById('configuracoes') },
			{ label: 'Bloquear tela', run: lockScreen },
		])
	}
}
