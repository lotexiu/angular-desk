import { afterRenderEffect, ChangeDetectionStrategy, Component, ElementRef, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { handleTerminalKey, terminalInput, terminalLines, terminalPrompt } from '@lotexiu/atlas/apps/terminal/state'
import { LxAutofocus } from '../../ui/bindings'

@Component({
	selector: 'lx-terminal',
	imports: [LxAutofocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div #screen class="terminal" (click)="focusField(field)">
			<div role="log" aria-label="Saída do terminal">
				@for (line of lines(); track line.id) {
					<pre [attr.data-kind]="line.kind">@if (line.prompt !== undefined) {<span class="terminal-prompt">{{ line.prompt + ' ' }}</span>}{{ line.text }}</pre>
				}
			</div>
			<div class="terminal-line">
				<span class="terminal-prompt">{{ prompt() }}</span>
				<input #field data-window-keys lxAutofocus aria-label="Comando" autocomplete="off" autocapitalize="off" spellcheck="false" [value]="text()" (input)="type(field.value)" (keydown)="handleKey($event)" />
			</div>
		</div>
	`,
})
export class TerminalView {
	readonly lines = fromReactive(terminalLines)
	readonly text = fromReactive(terminalInput)
	readonly prompt = fromReactive(terminalPrompt)
	readonly screen = viewChild.required<ElementRef<HTMLElement>>('screen')
	readonly handleKey = handleTerminalKey

	constructor() {
		afterRenderEffect(() => {
			this.lines()
			const screen = this.screen().nativeElement
			screen.scrollTo({ top: screen.scrollHeight })
		})
	}

	type(text: string): void {
		terminalInput.set(text)
	}

	focusField(field: HTMLInputElement): void {
		if (window.getSelection()?.isCollapsed !== false) field.focus()
	}
}
