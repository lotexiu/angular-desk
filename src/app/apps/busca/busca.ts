import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { AhoCorasick, StringUtils, Switch } from '@lotexiu/typescript'
import { SwitchView } from '../../ui/controls'
import { PageHeaderView } from '../../ui/page-header'

const SAMPLE = `A biblioteca separa o que é lógica do que é aparência. O controle headless guarda o estado, as regras e os atributos de acessibilidade; quem desenha é a aplicação. Assim a mesma janela, o mesmo menu e o mesmo formulário aparecem de formas diferentes em cada tema, sem repetir a lógica. O sinal avisa quem depende dele, a escala converte números em posições, o caminho desenha a curva e a mola dá peso ao movimento. Tudo isso roda sem tocar no DOM, exceto na camada que escuta ponteiro, foco e rolagem.`
const DEFAULT_TERMS = 'controle, sinal, janela, aparência, mola'
const TERM_COLORS = ['var(--accent-soft)', 'color-mix(in srgb, var(--success) 35%, transparent)', 'color-mix(in srgb, var(--warning) 40%, transparent)', 'color-mix(in srgb, var(--danger) 30%, transparent)']

type TPiece = { readonly text: string; readonly patternId?: number }

@Component({
	selector: 'lx-search-lab',
	imports: [PageHeaderView, SwitchView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<lx-page-header title="Busca em texto" summary="O AhoCorasick procura todas as palavras de uma vez, em uma só passada pelo texto. StringUtils.noAccent permite achar “aparencia” em “aparência”." />
			<div class="card">
				<label class="grid" style="gap: 4px">
					<span class="small muted">Palavras, separadas por vírgula</span>
					<input class="field" [value]="rawTerms()" (input)="rawTerms.set($any($event.target).value)" aria-label="Palavras procuradas" />
				</label>
				<div class="row small"><lx-switch [control]="accentSwitch" label="Ignorar acentos e maiúsculas" /> ignorar acentos e maiúsculas</div>
				<div class="row small">
					@for (term of terms(); track term; let index = $index) {
						<span class="badge" [style.background]="color(index)">{{ term }}: {{ counts()[index] }}</span>
					}
					<span class="badge">{{ result().matches.length }} ocorrências em {{ result().milliseconds.toFixed(3) }} ms</span>
				</div>
			</div>
			<div class="card" style="display: block; line-height: 1.8">
				@for (piece of pieces(); track $index) {
					@if (piece.patternId === undefined) {
						<span>{{ piece.text }}</span>
					} @else {
						<mark style="color: inherit; border-radius: 4px; padding: 0 2px" [style.background]="color(piece.patternId)">{{ piece.text }}</mark>
					}
				}
			</div>
			<pre class="code">{{ code }}</pre>
		</div>
	`,
})
export class SearchLabView {
	readonly code = "const automato = AhoCorasick.compile('controle', 'sinal', 'janela')\nautomato.scan(texto)   // [{ patternId, start, end }]"
	readonly rawTerms = signal(DEFAULT_TERMS)
	readonly accentSwitch = new Switch({ value: true })
	readonly ignoreAccents = fromReactive(this.accentSwitch.value)
	readonly terms = computed(() => this.rawTerms().split(',').map((term) => term.trim()).filter((term) => term.length > 0))
	readonly result = computed(() => {
		const fold = (text: string) => (this.ignoreAccents() ? StringUtils.noAccent(text).toLowerCase() : text)
		const automaton = AhoCorasick.compile(...this.terms().map(fold))
		const started = performance.now()
		const matches = automaton.scan(fold(SAMPLE))
		return { matches, milliseconds: performance.now() - started }
	})
	readonly counts = computed(() => this.terms().map((_term, patternId) => this.result().matches.filter((match) => match.patternId === patternId).length))
	readonly pieces = computed(() => {
		const pieces: TPiece[] = []
		let cursor = 0
		for (const match of [...this.result().matches].sort((left, right) => left.start - right.start)) {
			if (match.start < cursor) continue
			if (match.start > cursor) pieces.push({ text: SAMPLE.slice(cursor, match.start) })
			pieces.push({ text: SAMPLE.slice(match.start, match.end), patternId: match.patternId })
			cursor = match.end
		}
		pieces.push({ text: SAMPLE.slice(cursor) })
		return pieces
	})

	color(index: number): string {
		return TERM_COLORS[index % TERM_COLORS.length]
	}
}
