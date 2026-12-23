import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import { windowDesk, WORKSPACES } from '@lotexiu/atlas/core/desk'
import { chooseFromOverview, openWorkspaceFromOverview, overviewDialog } from '@lotexiu/atlas/shell/overview'
import { DialogView } from '../ui/overlay-controls'
import { WindowCardView } from '../ui/window-card'

@Component({
	selector: 'lx-overview-area',
	imports: [WindowCardView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section [attr.aria-label]="'Área ' + workspace()">
			<button type="button" class="btn" data-size="small" [attr.data-kind]="current() ? 'primary' : null" (click)="open()">Área {{ workspace() }}</button>
			<div class="overview-windows">
				@for (managed of windows(); track managed.id) {
					<lx-window-card [managed]="managed" [chosen]="managed.id === active()?.id" (choose)="choose(managed.id)" />
				} @empty {
					<span class="muted small">Nenhuma janela.</span>
				}
			</div>
		</section>
	`,
})
export class OverviewAreaView {
	readonly workspace = input.required<string>()
	readonly windows = track(this.workspace, (workspace) => windowDesk.windowsIn(workspace))
	readonly currentWorkspace = fromReactive(windowDesk.workspace)
	readonly current = computed(() => this.currentWorkspace() === this.workspace())
	readonly active = fromReactive(windowDesk.active)
	readonly choose = chooseFromOverview

	open(): void {
		openWorkspaceFromOverview(this.workspace())
	}
}

@Component({
	selector: 'lx-window-overview',
	imports: [DialogView, OverviewAreaView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lx-dialog [control]="dialog" title="Visão geral das janelas" description="Clique para ir até a janela; o botão direito abre as ações dela." width="min(880px, 92vw)">
			<div class="overview-areas" style="width: 100%">
				@for (workspace of workspaces; track workspace) {
					<lx-overview-area [workspace]="workspace" />
				}
			</div>
		</lx-dialog>
	`,
})
export class WindowOverviewView {
	readonly dialog = overviewDialog
	readonly workspaces = WORKSPACES
}
