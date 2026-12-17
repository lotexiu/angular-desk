export const FEEDBACK_KINDS = [
	{ value: 'bug', label: 'Problema', prefix: 'Problema', template: '**O que aconteceu**\n\n\n**O que eu esperava**\n\n\n**Passos para reproduzir**\n1. ' },
	{ value: 'idea', label: 'Sugestão', prefix: 'Sugestão', template: '**A ideia**\n\n\n**Onde ajudaria**\n' },
	{ value: 'question', label: 'Dúvida', prefix: 'Dúvida', template: '' },
] as const

export const FEEDBACK_TARGETS = [
	{ value: 'angular-desk', label: 'A vitrine (angular-desk)' },
	{ value: 'typescript', label: 'Biblioteca @lotexiu/typescript' },
	{ value: 'dom', label: 'Biblioteca @lotexiu/dom' },
	{ value: 'angular', label: 'Biblioteca @lotexiu/angular' },
	{ value: 'br', label: 'Biblioteca @lotexiu/br' },
] as const

export function issueAddress(repository: string, title: string, body: string): string {
	const query = new URLSearchParams({ title, body })
	return `https://github.com/lotexiu/${repository}/issues/new?${query.toString()}`
}
