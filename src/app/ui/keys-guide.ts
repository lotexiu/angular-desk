import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import type { OnDestroy } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { customBindings, restoreBindings } from '@lotexiu/atlas/core/key-bindings'
import { keyProblem, keyQuery, recordingAction, shownKeyGroups, startRecording, leaveKeysGuide } from '@lotexiu/atlas/shell/key-shortcuts'
import type { TKeyRow } from '@lotexiu/atlas/shell/key-shortcuts'
import { LxAutofocus } from './bindings'

@Component({
	selector: 'lx-key-combinations',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		@for (keys of row().combinations; track $index) {
			<span class="keys-combination">
				@if ($index > 0) {
					<span class="muted">ou</span>
				}
				@for (key of keys; track key) {
					<kbd class="kbd">{{ key }}</kbd>
				}
			</span>
		}
	`,
})
export class KeyCombinationsView {
	readonly row = input.required<TKeyRow>()
}

@Component({
	selector: 'lx-key-row',
	imports: [KeyCombinationsView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'keys-row', '[attr.data-key-action]': 'row().editable ? row().id : null' },
	template: `
		<span>{{ row().title }}</span>
		@if (row().editable) {
			<button type="button" class="keys-edit" [attr.aria-pressed]="recording()" [attr.data-changed]="row().changed ? '' : null" [attr.aria-label]="'Trocar o atalho de ' + row().title" (click)="start()">
				@if (recording()) {
					Aperte as teclas…
				} @else if (row().combinations.length === 0) {
					<span class="muted">Definir</span>
				} @else {
					<lx-key-combinations [row]="row()" />
				}
			</button>
		} @else {
			<span class="keys-fixed"><lx-key-combinations [row]="row()" /></span>
		}
	`,
})
export class KeyRowView {
	readonly row = input.required<TKeyRow>()
	readonly recording = input.required<boolean>()

	start(): void {
		startRecording(this.row().id)
	}
}

@Component({
	selector: 'lx-keys-guide',
	imports: [KeyRowView, LxAutofocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'keys' },
	template: `
		<div class="keys-top">
			@if (focusSearch()) {
				<input lxAutofocus class="field" type="search" aria-label="Procurar atalho" placeholder="Procurar por ação ou tecla" [value]="query()" (input)="search($any($event.target).value)" />
			} @else {
				<input class="field" type="search" aria-label="Procurar atalho" placeholder="Procurar por ação ou tecla" [value]="query()" (input)="search($any($event.target).value)" />
			}
			<button type="button" class="btn" [disabled]="!changed()" (click)="restore()">Restaurar padrões</button>
		</div>
		<p class="small keys-hint" role="status" [attr.data-problem]="problem() === undefined ? null : ''">{{ hint() }}</p>
		<div class="keys-scroll"><div class="keys-groups">
			@for (group of groups(); track group.title) {
				<section>
					<h3>{{ group.title }}</h3>
					@for (row of group.rows; track row.id) {
						<lx-key-row [row]="row" [recording]="recording() === row.id" />
					}
				</section>
			} @empty {
				<p class="empty">Nenhum atalho encontrado.</p>
			}
		</div></div>
	`,
})
export class KeysGuideView implements OnDestroy {
	readonly focusSearch = input(false)
	readonly groups = fromReactive(shownKeyGroups)
	readonly query = fromReactive(keyQuery)
	readonly recording = fromReactive(recordingAction)
	readonly problem = fromReactive(keyProblem)
	readonly bindings = fromReactive(customBindings)
	readonly changed = computed(() => Object.keys(this.bindings()).length > 0)
	readonly hint = computed(() => this.problem() ?? (this.recording() === undefined ? 'Clique numa combinação com borda para trocar.' : 'Esc desiste, Backspace remove o atalho.'))
	readonly restore = restoreBindings

	ngOnDestroy(): void {
		leaveKeysGuide()
	}

	search(text: string): void {
		keyQuery.set(text)
	}
}
