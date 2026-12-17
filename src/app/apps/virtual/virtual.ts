import { ChangeDetectionStrategy, Component, computed, ElementRef, signal, viewChild } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import { Random, Slider, Switch, Virtualizer, writable } from '@lotexiu/typescript'
import { LxVirtualize } from '../../ui/bindings'
import { SliderView, SwitchView } from '../../ui/controls'

const FIRST_NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Eva', 'Felipe', 'Gabi', 'Hugo', 'Iara', 'João', 'Késia', 'Luan']
const LAST_NAMES = ['Silva', 'Souza', 'Costa', 'Lima', 'Pereira', 'Rocha', 'Alves', 'Melo', 'Dias', 'Nunes']
const FIXED_HEIGHT = 32
const COUNT_STEPS = [1_000, 10_000, 100_000, 1_000_000]

function rowFor(index: number) {
	const random = new Random(index + 1)
	return { name: `${FIRST_NAMES[random.int(0, FIRST_NAMES.length - 1)]} ${LAST_NAMES[random.int(0, LAST_NAMES.length - 1)]}`, score: random.int(0, 1000), height: 28 + random.int(0, 3) * 12 }
}

@Component({
	selector: 'lx-virtual-lab',
	imports: [LxVirtualize, SliderView, SwitchView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: grid; grid-template-rows: auto 1fr; height: 100%">
			<div class="page" style="padding-bottom: 0">
				<div class="row">
					<div class="grow"><h1>Lista virtual</h1><p class="muted small">Só as linhas visíveis existem no DOM. A conta é do <span class="mono">Virtualizer</span>.</p></div>
					<div class="row small"><lx-switch [control]="heightSwitch" label="Alturas variáveis" /> alturas variáveis</div>
				</div>
				<div class="row">
					<span class="small muted">Linhas</span>
					<div style="width: 240px"><lx-slider [control]="countStep" label="Quantidade de linhas" /></div>
				</div>
				<div class="row small">
					<span class="badge">{{ count().toLocaleString('pt-BR') }} linhas</span>
					<span class="badge" data-tone="success">{{ items().length }} no DOM</span>
					<span class="badge">altura total {{ roundedTotal().toLocaleString('pt-BR') }}px</span>
					<span class="badge">rolagem {{ roundedOffset().toLocaleString('pt-BR') }}px</span>
				</div>
				<div class="row">
					<input class="field" style="width: 120px" inputmode="numeric" [value]="target()" (input)="target.set($any($event.target).value)" aria-label="Índice" />
					@for (alignment of alignments; track alignment) {
						<button class="btn" data-size="small" (click)="scrollTo(alignment)">ir ({{ alignment }})</button>
					}
				</div>
			</div>
			<div #container [lxVirtualize]="rows()" style="overflow: auto; margin: var(--gap); border: var(--border-width) solid var(--outline); border-radius: var(--radius)">
				<div [style.height.px]="totalSize()" style="position: relative">
					@for (item of items(); track item.index) {
						<div [style.top.px]="item.start" [style.height.px]="item.size" [style.background]="item.index % 2 ? 'transparent' : 'var(--accent-soft)'" style="position: absolute; left: 0; right: 0; display: flex; align-items: center; gap: 12px; padding: 0 12px; border-bottom: 1px solid var(--outline)">
							<span class="mono muted small" style="width: 80px">#{{ item.index.toLocaleString('pt-BR') }}</span>
							<span class="grow">{{ rowOf(item.index).name }}</span>
							<span class="mono small">{{ rowOf(item.index).score }}</span>
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
export class VirtualLabView {
	readonly alignments = ['start', 'center', 'end'] as const
	readonly countStep = new Slider({ min: 0, max: COUNT_STEPS.length - 1, step: 1, value: 2, format: (value) => COUNT_STEPS[value].toLocaleString('pt-BR') })
	readonly heightSwitch = new Switch({ value: false })
	readonly variable = fromReactive(this.heightSwitch.value)
	readonly step = fromReactive(this.countStep.value)
	readonly container = viewChild<ElementRef<HTMLDivElement>>('container')
	readonly target = signal('5000')
	readonly count = computed(() => COUNT_STEPS[this.step()])
	readonly rows = computed(() => new Virtualizer({ count: writable(() => COUNT_STEPS[this.countStep.value()], () => {}), itemSize: this.variable() ? (index) => rowFor(index).height : FIXED_HEIGHT, overscan: 4 }))
	readonly items = track(this.rows, (rows) => rows.items())
	readonly totalSize = track(this.rows, (rows) => rows.totalSize())
	readonly scrollOffset = track(this.rows, (rows) => rows.scrollOffset())
	readonly roundedTotal = computed(() => Math.round(this.totalSize()))
	readonly roundedOffset = computed(() => Math.round(this.scrollOffset()))

	rowOf(index: number) {
		return rowFor(index)
	}

	scrollTo(alignment: 'start' | 'center' | 'end'): void {
		const offset = this.rows().scrollToIndex(Number(this.target()) || 0, alignment)
		this.container()?.nativeElement.scrollTo({ top: offset })
	}
}
