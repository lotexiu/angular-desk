import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { Random, Slider, ticker } from '@lotexiu/typescript'
import { whileElementVisible } from '@lotexiu/atlas/ui/while-visible'
import { PRIORITY_LABELS, Scheduler } from '@lotexiu/atlas/apps/concorrencia/scheduler'
import type { TTask, TTaskPriority } from '@lotexiu/atlas/apps/concorrencia/scheduler'
import { SliderView } from '../../ui/controls'
import { PageHeaderView } from '../../ui/page-header'

const PRIORITIES: readonly TTaskPriority[] = ['high', 'normal', 'low']
const TONES: Readonly<Record<TTaskPriority, string>> = { high: 'danger', normal: 'warning', low: 'success' }

@Component({
	selector: 'lx-task-chip',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="card" style="padding: 8px; min-width: 110px; position: relative; overflow: hidden">
			<div style="position: absolute; inset: 0 auto 0 0; background: var(--accent-soft)" [style.width.%]="progress() * 100"></div>
			<div class="row small" style="position: relative; gap: 6px">
				<span class="mono">#{{ task().id }}</span>
				<span class="badge" [attr.data-tone]="tone()">{{ label() }}</span>
				<span class="muted">{{ (task().duration / 1000).toFixed(1) }} s</span>
			</div>
		</div>
	`,
})
export class TaskChipView {
	readonly task = input.required<TTask>()
	readonly now = input.required<number>()
	readonly tone = computed(() => TONES[this.task().priority])
	readonly label = computed(() => PRIORITY_LABELS[this.task().priority])
	readonly progress = computed(() => {
		const task = this.task()
		if (task.state === 'done') return 1
		if (task.state === 'running' && task.startedAt !== undefined) return Math.max(0, Math.min(1, (this.now() - task.startedAt) / task.duration))
		return 0
	})
}

@Component({
	selector: 'lx-concurrency-lab',
	imports: [PageHeaderView, SliderView, TaskChipView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<lx-page-header title="Concorrência" summary="O Semaphore deixa no máximo N tarefas rodarem ao mesmo tempo; a PriorityQueue decide quem entra primeiro. Com 1 permissão é o comportamento de um Mutex." />
			<div class="card">
				<div class="row"><span class="small muted">Permissões (tarefas ao mesmo tempo)</span><div style="width: 200px"><lx-slider [control]="permitsSlider" label="Permissões" /></div></div>
				<div class="row">
					@for (priority of priorities; track priority) {
						<button class="btn" data-size="small" (click)="addTask(priority)">+ tarefa {{ labels[priority] }}</button>
					}
					<button class="btn" data-size="small" (click)="addRandomTasks()">+ 8 aleatórias</button>
				</div>
			</div>
			<div class="card">
				<h3>Rodando — {{ running().length }} de {{ permits() }}</h3>
				<div class="row">
					@for (task of running(); track task.id) { <lx-task-chip [task]="task" [now]="now()" /> }
					@if (running().length === 0) { <span class="small muted">ninguém rodando</span> }
				</div>
			</div>
			<div class="card">
				<h3>Na fila — {{ queued().length }} (a de maior prioridade sai primeiro, empate pela ordem de chegada)</h3>
				<div class="row">
					@for (task of queued(); track task.id) { <lx-task-chip [task]="task" [now]="now()" /> }
					@if (queued().length === 0) { <span class="small muted">fila vazia</span> }
				</div>
			</div>
			<div class="card">
				<h3>Concluídas</h3>
				<div class="row">
					@for (task of finished(); track task.id) { <lx-task-chip [task]="task" [now]="now()" /> }
				</div>
			</div>
			<pre class="code">{{ code }}</pre>
		</div>
	`,
})
export class ConcurrencyLabView {
	readonly code = 'const semaforo = new Semaphore(2)\nconst fila = new PriorityQueue((a, b) => a.prioridade - b.prioridade)\nconst liberar = semaforo.tryAcquire()\nif (liberar) executar(fila.pop()).finally(liberar)'
	readonly priorities = PRIORITIES
	readonly labels = PRIORITY_LABELS
	readonly permitsSlider = new Slider({ min: 1, max: 5, step: 1, value: 2 })
	readonly permits = fromReactive(this.permitsSlider.value)
	readonly scheduler = new Scheduler(2)
	readonly random = new Random(8)
	readonly tasks = fromReactive(this.scheduler.tasks)
	readonly refresh = ticker(50)
	readonly tick = fromReactive(this.refresh.count)
	readonly now = computed(() => {
		this.tick()
		return performance.now()
	})
	readonly running = computed(() => this.tasks().filter((task) => task.state === 'running'))
	readonly queued = computed(() => this.tasks().filter((task) => task.state === 'queued').sort((left, right) => PRIORITIES.indexOf(left.priority) - PRIORITIES.indexOf(right.priority) || left.id - right.id))
	readonly finished = computed(() => this.tasks().filter((task) => task.state === 'done'))

	constructor() {
		effect(() => this.scheduler.setPermits(this.permits()))
		const stop = whileElementVisible(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => {
			this.refresh.start()
			return this.refresh.stop
		})
		inject(DestroyRef).onDestroy(() => {
			stop()
			this.scheduler.dispose()
		})
	}

	addTask(priority: TTaskPriority): void {
		this.scheduler.add(priority, this.random.int(1200, 3600))
	}

	addRandomTasks(): void {
		for (let index = 0; index < 8; index++) this.addTask(PRIORITIES[this.random.int(0, 2)])
	}
}
