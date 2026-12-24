import { ChangeDetectionStrategy, Component, effect, ElementRef, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { handleLauncherKey, launcherActive, launcherDialog, launcherIndex, launcherQuery, launcherResults, runLauncherResult, searchLauncher } from '@lotexiu/atlas/shell/launcher'
import { LxAutofocus } from '../ui/bindings'
import { IconView } from '../ui/icon'
import { DialogView } from '../ui/overlay-controls'

@Component({
	selector: 'lx-launcher-panel',
	imports: [IconView, LxAutofocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div class="launcher">
			<input lxAutofocus class="field" role="combobox" aria-expanded="true" aria-controls="launcher-list" [attr.aria-activedescendant]="active() < 0 ? null : 'launcher-list-' + active()" aria-label="Procurar em tudo" placeholder="Aplicativos, arquivos, temas, ações ou uma conta" [value]="query()" (input)="search($any($event.target).value)" (keydown)="handleKey($event)" />
			<div #list class="launcher-list" id="launcher-list" role="listbox" aria-label="Resultados">
				@for (result of results(); track result.id; let position = $index) {
					<div [id]="'launcher-list-' + position" role="option" class="launcher-item" [attr.aria-selected]="position === active()" (pointermove)="point(position)" (click)="run(result)">
						<lx-icon [name]="result.icon" [size]="20" />
						<span><strong>{{ result.title }}</strong><span class="muted small">{{ result.detail }}</span></span>
						<span class="badge">{{ result.kind }}</span>
					</div>
				} @empty {
					<p class="empty">Nada encontrado.</p>
				}
			</div>
		</div>
	`,
})
export class LauncherPanelView {
	readonly query = fromReactive(launcherQuery)
	readonly results = fromReactive(launcherResults)
	readonly active = fromReactive(launcherActive)
	readonly list = viewChild.required<ElementRef<HTMLElement>>('list')
	readonly search = searchLauncher
	readonly run = runLauncherResult
	readonly handleKey = handleLauncherKey

	constructor() {
		effect(() => this.list().nativeElement.children[this.active()]?.scrollIntoView({ block: 'nearest' }))
	}

	point(position: number): void {
		launcherIndex.set(position)
	}
}

@Component({
	selector: 'lx-launcher',
	imports: [DialogView, LauncherPanelView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lx-dialog [control]="dialog" title="Procurar" width="min(620px, 94vw)">
			@if (open()) {
				<lx-launcher-panel />
			}
		</lx-dialog>
	`,
})
export class LauncherView {
	readonly dialog = launcherDialog
	readonly open = fromReactive(launcherDialog.value)
}
