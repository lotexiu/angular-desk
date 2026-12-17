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
import { VitrineView } from './vitrine/vitrine'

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
])
