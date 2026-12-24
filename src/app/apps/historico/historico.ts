import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { PathBuilder, Random, ValueHistory } from '@lotexiu/typescript'
import { IconView } from '../../ui/icon'
import { PageHeaderView } from '../../ui/page-header'

type TShapeKind = 'circle' | 'square' | 'star'
type TShape = { readonly id: number; readonly kind: TShapeKind; readonly x: number; readonly y: number; readonly size: number; readonly color: string }

const COLORS = ['var(--accent)', 'var(--success)', 'var(--warning)', 'var(--danger)']
const KINDS: readonly { readonly kind: TShapeKind; readonly label: string }[] = [{ kind: 'circle', label: 'Círculo' }, { kind: 'square', label: 'Quadrado' }, { kind: 'star', label: 'Estrela' }]
const CANVAS = { width: 520, height: 300 }

@Component({
	selector: 'lx-history-lab',
	imports: [PageHeaderView, IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '(keydown)': 'handleKey($event)', style: 'display: contents' },
	template: `
		<div data-window-keys class="page" tabindex="-1" style="outline: none">
			<lx-page-header title="Histórico" summary="Clique no quadro para desenhar. O ValueHistory guarda cada estado: desfazer e refazer andam pela linha do tempo, e desenhar depois de desfazer descarta o que seria refeito. Com o foco nesta janela, Ctrl+Z desfaz e Ctrl+Y ou Ctrl+Shift+Z refazem." />
			<div class="row">
				@for (option of kinds; track option.kind) {
					<button class="btn" data-size="small" [attr.data-kind]="kind() === option.kind ? 'primary' : null" (click)="kind.set(option.kind)">{{ option.label }}</button>
				}
				<button class="btn" data-size="small" [disabled]="!canUndo()" (click)="history.undo()"><lx-icon name="Undo2" [size]="14" /> Desfazer</button>
				<button class="btn" data-size="small" [disabled]="!canRedo()" (click)="history.redo()"><lx-icon name="Redo2" [size]="14" /> Refazer</button>
				<span class="badge">passo {{ index() + 1 }} de {{ length() }}</span>
			</div>
			<div class="card" style="padding: 0; overflow: hidden">
				<svg [attr.viewBox]="'0 0 ' + canvas.width + ' ' + canvas.height" width="100%" role="img" aria-label="Quadro de desenho" style="display: block; cursor: crosshair; background: color-mix(in srgb, var(--accent) 6%, var(--surface))" (pointerdown)="place($event)">
					@for (shape of shapes(); track shape.id) {
						@switch (shape.kind) {
							@case ('circle') { <circle [attr.cx]="shape.x" [attr.cy]="shape.y" [attr.r]="shape.size" [attr.fill]="shape.color" opacity="0.8" /> }
							@case ('square') { <path [attr.d]="squarePath(shape)" [attr.fill]="shape.color" opacity="0.8" /> }
							@default { <path [attr.d]="starPath(shape)" [attr.fill]="shape.color" opacity="0.8" /> }
						}
					}
				</svg>
			</div>
			<pre class="code">{{ code }}</pre>
		</div>
	`,
})
export class HistoryLabView {
	readonly code = 'const historico = new ValueHistory()\nhistorico.add([...formas, novaForma])\nhistorico.undo()\nhistorico.canRedo()'
	readonly kinds = KINDS
	readonly canvas = CANVAS
	readonly history = new ValueHistory<readonly TShape[]>()
	readonly random = new Random(21)
	readonly kind = signal<TShapeKind>('circle')
	readonly current = fromReactive(this.history.current)
	readonly canUndo = fromReactive(this.history.canUndo)
	readonly canRedo = fromReactive(this.history.canRedo)
	readonly index = fromReactive(this.history.index)
	readonly length = fromReactive(this.history.length)
	readonly shapes = computed<readonly TShape[]>(() => this.current()?.value ?? [])
	#nextIdentifier = 1

	squarePath(shape: TShape): string {
		return PathBuilder.roundedRect(shape.x - shape.size, shape.y - shape.size, shape.size * 2, shape.size * 2, 6)
	}

	starPath(shape: TShape): string {
		return PathBuilder.star({ x: shape.x, y: shape.y }, 5, shape.size * 1.3, shape.size * 0.55)
	}

	handleKey(event: KeyboardEvent): void {
		if (!event.ctrlKey && !event.metaKey) return
		const key = event.key.toLowerCase()
		if (key !== 'z' && key !== 'y') return
		event.preventDefault()
		if (key === 'y' || event.shiftKey) this.history.redo()
		else this.history.undo()
	}

	place(event: PointerEvent): void {
		const bounds = (event.currentTarget as SVGElement).getBoundingClientRect()
		const shape: TShape = {
			id: this.#nextIdentifier++,
			kind: this.kind(),
			x: ((event.clientX - bounds.left) / bounds.width) * CANVAS.width,
			y: ((event.clientY - bounds.top) / bounds.height) * CANVAS.height,
			size: this.random.int(14, 30),
			color: COLORS[this.random.int(0, COLORS.length - 1)],
		}
		this.history.add([...this.shapes(), shape])
	}
}
