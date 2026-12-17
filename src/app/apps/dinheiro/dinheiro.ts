import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core'
import { Decimal } from '@lotexiu/typescript'
import { PageHeaderView } from '../../ui/page-header'

type TLine = { readonly name: string; readonly price: string; readonly quantity: number }

const INITIAL_LINES: readonly TLine[] = [{ name: 'Caderno', price: '19.90', quantity: 3 }, { name: 'Caneta', price: '4.35', quantity: 10 }, { name: 'Mochila', price: '129.99', quantity: 1 }, { name: 'Régua', price: '0.10', quantity: 3 }]
const MONEY_SCALE = 2
const PEOPLE = ['Ana', 'Bruno', 'Carla']
const CURRENCY = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

const readAmount = (text: string) => {
	const amount = Decimal.tryParse(text.trim().replace(',', '.'))
	return amount === undefined || amount.lessThan(0) ? undefined : amount
}

@Component({
	selector: 'lx-money-lab',
	imports: [PageHeaderView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<lx-page-header title="Dinheiro exato" summary="O número comum do JavaScript erra contas simples (0,1 + 0,2). O Decimal calcula em base 10, com arredondamento explícito e divisão sem perder centavos." />
			<div class="card">
				@for (line of lines(); track line.name; let position = $index) {
					<div class="row" style="gap: 8px">
						<span class="grow">{{ line.name }}</span>
						<input class="field" style="width: 90px" inputmode="decimal" [attr.aria-invalid]="isInvalid(line.price)" [attr.aria-label]="'Preço de ' + line.name" [style.border-color]="isInvalid(line.price) ? 'var(--danger)' : null" [value]="line.price" (input)="changePrice(position, $any($event.target).value)" />
						<span class="muted small">×</span>
						<input class="field" style="width: 60px" inputmode="numeric" [attr.aria-label]="'Quantidade de ' + line.name" [value]="line.quantity" (input)="changeQuantity(position, $any($event.target).value)" />
					</div>
				}
				<label class="row small">
					<span style="width: 120px">Desconto (%)</span>
					<input class="field" style="width: 90px" inputmode="decimal" aria-label="Desconto em porcentagem" [attr.aria-invalid]="invalidDiscount()" [style.border-color]="invalidDiscount() ? 'var(--danger)' : null" [value]="discount()" (input)="discount.set($any($event.target).value)" />
				</label>
				@if (invalidPrices().length > 0 || invalidDiscount()) {
					<p class="small" role="alert" style="color: var(--danger)">
						@if (invalidPrices().length > 0) { Preço inválido em {{ invalidPrices().join(', ') }}: entra como zero. }
						@if (invalidDiscount()) { Desconto inválido: entra como zero. }
					</p>
				}
			</div>
			<div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr))">
				<div class="card stat"><span class="muted small">Decimal (exato)</span><strong class="mono">{{ money(result().exactTotal) }}</strong></div>
				<div class="card stat"><span class="muted small">Number (ponto flutuante)</span><strong class="mono">R$ {{ result().floatTotal }}</strong></div>
				<div class="card stat"><span class="muted small">Subtotal / desconto</span><strong class="mono" style="font-size: 15px">{{ money(result().exactSubtotal) }} / {{ money(result().exactDiscount) }}</strong></div>
			</div>
			<div class="card">
				<h3>Dividir a conta em {{ people.length }} sem perder centavo (Decimal.allocate)</h3>
				<div class="row">
					@for (share of result().shares; track $index; let index = $index) {
						<span class="badge">{{ people[index] }}: {{ money(share) }}</span>
					}
					<span class="badge" data-tone="success">soma: {{ money(sharesTotal()) }}</span>
				</div>
			</div>
			<pre class="code">{{ code }}</pre>
		</div>
	`,
})
export class MoneyLabView {
	readonly code = "Decimal.parse('0.1').add('0.2').toString()   // \"0.3\"\n0.1 + 0.2                                   // 0.30000000000000004\nDecimal.allocate(total, [1, 1, 1], 2)"
	readonly people = PEOPLE
	readonly lines = signal<readonly TLine[]>(INITIAL_LINES)
	readonly discount = signal('7.5')
	readonly invalidPrices = computed(() => this.lines().filter((line) => readAmount(line.price) === undefined).map((line) => line.name))
	readonly invalidDiscount = computed(() => readAmount(this.discount()) === undefined)
	readonly result = computed(() => {
		const lines = this.lines()
		const exactSubtotal = Decimal.sum(lines.map((line) => (readAmount(line.price) ?? Decimal.from(0)).multiply(line.quantity)))
		const percentage = readAmount(this.discount()) ?? Decimal.from(0)
		const exactDiscount = exactSubtotal.multiply(percentage).divide(100, MONEY_SCALE + 2)
		const exactTotal = exactSubtotal.subtract(exactDiscount).toScale(MONEY_SCALE)
		const floatOf = (text: string) => readAmount(text)?.toNumber() ?? 0
		const floatSubtotal = lines.reduce((sum, line) => sum + floatOf(line.price) * line.quantity, 0)
		const floatTotal = floatSubtotal - (floatSubtotal * floatOf(this.discount())) / 100
		const shares = Decimal.allocate(exactTotal, PEOPLE.map(() => 1), MONEY_SCALE)
		return { exactSubtotal, exactDiscount, exactTotal, floatTotal, shares }
	})
	readonly sharesTotal = computed(() => Decimal.sum(this.result().shares))

	money(amount: Decimal): string {
		return CURRENCY.format(amount.toNumber())
	}

	isInvalid(price: string): boolean {
		return readAmount(price) === undefined
	}

	changePrice(position: number, price: string): void {
		this.lines.set(this.lines().map((line, index) => (index === position ? { ...line, price } : line)))
	}

	changeQuantity(position: number, text: string): void {
		this.lines.set(this.lines().map((line, index) => (index === position ? { ...line, quantity: Math.max(0, Math.trunc(Number(text) || 0)) } : line)))
	}
}
