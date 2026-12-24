import { ChangeDetectionStrategy, Component, input } from '@angular/core'

@Component({
	selector: 'lx-setting',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="row">
			<span class="small settings-label">{{ label() }}</span>
			<div class="grow"><ng-content /></div>
		</div>
	`,
})
export class SettingView {
	readonly label = input.required<string>()
}
