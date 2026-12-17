import { ChangeDetectionStrategy, Component, input } from '@angular/core'

@Component({
	selector: 'lx-page-header',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div>
			<h1>{{ title() }}</h1>
			<p class="muted small">{{ summary() }}</p>
		</div>
	`,
})
export class PageHeaderView {
	readonly title = input.required<string>()
	readonly summary = input.required<string>()
}
