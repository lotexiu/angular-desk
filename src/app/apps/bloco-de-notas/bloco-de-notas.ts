import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { createNote, NOTE_STATUS_LABELS, noteList, noteStatus, noteSummary, noteText, openNote, removeNote, resumeNotes, showNote, typeNote } from '@lotexiu/atlas/apps/bloco-de-notas/state'
import { downloadEntry } from '@lotexiu/atlas/apps/imagens/state'
import { renameEntry } from '@lotexiu/atlas/system/files/store'
import { IconView } from '../../ui/icon'

@Component({
	selector: 'lx-notepad',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div class="notes">
			<nav class="notes-list" aria-label="Textos">
				<button type="button" class="btn" data-size="small" (click)="create()"><lx-icon name="Plus" [size]="14" /> Novo texto</button>
				@for (entry of notes(); track entry.id) {
					<button type="button" class="files-place" [attr.aria-current]="entry.id === note()?.id ? 'page' : null" (click)="show(entry.id)"><lx-icon name="FileText" /><span>{{ entry.name }}</span></button>
				}
			</nav>
			@if (note(); as current) {
				<div class="notes-sheet">
					<div class="notes-title">
						<input #name class="field" aria-label="Nome do arquivo" [value]="current.name" (blur)="rename(current.id, name)" (keydown.enter)="name.blur()" />
						<button type="button" class="btn" data-size="small" data-icon aria-label="Baixar" title="Baixar" (click)="download(current.id)"><lx-icon name="Download" /></button>
						<button type="button" class="btn" data-size="small" data-icon aria-label="Mover para a lixeira" title="Mover para a lixeira" (click)="remove()"><lx-icon name="Trash2" /></button>
					</div>
					<textarea #sheet aria-label="Texto" spellcheck="false" [disabled]="status() === 'loading'" [value]="text()" (input)="type(sheet.value)"></textarea>
					<div class="files-status"><span>{{ summary() }}</span><span role="status">{{ statusLabel() }}</span></div>
				</div>
			} @else {
				<p class="empty">Escolha um texto ou crie um novo.</p>
			}
		</div>
	`,
})
export class NotepadView {
	readonly notes = fromReactive(noteList)
	readonly note = fromReactive(openNote)
	readonly text = fromReactive(noteText)
	readonly status = fromReactive(noteStatus)
	readonly summary = fromReactive(noteSummary)
	readonly statusLabel = computed(() => NOTE_STATUS_LABELS[this.status()])
	readonly show = showNote
	readonly create = createNote
	readonly remove = removeNote
	readonly type = typeNote
	readonly download = downloadEntry

	constructor() {
		resumeNotes()
	}

	rename(id: string, field: HTMLInputElement): void {
		if (!renameEntry(id, field.value)) field.value = this.note()?.name ?? ''
	}
}
