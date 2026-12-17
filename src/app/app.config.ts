import { ApplicationConfig, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core'
import { CATALOG_ORDER, registerCatalog } from '../atlas/apps/catalog'
import { registerUserApps } from './apps/criador/user-apps'
import { initWallpaper } from '../atlas/core/wallpaper'
import { initThemeEngine } from '../atlas/themes/engine'

export const appConfig: ApplicationConfig = {
	providers: [
		provideBrowserGlobalErrorListeners(),
		provideAppInitializer(() => {
			initThemeEngine()
			initWallpaper()
			registerCatalog(CATALOG_ORDER.map((definition) => definition.id))
			registerUserApps()
		}),
	],
}
