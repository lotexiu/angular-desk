import { afterNextRender, ChangeDetectionStrategy, Component, computed, Directive, ElementRef, inject, input, signal, viewChild } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import { entryActions, folderActions, handleExplorerKey } from '@lotexiu/atlas/apps/arquivos/menus'
import { openEntry } from '@lotexiu/atlas/apps/arquivos/open'
import { allowDrop, breadcrumbs, canGoBack, canGoForward, clearTrash, clipboard, dropInto, finishRenaming, goBack, goForward, goTo, goUp, inTrash, location, newFolderHere, places, receiveFiles, renaming, search, select, selection, showAsList, shownEntries, SORT_KEYS, SORT_LABELS, sortKey, startEntryDrag, trashedCount, usedBytes } from '@lotexiu/atlas/apps/arquivos/state'
import type { TPlace } from '@lotexiu/atlas/apps/arquivos/state'
import { openContextMenu } from '@lotexiu/atlas/core/context-menu'
import { ROOT, sizeLabel, TRASH } from '@lotexiu/atlas/system/files/tree'
import type { TEntry } from '@lotexiu/atlas/system/files/types'
import { FileThumbView } from '../../ui/file-thumb'
import { IconView } from '../../ui/icon'

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

@Directive({
	selector: '[lxDropFolder]',
	host: { '[attr.data-drop-folder]': 'lxDropFolder() ?? null', '[attr.data-over]': "over() ? '' : null", '(dragover)': 'enter($event)', '(dragleave)': 'over.set(false)', '(drop)': 'receive($event)' },
})
export class LxDropFolder {
	readonly lxDropFolder = input.required<string | undefined>()
	readonly over = signal(false)

	enter(event: DragEvent): void {
		if (this.lxDropFolder() !== undefined && allowDrop(event)) this.over.set(true)
	}

	receive(event: DragEvent): void {
		const folder = this.lxDropFolder()
		this.over.set(false)
		if (folder !== undefined) dropInto(event, folder)
	}
}

@Component({
	selector: 'lx-place',
	imports: [IconView, LxDropFolder],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<button type="button" class="files-place" [lxDropFolder]="place().id" [attr.aria-current]="current() ? 'page' : null" (click)="open()">
			<lx-icon [name]="place().icon" [size]="18" /><span>{{ place().name }}</span>
			@if (count() > 0) {
				<span class="badge">{{ count() }}</span>
			}
		</button>
	`,
})
export class PlaceView {
	readonly place = input.required<TPlace>()
	readonly current = track(this.place, (place) => location() === place.id)
	readonly count = track(this.place, (place) => (place.id === TRASH ? trashedCount() : 0))

	open(): void {
		goTo(this.place().id)
	}
}

@Component({
	selector: 'lx-rename-entry',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `<input #field class="desk-icon-rename" aria-label="Novo nome" [value]="name()" (click)="$event.stopPropagation()" (dblclick)="$event.stopPropagation()" (blur)="finish(field.value)" (keydown)="handleKey($event, field.value)" />`,
})
export class RenameEntryView {
	readonly name = input.required<string>()
	readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field')
	finished = false

	constructor() {
		afterNextRender(() => {
			const dot = this.name().lastIndexOf('.')
			const element = this.field().nativeElement
			element.focus()
			element.setSelectionRange(0, dot > 0 ? dot : this.name().length)
		})
	}

	finish(typed: string | undefined): void {
		if (this.finished) return
		this.finished = true
		finishRenaming(typed)
	}

	handleKey(event: KeyboardEvent, typed: string): void {
		event.stopPropagation()
		if (event.key === 'Enter') this.finish(typed)
		if (event.key === 'Escape') this.finish(undefined)
	}
}

@Component({
	selector: 'lx-entry',
	imports: [FileThumbView, RenameEntryView, LxDropFolder],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div
			role="option"
			tabindex="0"
			class="files-entry"
			[attr.data-entry-id]="entry().id"
			[attr.data-held]="held() ? '' : null"
			[attr.aria-selected]="selected()"
			[title]="entry().name"
			[draggable]="!editing()"
			[lxDropFolder]="entry().kind === 'folder' ? entry().id : undefined"
			(dragstart)="drag($event)"
			(click)="choose($event)"
			(dblclick)="open()"
			(contextmenu)="openMenu($event)"
		>
			<lx-file-thumb [entry]="entry()" />
			@if (editing()) {
				<lx-rename-entry [name]="entry().name" />
			} @else {
				<span class="files-name">{{ entry().name }}</span>
			}
			<span class="files-detail">{{ size() }}</span>
			<span class="files-detail">{{ date() }}</span>
		</div>
	`,
})
export class EntryView {
	readonly entry = input.required<TEntry>()
	readonly selected = track(this.entry, (entry) => selection().has(entry.id))
	readonly editing = track(this.entry, (entry) => renaming() === entry.id)
	readonly held = track(this.entry, (entry) => clipboard()?.cut === true && clipboard()!.ids.includes(entry.id))
	readonly size = computed(() => (this.entry().kind === 'folder' ? '—' : sizeLabel(this.entry().size)))
	readonly date = computed(() => dateFormat.format(this.entry().modified))

	drag(event: DragEvent): void {
		startEntryDrag(event, this.entry())
	}

	choose(event: MouseEvent): void {
		event.stopPropagation()
		select(this.entry().id, event.ctrlKey || event.metaKey)
	}

	open(): void {
		openEntry(this.entry().id)
	}

	openMenu(event: MouseEvent): void {
		openContextMenu(event, entryActions(this.entry()))
	}
}

@Component({
	selector: 'lx-files-toolbar',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div class="files-toolbar">
			<button type="button" class="btn" data-size="small" data-icon aria-label="Voltar" title="Voltar" [disabled]="!back()" (click)="goBack()"><lx-icon name="ArrowLeft" /></button>
			<button type="button" class="btn" data-size="small" data-icon aria-label="Avançar" title="Avançar" [disabled]="!forward()" (click)="goForward()"><lx-icon name="ArrowRight" /></button>
			<button type="button" class="btn" data-size="small" data-icon aria-label="Pasta acima" title="Pasta acima" [disabled]="atTop()" (click)="goUp()"><lx-icon name="ArrowUp" /></button>
			@if (trash()) {
				<button type="button" class="btn" data-size="small" data-kind="danger" [disabled]="trashed() === 0" (click)="clearTrash()"><lx-icon name="Trash2" [size]="14" /> Esvaziar</button>
			} @else {
				<button type="button" class="btn" data-size="small" data-icon aria-label="Nova pasta" title="Nova pasta" (click)="newFolder()"><lx-icon name="FolderPlus" /></button>
				<button type="button" class="btn" data-size="small" data-icon aria-label="Trazer do computador" title="Trazer do computador" (click)="picker.click()"><lx-icon name="Upload" /></button>
			}
			<input #picker type="file" multiple hidden (change)="receive(picker)" />
			<button type="button" class="btn" data-size="small" title="Mudar a ordem" (click)="nextOrder()"><lx-icon name="Rows3" [size]="14" /> {{ orderLabel() }}</button>
			<button type="button" class="btn" data-size="small" data-icon [attr.aria-label]="asList() ? 'Ver em ícones' : 'Ver em lista'" [title]="asList() ? 'Ver em ícones' : 'Ver em lista'" (click)="toggleLayout()"><lx-icon [name]="asList() ? 'LayoutGrid' : 'List'" /></button>
			<input class="field" type="search" aria-label="Procurar arquivos" placeholder="Procurar" [value]="query()" (input)="searchFor($any($event.target).value)" />
		</div>
	`,
})
export class FilesToolbarView {
	readonly back = fromReactive(canGoBack)
	readonly forward = fromReactive(canGoForward)
	readonly here = fromReactive(location)
	readonly atTop = computed(() => this.here() === ROOT || this.here() === TRASH)
	readonly trash = fromReactive(inTrash)
	readonly trashed = fromReactive(trashedCount)
	readonly asList = fromReactive(showAsList)
	readonly order = fromReactive(sortKey)
	readonly orderLabel = computed(() => SORT_LABELS[SORT_KEYS.find((key) => key === this.order()) ?? 'name'])
	readonly query = fromReactive(search)
	readonly goBack = goBack
	readonly goForward = goForward
	readonly goUp = goUp
	readonly clearTrash = clearTrash
	readonly newFolder = newFolderHere

	receive(picker: HTMLInputElement): void {
		void receiveFiles(picker.files ?? [])
		picker.value = ''
	}

	nextOrder(): void {
		sortKey.set(SORT_KEYS[(SORT_KEYS.findIndex((key) => key === this.order()) + 1) % SORT_KEYS.length])
	}

	toggleLayout(): void {
		showAsList.set(!this.asList())
	}

	searchFor(text: string): void {
		search.set(text)
	}
}

@Component({
	selector: 'lx-file-explorer',
	imports: [PlaceView, EntryView, FilesToolbarView, LxDropFolder],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div class="files">
			<nav class="files-places" aria-label="Lugares">
				@for (place of placeList(); track place.id) {
					<lx-place [place]="place" />
				}
				<span class="files-space small muted">{{ used() }} usados neste navegador</span>
			</nav>
			<div class="files-main">
				<lx-files-toolbar />
				<div class="files-crumbs">
					@for (place of crumbs(); track place.id; let first = $first) {
						<span>
							@if (!first) {
								<span class="muted">/</span>
							}
							<button type="button" [lxDropFolder]="place.id" (click)="goTo(place.id)">{{ place.name }}</button>
						</span>
					}
				</div>
				<div data-window-keys class="files-list" role="listbox" aria-label="Arquivos" aria-multiselectable="true" tabindex="0" [attr.data-layout]="asList() ? 'list' : 'grid'" [lxDropFolder]="here()" (click)="clearSelection()" (keydown)="handleKey($event)" (contextmenu)="openMenu($event)">
					@for (entry of shown(); track entry.id) {
						<lx-entry [entry]="entry" />
					} @empty {
						<p class="empty">{{ here() === trashId ? 'A lixeira está vazia.' : 'Nada aqui. Arraste arquivos do computador para esta janela.' }}</p>
					}
				</div>
				<div class="files-status">
					<span>{{ shown().length === 1 ? '1 item' : shown().length + ' itens' }}</span>
					@if (chosen().size > 0) {
						<span>{{ chosen().size === 1 ? '1 selecionado' : chosen().size + ' selecionados' }}</span>
					}
				</div>
			</div>
		</div>
	`,
})
export class FileExplorerView {
	readonly trashId = TRASH
	readonly goTo = goTo
	readonly shown = fromReactive(shownEntries)
	readonly crumbs = fromReactive(breadcrumbs)
	readonly placeList = fromReactive(places)
	readonly usedTotal = fromReactive(usedBytes)
	readonly used = computed(() => sizeLabel(this.usedTotal()))
	readonly chosen = fromReactive(selection)
	readonly asList = fromReactive(showAsList)
	readonly here = fromReactive(location)
	readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement

	clearSelection(): void {
		selection.set(new Set())
	}

	handleKey(event: KeyboardEvent): void {
		handleExplorerKey(event, this.#element.querySelector<HTMLElement>('.files-list')!)
	}

	openMenu(event: MouseEvent): void {
		openContextMenu(event, folderActions())
	}
}
