import { ChangeDetectionStrategy, Component } from '@angular/core'
import { DesktopView } from './shell/desktop'

@Component({
	selector: 'app-root',
	imports: [DesktopView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<lx-desktop />`,
})
export class App {}
