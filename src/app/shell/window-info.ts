import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { describeLibrary } from '../../atlas/core/library-info'
import { profileSnapshot } from '../../atlas/core/profiles'
import type { TAppDefinition } from '../../atlas/core/types'

@Component({
	selector: 'lx-window-info',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<aside class="window-info" [attr.aria-label]="'O que ' + app().title + ' usa'">
			<h3>O que esta janela usa</h3>
			<div class="grid" style="gap: 8px">
				@for (library of libraries(); track library.name) {
					<div class="grid" style="gap: 2px">
						<div class="row" style="gap: 6px">
							<span class="badge mono">{{ library.name }}</span>
							@if (library.info) {
								<span class="small muted">{{ library.info.package }}</span>
							}
						</div>
						@if (library.info) {
							<span class="small">{{ library.info.summary }}</span>
						}
					</div>
				}
			</div>
			<h3>Desempenho desta janela</h3>
			<div class="row small">
				<span class="badge">renders: {{ profile()?.renders ?? 0 }}</span>
				<span class="badge">última {{ profile() ? profile()!.lastMilliseconds.toFixed(1) + ' ms' : '—' }}</span>
				<span class="badge">média {{ average() === undefined ? '—' : average()!.toFixed(1) + ' ms' }}</span>
			</div>
		</aside>
	`,
})
export class WindowInfoView {
	readonly app = input.required<TAppDefinition>()
	readonly snapshot = fromReactive(profileSnapshot)
	readonly profile = computed(() => this.snapshot().get(this.app().id))
	readonly average = computed(() => {
		const profile = this.profile()
		return profile === undefined || profile.renders === 0 ? undefined : profile.totalMilliseconds / profile.renders
	})
	readonly libraries = computed(() => this.app().libraries.map((name) => ({ name, info: describeLibrary(name) })))
}
