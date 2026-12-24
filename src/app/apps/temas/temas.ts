import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { ColorUtils, Form, Slider, Switch, Theme, writable } from '@lotexiu/typescript'
import type { TColor, ThemeStyle } from '@lotexiu/typescript'
import { APP_BY_ID } from '@lotexiu/atlas/apps/registry'
import { openApp } from '@lotexiu/atlas/core/desk'
import { chooseEffect, EFFECT_CHOICES, mouseEffect, NO_EFFECT } from '@lotexiu/atlas/effects/registry'
import { chooseAccent, deskTheme, selectStyle, setMode, styleInfos } from '@lotexiu/atlas/themes/engine'
import { DESK_STYLES } from '@lotexiu/atlas/themes/styles/definitions'
import { FormControlView, SliderView, SwitchView } from '../../ui/controls'
import { IconView } from '../../ui/icon'
import type { TStyleInfo } from '@lotexiu/atlas/themes/types'
import { INITIAL_PREVIEW_COUNT, mountPreview, PREVIEW_HEIGHT } from '@lotexiu/atlas/apps/temas/preview'
import { createProgressiveCount } from '@lotexiu/atlas/ui/progressive-count'

const SWATCHES = ['#7c5cff', '#3b82f6', '#1fb5d6', '#27d65a', '#9bbc0f', '#f5b82e', '#ff5a36', '#f06292', '#ff2bd6', '#a1a1aa']

function styleFor(identifier: string): ThemeStyle {
	return (DESK_STYLES.find((entry) => entry.style.name === identifier) ?? DESK_STYLES[0]).style as ThemeStyle
}

@Component({
	selector: 'lx-accent-picker',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="row" style="gap: 8px">
			@for (swatch of swatches; track swatch) {
				<button
					type="button"
					style="width: 24px; height: 24px; border-radius: 50%; cursor: pointer; padding: 0"
					[attr.aria-label]="'Usar ' + swatch"
					[attr.aria-pressed]="isCurrent(swatch)"
					[style.border]="isCurrent(swatch) ? '3px solid var(--text)' : '2px solid var(--outline)'"
					[style.background]="swatch"
					(click)="choose(swatch)"
				></button>
			}
			<label class="row small" style="gap: 6px">
				<input type="color" aria-label="Outra cor" style="width: 32px; height: 28px; padding: 0; border: var(--border-width) solid var(--outline); background: transparent; border-radius: var(--radius); cursor: pointer" [value]="current()" (input)="choose($any($event.target).value)" />
				outra
			</label>
			<span class="badge mono">{{ current() }}</span>
			<button class="btn" data-size="small" (click)="reset()">Voltar à cor do estilo</button>
		</div>
	`,
})
export class AccentPickerView {
	readonly swatches = SWATCHES
	readonly roles = fromReactive(deskTheme.roles)
	readonly current = computed(() => ColorUtils.toHex((this.roles() as Record<string, TColor>)['accent']))

	isCurrent(swatch: string): boolean {
		return swatch.toLowerCase() === this.current().toLowerCase()
	}

	choose(hex: string): void {
		chooseAccent(hex)
	}

	reset(): void {
		chooseAccent(undefined)
	}
}

@Component({
	selector: 'lx-effect-picker',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid" style="gap: 8px">
			<div class="row" style="gap: 4px">
				@for (choice of choices; track choice.id) {
					<button class="btn" data-size="small" [attr.data-kind]="choice.id === current() ? 'primary' : null" (click)="choose(choice.id)">{{ choice.label }}</button>
				}
			</div>
			<p class="small muted">{{ selected().description }}</p>
			<div class="row small">
				@for (library of selected().libraries; track library) {
					<span class="badge">{{ library }}</span>
				}
			</div>
		</div>
	`,
})
export class EffectPickerView {
	readonly choices: readonly { id: string; label: string; description: string; libraries: readonly string[] }[] = [{ id: NO_EFFECT, label: 'Nenhum', description: 'Sem física no fundo.', libraries: [] }, ...EFFECT_CHOICES]
	readonly current = fromReactive(mouseEffect)
	readonly selected = computed(() => this.choices.find((choice) => choice.id === this.current()) ?? this.choices[0])

	choose(identifier: string): void {
		chooseEffect(identifier)
	}
}

@Component({
	selector: 'lx-style-preview',
	imports: [IconView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			#host
			class="style-preview"
			[attr.data-style]="style().name"
			[attr.data-mode]="mode()"
			data-animated="false"
			[style]="containerStyle()"
		>
			<div class="preview-backdrop"></div>
			<div class="window" style="left: 18px; top: 22px; right: 18px; bottom: 20px" [style.font-family]="tokens()['font']" data-active="">
				<div class="preview-frame" style="display: contents"></div>
				<div class="titlebar" style="cursor: default"><span class="window-title"><lx-icon name="Folder" [size]="14" /> Janela</span></div>
				<div class="window-body" style="padding: 8px; display: flex; gap: 6px; align-items: center">
					<span class="btn" data-kind="primary" data-size="small"><lx-icon name="Sparkles" [size]="12" /> Ação</span>
					<span class="btn" data-size="small">Outra</span>
					<span class="badge">badge</span>
				</div>
			</div>
		</div>
	`,
})
export class StylePreviewView {
	readonly host = viewChild.required<ElementRef<HTMLElement>>('host')
	readonly style = input.required<ThemeStyle>()
	readonly mode = fromReactive(deskTheme.mode)
	readonly tokens = computed(() => new Theme<ThemeStyle>({ style: this.style(), mode: this.mode() }).tokens() as Record<string, string>)
	readonly containerStyle = computed(() => {
		const tokens = this.tokens()
		const variables = Object.entries(tokens).map(([name, value]) => `--${name}: ${value}`).join('; ')
		return `${variables}; height: ${PREVIEW_HEIGHT}px; background: ${tokens['bg']}; border-radius: var(--radius); font-family: ${tokens['font']}`
	})

	constructor() {
		effect((onCleanup) => onCleanup(mountPreview(this.host().nativeElement, this.style().components as TStyleInfo, this.mode())))
	}
}

@Component({
	selector: 'lx-adjustments-form',
	imports: [FormControlView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="card">
			<h3>Ajustes do estilo — gerados por um Form</h3>
			@for (entry of entries(); track entry.identifier) {
				<div class="row">
					<span class="small" style="width: 140px">{{ entry.label }}</span>
					<div class="grow"><lx-form-control [control]="entry.control" [label]="entry.identifier" /></div>
				</div>
			}
		</div>
	`,
})
export class AdjustmentsFormView {
	readonly style = input.required<ThemeStyle>()
	readonly form = computed(() => new Form({
		definitions: this.style().adjustments,
		values: writable(() => deskTheme.activeAdjustments() as never, (next) => deskTheme.setAdjustments(next as never)),
	}))
	readonly entries = computed(() => Object.entries(this.form().controls as Record<string, unknown>).map(([identifier, control]) => ({ identifier, control, label: (this.style().adjustments as Record<string, { label?: string }>)[identifier].label ?? identifier })))
}

@Component({
	selector: 'lx-themes',
	imports: [StylePreviewView, SwitchView, SliderView, AccentPickerView, EffectPickerView, AdjustmentsFormView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<div><h1>Temas</h1><p class="muted">Cada estilo é um <span class="mono">ThemeStyle</span>: paletas, papéis de cor com contraste exigido, ajustes e tokens. A lib gera as variáveis CSS; o resto é CSS comum.</p></div>
			<div class="grid" style="grid-template-columns: repeat(auto-fill, minmax(230px, 1fr))">
				@for (info of infos; track info.id; let position = $index) {
					<article class="card" [style.border-color]="info.id === style().name ? 'var(--accent)' : null">
						@if (position < mountedPreviews()) {
							<lx-style-preview [style]="styleFor(info.id)" />
						} @else {
							<div [style.height.px]="previewHeight" aria-hidden="true"></div>
						}
						<div class="row"><h2 class="grow">{{ info.label }}</h2>@if (info.id === style().name) {<span class="badge" data-tone="success">em uso</span>}</div>
						<p class="muted small">{{ info.description }}</p>
						<p class="small"><span class="muted">Inspiração:</span> {{ info.inspiration }}</p>
						<button class="btn" data-size="small" [attr.data-kind]="info.id === style().name ? null : 'primary'" [disabled]="info.id === style().name" (click)="use(info.id)">Usar</button>
					</article>
				}
			</div>
			<div class="card">
				<h3>Cor e modo</h3>
				<div class="row"><span class="small" style="width: 140px">Modo escuro</span><lx-switch [control]="darkMode" label="Modo escuro" /></div>
				<div class="row"><span class="small" style="width: 140px">Contraste</span><div class="grow"><lx-slider [control]="contrast" label="Contraste" /></div></div>
				<div class="row">
					<span class="small" style="width: 140px">Cor de destaque</span>
					<lx-accent-picker />
				</div>
				<div class="row">
					<span class="small" style="width: 140px">A partir de uma imagem</span>
					<button class="btn" data-size="small" (click)="openWallpaper()">Abrir o papel de parede</button>
				</div>
			</div>
			<div class="card">
				<h3>Efeito do mouse (física)</h3>
				<lx-effect-picker />
			</div>
			<lx-adjustments-form [style]="style()" />
			<div class="card">
				<h3>Verificação de contraste (Theme.checks)</h3>
				<div class="row" style="gap: 6px">
					@for (check of checks(); track check.role) {
						<span class="badge" [attr.data-tone]="check.passed ? 'success' : 'danger'">{{ check.role }} {{ check.passed ? '✓' : '✗' }}</span>
					}
				</div>
				<p class="small muted">{{ summary() }}</p>
			</div>
		</div>
	`,
})
export class ThemesView {
	readonly infos = styleInfos
	readonly previewHeight = PREVIEW_HEIGHT
	readonly previews = createProgressiveCount(styleInfos.length, INITIAL_PREVIEW_COUNT)
	readonly mountedPreviews = fromReactive(this.previews.count)
	readonly style = fromReactive(deskTheme.style)
	readonly checks = fromReactive(deskTheme.checks)
	readonly darkMode = new Switch({ value: writable(() => deskTheme.mode() === 'dark', (dark) => setMode(dark ? 'dark' : 'light')) })
	readonly contrast = new Slider({ min: -1, max: 1, step: 0.25, value: deskTheme.contrast, format: (value) => value.toFixed(2) })
	readonly summary = computed(() => {
		const failing = this.checks().filter((check) => !check.passed)
		return failing.length === 0 ? 'Todos os pares de cores atingem o contraste pedido pelo estilo.' : `${failing.length} par(es) abaixo do contraste pedido.`
	})
	readonly styleFor = styleFor

	constructor() {
		inject(DestroyRef).onDestroy(this.previews.start())
	}

	use(identifier: string): void {
		selectStyle(identifier)
	}

	openWallpaper(): void {
		const wallpaper = APP_BY_ID.get('papel-de-parede')
		if (wallpaper !== undefined) openApp(wallpaper)
	}
}
