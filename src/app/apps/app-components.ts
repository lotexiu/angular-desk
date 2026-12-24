import type { Type } from '@angular/core'
import { ConcurrencyLabView } from './concorrencia/concorrencia'
import { RegistrationFormView } from './formulario/formulario'
import { HistoryLabView } from './historico/historico'
import { MoneyLabView } from './dinheiro/dinheiro'
import { MaskLabView } from './mascaras/mascaras'
import { SearchLabView } from './busca/busca'
import { ControlsLabView } from './controles/controles'
import { CalendarLabView } from './calendario/calendario'
import { HelpView } from './ajuda/ajuda'
import { SettingsLabView } from './configuracoes/configuracoes'
import { WindowLabView } from './janelas/janelas'
import { ClockLabView } from './relogio/relogio'
import { ThemesView } from './temas/temas'
import { FeedbackView } from './feedback/feedback'
import { VirtualLabView } from './virtual/virtual'
import { WallpaperLabView } from './papel-de-parede/papel-de-parede'
import { ViewerLabView } from './visualizador/visualizador'
import { LifeLabView } from './vida/vida'
import { ChartsLabView } from './graficos/graficos'
import { MonitorView } from './monitor/monitor'
import { BrowserLabView } from './navegador/navegador'
import { AppCreatorView } from './criador/criador'
import { EqualizerLabView } from './equalizador/equalizador'
import { VitrineView } from './vitrine/vitrine'
import { FileExplorerView } from './arquivos/arquivos'
import { NotepadView } from './bloco-de-notas/bloco-de-notas'
import { LibraryBookView } from './biblioteca/biblioteca'
import { OrdersTableView } from './tabela/tabela'
import { CalculatorView } from './calculadora/calculadora'
import { CameraView } from './camera/camera'
import { ImageViewerView } from './imagens/imagens'
import { TerminalView } from './terminal/terminal'

export const APP_COMPONENTS = new Map<string, Type<unknown>>([
	['vitrine', VitrineView],
	['controles', ControlsLabView],
	['formulario', RegistrationFormView],
	['mascaras', MaskLabView],
	['busca', SearchLabView],
	['historico', HistoryLabView],
	['dinheiro', MoneyLabView],
	['concorrencia', ConcurrencyLabView],
	['janelas', WindowLabView],
	['temas', ThemesView],
	['ajuda', HelpView],
	['configuracoes', SettingsLabView],
	['calendario', CalendarLabView],
	['relogio', ClockLabView],
	['feedback', FeedbackView],
	['lista-virtual', VirtualLabView],
	['papel-de-parede', WallpaperLabView],
	['visualizador', ViewerLabView],
	['vida', LifeLabView],
	['graficos', ChartsLabView],
	['monitor', MonitorView],
	['navegador', BrowserLabView],
	['criador', AppCreatorView],
	['equalizador', EqualizerLabView],
	['arquivos', FileExplorerView],
	['bloco-de-notas', NotepadView],
	['biblioteca', LibraryBookView],
	['calculadora', CalculatorView],
	['tabela', OrdersTableView],
	['camera', CameraView],
	['imagens', ImageViewerView],
	['terminal', TerminalView],
])
