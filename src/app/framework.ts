import { createFeedbackTargets } from '@lotexiu/atlas/apps/feedback/issue'
import { createHelpTopics } from '@lotexiu/atlas/apps/help/topics'
import type { TFramework } from '@lotexiu/atlas/core/framework'
import { createLibraryDescriber } from '@lotexiu/atlas/core/library-info'

const FRAMEWORK: TFramework = {
	id: 'angular',
	name: 'Angular',
	reactiveReader: { name: 'fromReactive', summary: 'Transforma um signal da lib em signal do Angular, para ler no template.' },
	help: {
		adapterRole: 'fromReactive, track e a diretiva lxPart, que ligam tudo ao Angular.',
		readingParagraph: 'Em componentes, leia com fromReactive(signal): ele devolve um signal do Angular que acompanha o da lib.',
		readingCode: 'const value = fromReactive(double)',
		lifecycleSection: { heading: 'Cuidado com o ciclo de vida', paragraphs: ['fromReactive e track se inscrevem na criação e cancelam a inscrição quando o componente é destruído; por isso são chamados em contexto de injeção (campo da classe ou construtor) e nunca dentro de um método qualquer.'] },
		windowBinding: 'No Angular, a diretiva lxPart aplica os atributos de cada parte e o componente chama GestureUtils.windowFrame depois de renderizar.',
		windowCode: `const parar = GestureUtils.windowFrame(raiz, frame)
<header [lxPart]="frame" partName="titlebar">…</header>`,
		controlCode: '<div [lxPart]="volume" partName="thumb" [lxKeys]="volume"></div>',
		virtualCode: 'const parar = ScrollUtils.virtualize(rows, elementoDeRolagem)',
		panZoomBinding: 'o componente só chama essa função ao ser criado',
		panZoomCode: 'const parar = GestureUtils.panZoom(elementoDaVista, view)',
	},
}

export const HELP_TOPICS = createHelpTopics(FRAMEWORK)
export const HELP_BY_ID = new Map(HELP_TOPICS.map((topic) => [topic.id, topic]))
export const FEEDBACK_TARGETS = createFeedbackTargets(FRAMEWORK)
export const describeLibrary = createLibraryDescriber(FRAMEWORK)
