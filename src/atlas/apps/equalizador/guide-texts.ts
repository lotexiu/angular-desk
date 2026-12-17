import type { TBiquadType } from '@lotexiu/typescript'

export const TYPE_GUIDE: Readonly<Record<TBiquadType, { readonly label: string; readonly does: string; readonly reminds: string; readonly goodFor: string }>> = {
	peaking: { label: 'Sino', does: 'Aumenta ou reduz uma região em volta da frequência, em forma de morro ou vale.', reminds: 'Um botão de volume só para um pedaço do som.', goodFor: 'Tirar o “abafado” perto de 300 Hz ou dar clareza em 3 kHz.' },
	lowshelf: { label: 'Prateleira grave', does: 'Sobe ou desce tudo abaixo da frequência.', reminds: 'O botão “Bass”: mais ou menos ronco.', goodFor: 'Dar corpo a um headset magro.' },
	highshelf: { label: 'Prateleira aguda', does: 'Sobe ou desce tudo acima da frequência, como um degrau.', reminds: 'O botão de agudos de um aparelho de som.', goodFor: 'Dar ou tirar brilho.' },
	lowpass: { label: 'Passa-baixa', does: 'Corta o que está acima da frequência.', reminds: 'Música tocando atrás da parede ou debaixo d’água.', goodFor: 'Suavizar chiado muito agudo.' },
	highpass: { label: 'Passa-alta', does: 'Corta o que está abaixo da frequência e deixa o resto passar.', reminds: 'Som de celular, sem graves.', goodFor: 'Limpar o subgrave entre 40 e 100 Hz.' },
	notch: { label: 'Rejeita-faixa', does: 'Abre um buraco fundo numa frequência específica.', reminds: 'Apagar um apito sem mexer no resto.', goodFor: 'Remover um zumbido fixo.' },
	bandpass: { label: 'Passa-faixa', does: 'Deixa passar uma faixa e corta os dois lados.', reminds: 'Rádio antigo, telefone, interfone.', goodFor: 'Efeito de rádio.' },
	allpass: { label: 'Passa-tudo', does: 'Muda só o tempo relativo entre frequências (a fase), sem mudar o volume.', reminds: 'Os mesmos músicos, uns chegando um tiquinho depois.', goodFor: 'Quase nunca é útil em headset.' },
}

export const REGIONS = [
	{ limit: 60, range: '20 a 60 Hz', name: 'Subgrave', description: 'Tremor de subwoofer, mais sentido que ouvido. Headset simples quase não reproduz.' },
	{ limit: 150, range: '60 a 150 Hz', name: 'Grave', description: 'Peso: bumbo, ronco de escapamento.' },
	{ limit: 500, range: '150 a 500 Hz', name: 'Corpo', description: 'Corpo da voz e dos instrumentos. Em excesso soa abafado.' },
	{ limit: 2000, range: '500 Hz a 2 kHz', name: 'Médios', description: 'O miolo. Em excesso soa nasal, de rádio ou lata.' },
	{ limit: 5000, range: '2 a 5 kHz', name: 'Presença', description: 'Clareza das palavras. Em excesso cansa.' },
	{ limit: 9000, range: '5 a 9 kHz', name: 'Sibilância', description: 'Os “sss” e chiados.' },
	{ limit: Infinity, range: '9 a 20 kHz', name: 'Ar', description: 'Brilho e sensação de abertura.' },
] as const

export const regionOf = (frequency: number) => REGIONS.find((region) => frequency < region.limit) ?? REGIONS[REGIONS.length - 1]

export const CONTROL_GUIDE = [
	['Q', 'Alto mexe numa fatia fina; baixo, numa fatia larga. Em passa-alta e passa-baixa, Q alto cria um calombo perto do corte.'],
	['Slope', 'Inclinação. x2, x3 e x4 repetem o filtro e deixam a transição mais abrupta.'],
	['Solo', 'Usa só as bandas em Solo, para entender o que cada uma faz.'],
	['Mute', 'Desliga a banda sem perder o ajuste.'],
	['Entrada', 'Volume antes do equalizador. Reduza quando houver aumentos, para não estourar. “Evitar estouro” calcula um valor.'],
	['Delete', 'Remove a banda em foco na curva ou na tira de bandas. Duplo clique no ponto faz o mesmo.'],
	['Setas', 'Na curva, mudam a frequência e o ganho do ponto em foco.'],
	['Rolagem', 'Sobre a curva, muda o Q da banda selecionada.'],
	['Criar banda', 'Puxe a linha do resultado, ou clique duas vezes num ponto vazio.'],
] as const
