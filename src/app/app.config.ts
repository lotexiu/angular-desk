import { ApplicationConfig, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core'
import { CATALOG_ORDER, registerCatalog } from '@lotexiu/atlas/apps/catalog'
import { registerUserApps } from '@lotexiu/atlas/apps/criador/user-apps'
import { initWallpaper } from '@lotexiu/atlas/core/wallpaper'
import { startSession } from '@lotexiu/atlas/shell/session'
import { startSystem } from '@lotexiu/atlas/system/start'
import { initThemeEngine } from '@lotexiu/atlas/themes/engine'

export const appConfig: ApplicationConfig = {
	providers: [
		provideBrowserGlobalErrorListeners(),
		provideAppInitializer(() => {
			initThemeEngine()
			initWallpaper()
			registerCatalog(CATALOG_ORDER.map((definition) => definition.id))
			registerUserApps()
			startSession('angular')
			startSystem()
		}),
	],
}
