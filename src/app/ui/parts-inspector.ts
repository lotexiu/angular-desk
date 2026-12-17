import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { track } from '@lotexiu/angular'

type TPartFactories = Readonly<Record<string, () => unknown>>

type TInspectorSource = { readonly value: () => unknown; readonly parts: TPartFactories }

@Component({
	selector: 'lx-parts-inspector',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid" style="gap: 4px">
			<h3>{{ title() }}</h3>
			<pre class="code" style="max-height: 180px">{{ text() }}</pre>
		</div>
	`,
})
export class PartsInspectorView {
	readonly title = input.required<string>()
	readonly value = input.required<() => unknown>()
	readonly parts = input.required<TPartFactories>()
	readonly source = computed<TInspectorSource>(() => ({ value: this.value(), parts: this.parts() }))
	readonly text = track(this.source, (source) => {
		const attributes = Object.fromEntries(Object.entries(source.parts).map(([name, factory]) => [name, factory()]))
		return JSON.stringify({ value: source.value(), parts: attributes }, null, 1)
	})
}
