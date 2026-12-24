import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { RadioGroup, Slider, Switch } from '@lotexiu/typescript'
import type { TExtractedColor } from '@lotexiu/typescript'
import { applySuggestedAccent, chooseWallpaperFile, clearWallpaper, suggestedAccent, suggestedMode, wallpaper, wallpaperAnalyzing, wallpaperBlur, wallpaperColors, wallpaperDim, wallpaperEnabled, wallpaperFit, wallpaperFollowing, wallpaperProblem } from '@lotexiu/atlas/core/wallpaper'
import { chooseAccent, deskTheme, setMode } from '@lotexiu/atlas/themes/engine'
import { RadioGroupView, SliderView, SwitchView } from '../../ui/controls'
import { BackdropCardView } from '../configuracoes/backdrop-card'
import { IconView } from '../../ui/icon'
import { PageHeaderView } from '../../ui/page-header'

const FIT_LABELS: Readonly<Record<string, string>> = { cover: 'Preencher', contain: 'Mostrar inteiro' }
const MODE_LABELS = { light: 'claro', dark: 'escuro' } as const

@Component({
	selector: 'lx-color-swatches',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (colors().length === 0) {
			<p class="muted small">Escolha um arquivo para ver as cores principais.</p>
		} @else {
			<div class="row" style="gap: 10px; align-items: stretch">
				@for (color of colors(); track color.hex) {
					<button type="button" class="card" (click)="chosen.emit(color.hex)" [title]="'Usar ' + color.hex + ' como cor de destaque'" style="cursor: pointer; padding: 6px; gap: 6px; justify-items: center; min-width: 72px">
						<span [style.background]="color.hex" style="width: 56px; height: 40px; border-radius: calc(var(--radius) / 2); border: 1px solid var(--outline)"></span>
						<span class="mono small">{{ color.hex }}</span>
						<span class="muted small">{{ percentOf(color) }}%</span>
					</button>
				}
			</div>
		}
	`,
})
export class ColorSwatchesView {
	readonly colors = input.required<readonly TExtractedColor[]>()
	readonly chosen = output<string>()

	percentOf(color: TExtractedColor): number {
		return Math.round(color.share * 100)
	}
}

@Component({
	selector: 'lx-wallpaper-lab',
	imports: [BackdropCardView, ColorSwatchesView, IconView, PageHeaderView, RadioGroupView, SliderView, SwitchView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="page">
			<lx-page-header title="Papel de parede" summary="Escolha uma imagem ou um vídeo. ColorExtractionUtils acha as cores principais e o Theme refaz a paleta do estilo atual a partir delas; o arquivo fica só no seu navegador." />
			<div class="card" [style.border-color]="dragging() ? 'var(--accent)' : null" (dragover)="allowDrop($event)" (dragleave)="dragging.set(false)" (drop)="drop($event)">
				@if (current(); as file) {
					@if (file.kind === 'video') {
						<video [src]="file.url" muted loop playsinline autoplay [style]="mediaStyle"></video>
					} @else {
						<img [src]="file.url" [alt]="file.name" [style]="mediaStyle" />
					}
				} @else {
					<div class="muted small" style="display: grid; place-items: center; height: 150px; border: var(--border-width) dashed var(--outline); border-radius: var(--radius)">Nenhum arquivo escolhido: a mesa usa o fundo do estilo.</div>
				}
				<div class="row">
					<input #fileInput type="file" accept="image/*,video/*" hidden (change)="pick($event)" />
					<button class="btn" data-kind="primary" (click)="fileInput.click()"><lx-icon name="ImagePlus" [size]="16" /> Escolher imagem ou vídeo</button>
					<button class="btn" [disabled]="current() === undefined" (click)="remove()"><lx-icon name="Trash2" [size]="16" /> Remover</button>
					<span class="small muted grow">{{ current() === undefined ? 'Ou arraste um arquivo para cá.' : current()!.name }}</span>
				</div>
				@if (problem(); as message) {
					<p class="small" style="color: var(--danger)">{{ message }}</p>
				}
			</div>
			<div class="card">
				<h3>Aparência do fundo</h3>
				<div class="row"><span class="small" style="width: 160px">Usar como fundo</span><lx-switch [control]="enabled" label="Usar como fundo" /></div>
				<div class="row"><span class="small" style="width: 160px">Escurecer</span><div class="grow"><lx-slider [control]="dim" label="Escurecer" /></div></div>
				<div class="row"><span class="small" style="width: 160px">Desfoque</span><div class="grow"><lx-slider [control]="blur" label="Desfoque" /></div></div>
				<div class="row"><span class="small" style="width: 160px">Ajuste</span><lx-radio-group [control]="fit" label="Ajuste" /></div>
			</div>
			<lx-backdrop-card />
			<div class="card">
				<h3>Cores do arquivo</h3>
				@if (analyzing()) {
					<p class="muted small">Lendo as cores…</p>
				} @else {
					<lx-color-swatches [colors]="colors()" (chosen)="chooseAccent($event)" />
				}
				<div class="row"><span class="small" style="width: 160px">Seguir o papel de parede</span><lx-switch [control]="following" label="Seguir o papel de parede" /><span class="small muted">troca a cor de destaque sempre que o arquivo mudar</span></div>
				<div class="row">
					<button class="btn" [disabled]="accent() === undefined" (click)="applyAccent()">
						<lx-icon name="Wand2" [size]="16" /> Usar a cor sugerida
						@if (accent(); as suggestion) {
							<span class="badge mono">{{ suggestion.hex }}</span>
						}
					</button>
					@if (recommendedMode(); as recommended) {
						<button class="btn" [disabled]="recommended === mode()" (click)="useMode(recommended)">Modo {{ modeLabels[recommended] }} combina mais{{ recommended === mode() ? ' (já em uso)' : '' }}</button>
					}
				</div>
			</div>
			<pre class="code">{{ code }}</pre>
		</div>
	`,
})
export class WallpaperLabView {
	readonly code = 'const pixels = ImageUtils.readPixels(imagem)\nconst cores = ColorExtractionUtils.extract(pixels.data, { count: 7 })\nconst destaque = ColorExtractionUtils.pickAccent(cores)\ndeskTheme.palettes.set(fabrica.build({ accent: destaque.hex }))'
	readonly mediaStyle = 'width: 100%; height: 150px; object-fit: cover; border-radius: var(--radius); display: block'
	readonly modeLabels = MODE_LABELS
	readonly chooseAccent = chooseAccent
	readonly current = fromReactive(wallpaper)
	readonly colors = fromReactive(wallpaperColors)
	readonly analyzing = fromReactive(wallpaperAnalyzing)
	readonly problem = fromReactive(wallpaperProblem)
	readonly mode = fromReactive(deskTheme.mode)
	readonly dragging = signal(false)
	readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput')
	readonly enabled = new Switch({ value: wallpaperEnabled })
	readonly following = new Switch({ value: wallpaperFollowing })
	readonly dim = new Slider({ min: 0, max: 0.8, step: 0.05, value: wallpaperDim, format: (value) => `${Math.round(value * 100)}%` })
	readonly blur = new Slider({ min: 0, max: 24, step: 1, value: wallpaperBlur, format: (value) => `${value}px` })
	readonly fit = new RadioGroup<string, string>({ items: ['cover', 'contain'], label: (key) => FIT_LABELS[key], value: wallpaperFit })
	readonly accent = computed(() => suggestedAccent(this.colors()))
	readonly recommendedMode = computed(() => suggestedMode(this.colors()))

	applyAccent(): void {
		applySuggestedAccent()
	}

	remove(): void {
		clearWallpaper()
	}

	useMode(mode: 'light' | 'dark'): void {
		setMode(mode)
	}

	allowDrop(event: DragEvent): void {
		event.preventDefault()
		this.dragging.set(true)
	}

	drop(event: DragEvent): void {
		event.preventDefault()
		this.dragging.set(false)
		this.receive(event.dataTransfer?.files[0])
	}

	pick(event: Event): void {
		const input = event.target as HTMLInputElement
		this.receive(input.files?.[0])
		input.value = ''
	}

	private receive(file: File | undefined): void {
		if (file !== undefined) void chooseWallpaperFile(file)
	}
}
