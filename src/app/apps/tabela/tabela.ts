import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { fromReactive, track } from '@lotexiu/angular'
import type { TOrder } from '@lotexiu/atlas/apps/tabela/orders'
import { COLUMNS, createTable, STATUS_TONES, textOfCell } from '@lotexiu/atlas/apps/tabela/state'
import type { TColumn, TTable } from '@lotexiu/atlas/apps/tabela/state'
import { SelectView } from '../../ui/choice-controls'
import { IconView } from '../../ui/icon'
import { PaginationView } from '../../ui/navigation-controls'

const SORT_ICONS = { ascending: 'ArrowUp', descending: 'ArrowDown', none: 'ArrowUpDown' }

@Component({
	selector: 'th[lxOrdersColumn]',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[attr.aria-sort]': 'sorting()', '[attr.data-alignment]': 'column().alignment ?? null' },
	template: `<button type="button" (click)="table().sortBy(column().key)">{{ column().label }} <lx-icon [name]="icon()" [size]="13" [style.opacity]="sorting() === 'none' ? 0.35 : 1" /></button>`,
})
export class OrdersColumnView {
	readonly table = input.required<TTable>()
	readonly column = input.required<(typeof COLUMNS)[number]>({ alias: 'lxOrdersColumn' })
	readonly sorting = track(this.table, (table) => table.ariaSortOf(this.column().key))
	readonly icon = computed(() => SORT_ICONS[this.sorting()])
}

@Component({
	selector: 'lx-orders-table',
	imports: [IconView, OrdersColumnView, PaginationView, SelectView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div class="orders">
			<div class="row">
				<label class="search-field grow">
					<lx-icon name="Search" [size]="14" />
					<input class="field" type="search" placeholder="Cliente, UF, situação ou data" aria-label="Buscar pedidos" [value]="query()" (input)="table.search($any($event.target).value)" />
				</label>
				<div style="width: 150px"><lx-select [control]="table.pageSizes" label="Pedidos por página" /></div>
			</div>
			<div class="row" role="status">
				<span class="grow small"><strong>{{ summary().count }}</strong> {{ summary().isSelection ? 'marcados' : 'pedidos' }}, somando <strong>{{ summary().total }}</strong></span>
				@if (summary().isSelection) {
					<button type="button" class="btn" data-size="small" (click)="table.marked.clear()"><lx-icon name="X" [size]="14" /> Desmarcar</button>
				}
				<button type="button" class="btn" data-size="small" [disabled]="summary().count === 0" (click)="table.download()"><lx-icon name="Download" [size]="14" /> Baixar CSV</button>
			</div>
			<div class="orders-scroll">
				<table>
					<thead>
						<tr>
							<th class="orders-mark"><input type="checkbox" aria-label="Marcar a página inteira" [checked]="pageMark() === 'all'" [indeterminate]="pageMark() === 'some'" (change)="table.togglePage()" /></th>
							@for (column of columns; track column.key) {
								<th [lxOrdersColumn]="column" [table]="table"></th>
							}
						</tr>
					</thead>
					<tbody>
						@for (order of rows(); track order.id) {
							<tr [attr.data-marked]="marked().includes(order.id)" (click)="table.marked.toggle(order.id)">
								<td class="orders-mark"><input type="checkbox" [attr.aria-label]="'Marcar pedido ' + order.id" [checked]="marked().includes(order.id)" (click)="$event.stopPropagation()" (change)="table.marked.toggle(order.id)" /></td>
								@for (column of columns; track column.key) {
									<td [attr.data-alignment]="column.alignment ?? null">
										@if (column.key === 'status') {
											<span class="badge" [attr.data-tone]="tones[order.status] ?? null">{{ order.status }}</span>
										} @else {
											{{ textOf(order, column.key) }}
										}
									</td>
								}
							</tr>
						}
					</tbody>
				</table>
				@if (rows().length === 0) {
					<p class="empty">Nenhum pedido combina com “{{ query() }}”.</p>
				}
			</div>
			<lx-pagination [control]="table.pages" label="Páginas de pedidos" />
		</div>
	`,
})
export class OrdersTableView {
	readonly table = createTable()
	readonly columns = COLUMNS
	readonly tones = STATUS_TONES
	readonly query = fromReactive(this.table.query)
	readonly rows = fromReactive(this.table.rows)
	readonly marked = fromReactive(this.table.marked)
	readonly pageMark = fromReactive(this.table.pageMark)
	readonly summary = fromReactive(this.table.summary)

	textOf(order: TOrder, column: TColumn): string {
		return textOfCell(order, column)
	}
}
