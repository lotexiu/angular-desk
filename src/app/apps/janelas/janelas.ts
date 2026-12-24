import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import type { TManagedWindow } from '@lotexiu/typescript'
import { desk, openApp, windowDesk } from '@lotexiu/atlas/core/desk'
import type { TAppDefinition, TAppWindowData } from '@lotexiu/atlas/core/types'
import { APP_COMPONENTS } from '../app-components'

const CODE = `const desk = new WindowManager({ bounds: deskArea })
desk.open('notas', { size: { width: 420, height: 300 }, data: app })

const frame = desk.get('notas').frame   // WindowFrame
frame.maximize()                          // state() === 'maximized'
frame.startGesture('se', { x, y })        // redimensiona pelo canto
desk.toggle('notas')                      // botão da barra de tarefas`

@Component({
	selector: 'lx-sample-window',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<h2>Janela de exemplo</h2>
			<p class="muted">Arraste pela barra de título, redimensione pelas bordas e cantos, dê duplo clique na barra para maximizar. Pelo teclado, abra o menu da barra de título e escolha Mover ou Redimensionar: as setas ajustam, Enter confirma e Esc desfaz.</p>
		</div>
	`,
})
export class SampleWindowView {}

@Component({
	selector: 'tr[lx-window-row]',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[style.font-weight]': 'active() ? 700 : 400' },
	template: `
		<td class="mono">{{ managed().id }}</td>
		<td><span class="badge" [attr.data-tone]="state() === 'normal' ? 'success' : 'warning'">{{ state() }}</span></td>
		<td class="mono small">{{ rounded(rectangle().x) }}, {{ rounded(rectangle().y) }}</td>
		<td class="mono small">{{ rounded(rectangle().width) }} × {{ rounded(rectangle().height) }}</td>
		<td class="mono small">{{ layer() }}</td>
		<td class="mono small">{{ gesture() ?? '—' }}</td>
		<td class="mono small">{{ placement() ?? '—' }}</td>
		<td class="mono small">{{ workspace() }}</td>
		<td class="row" style="gap: 4px">
			<button class="btn" data-size="small" (click)="focus()">Focar</button>
			<button class="btn" data-size="small" (click)="managed().frame.toggleMaximize()">Max</button>
			<button class="btn" data-size="small" data-kind="danger" (click)="close()">Fechar</button>
		</td>
	`,
})
export class WindowRowView {
	readonly managed = input.required<TManagedWindow<TAppWindowData>>()
	readonly rectangle = track(this.managed, (managed) => managed.frame.frame())
	readonly state = track(this.managed, (managed) => managed.frame.state())
	readonly gesture = track(this.managed, (managed) => managed.frame.gesture())
	readonly layer = track(this.managed, (managed) => desk.layerOf(managed.id))
	readonly active = track(this.managed, (managed) => windowDesk.active()?.id === managed.id)
	readonly placement = track(this.managed, (managed) => windowDesk.placementOf(managed.id))
	readonly workspace = track(this.managed, (managed) => windowDesk.workspaceOf(managed.id))

	rounded(value: number): number {
		return Math.round(value)
	}

	focus(): void {
		windowDesk.focus(this.managed().id)
	}

	close(): void {
		desk.close(this.managed().id)
	}
}

@Component({
	selector: 'lx-window-lab',
	imports: [WindowRowView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<div>
				<h1>Janelas</h1>
				<p class="muted">Cada janela deste desktop é um <span class="mono">WindowFrame</span>; o <span class="mono">WindowManager</span> guarda a ordem, o foco e onde abre a próxima.</p>
			</div>
			<div class="row">
				<button class="btn" data-kind="primary" (click)="openSample()">Abrir janela de exemplo</button>
				<button class="btn" (click)="minimizeAll()">Minimizar todas</button>
				<button class="btn" (click)="arrange('tile')">Lado a lado</button>
				<button class="btn" (click)="arrange('cascade')">Em cascata</button>
				<button class="btn" data-kind="danger" (click)="closeSamples()">Fechar exemplos</button>
			</div>
			<div class="card" style="overflow-x: auto">
				<h3>Janelas abertas ({{ windows().length }}) — ao vivo</h3>
				<table style="width: 100%; border-collapse: collapse; text-align: left">
					<thead class="muted small"><tr><th>id</th><th>estado</th><th>posição</th><th>tamanho</th><th>camada</th><th>gesto</th><th>encaixe</th><th>área</th><th></th></tr></thead>
					<tbody>
						@for (managed of orderedWindows(); track managed.id) {
							<tr lx-window-row [managed]="managed"></tr>
						}
					</tbody>
				</table>
			</div>
			<pre class="code">{{ code }}</pre>
		</div>
	`,
})
export class WindowLabView {
	readonly code = CODE
	readonly windows = fromReactive(desk.windows)
	readonly orderedWindows = computed(() => [...this.windows()].sort((left, right) => left.id.localeCompare(right.id)))
	#counter = 0

	openSample(): void {
		this.#counter += 1
		const definition: TAppDefinition = { id: `exemplo-${this.#counter}`, title: `Janela ${this.#counter}`, summary: '', category: 'janelas', icon: 'StickyNote', size: { width: 360, height: 220 }, libraries: [], helpTopic: 'janelas' }
		APP_COMPONENTS.set(definition.id, SampleWindowView)
		openApp(definition)
	}

	arrange(layout: 'tile' | 'cascade'): void {
		windowDesk.arrange(layout)
	}

	minimizeAll(): void {
		desk.minimizeAll()
	}

	closeSamples(): void {
		this.orderedWindows().filter((managed) => managed.id.startsWith('exemplo-')).forEach((managed) => desk.close(managed.id))
	}
}
