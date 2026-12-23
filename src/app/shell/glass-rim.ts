import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { LxHtml } from '../ui/bindings'
import { createRimTiles } from '@lotexiu/atlas/themes/glass/rim-tiles'
import type { TRimTiles } from '@lotexiu/atlas/themes/glass/rim-tiles'
import { deskTheme } from '@lotexiu/atlas/themes/engine'

const THICKNESS_LIMIT = 28
const MINIMUM_SIDES = 4
const RED_SCALE = 1.3
const BLUE_SCALE = 0.7
const CHANNELS = [
	{ name: 'red', scale: RED_SCALE, values: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0' },
	{ name: 'green', scale: 1, values: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0' },
	{ name: 'blue', scale: BLUE_SCALE, values: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0' },
] as const

type TPiece = {
	readonly key: keyof Pick<TRimTiles, 'top' | 'bottom' | 'left' | 'right' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'>
	readonly x: number
	readonly y: number
	readonly width: number
	readonly height: number
	readonly radius: string
}

function piecesOf(tiles: TRimTiles, width: number, height: number): readonly TPiece[] {
	const { corner, thickness } = tiles
	const stripWidth = width - corner * 2
	const stripHeight = height - corner * 2
	const round = (topLeft: number, topRight: number, bottomRight: number, bottomLeft: number) => `${topLeft}px ${topRight}px ${bottomRight}px ${bottomLeft}px`
	return [
		{ key: 'top', x: corner, y: 0, width: stripWidth, height: thickness, radius: '0' },
		{ key: 'bottom', x: corner, y: height - thickness, width: stripWidth, height: thickness, radius: '0' },
		{ key: 'left', x: 0, y: corner, width: thickness, height: stripHeight, radius: '0' },
		{ key: 'right', x: width - thickness, y: corner, width: thickness, height: stripHeight, radius: '0' },
		{ key: 'topLeft', x: 0, y: 0, width: corner, height: corner, radius: round(corner, 0, 0, 0) },
		{ key: 'topRight', x: width - corner, y: 0, width: corner, height: corner, radius: round(0, corner, 0, 0) },
		{ key: 'bottomLeft', x: 0, y: height - corner, width: corner, height: corner, radius: round(0, 0, 0, corner) },
		{ key: 'bottomRight', x: width - corner, y: height - corner, width: corner, height: corner, radius: round(0, 0, corner, 0) },
	]
}

function filterIdentifierOf(windowId: string, piece: TPiece): string {
	return `glass-${windowId}-${piece.key}`
}

function filtersMarkup(windowId: string, tiles: TRimTiles, pieces: readonly TPiece[]): string {
	const filters = pieces.map((piece) => {
		const channels = CHANNELS.map((channel) => `<feDisplacementMap in="SourceGraphic" in2="map" scale="${tiles.scale * channel.scale}" xChannelSelector="R" yChannelSelector="G" result="${channel.name}-shifted" /><feColorMatrix in="${channel.name}-shifted" type="matrix" values="${channel.values}" result="${channel.name}" />`).join('')
		return `<filter id="${filterIdentifierOf(windowId, piece)}" filterUnits="userSpaceOnUse" x="0" y="0" width="${piece.width}" height="${piece.height}" color-interpolation-filters="sRGB"><feImage href="${tiles[piece.key]}" x="0" y="0" width="${piece.width}" height="${piece.height}" preserveAspectRatio="none" result="map" />${channels}<feBlend in="red" in2="green" mode="screen" result="red-green" /><feBlend in="red-green" in2="blue" mode="screen" /></filter>`
	}).join('')
	return `<svg width="0" height="0" style="position: absolute" aria-hidden="true">${filters}</svg>`
}

@Component({
	selector: 'lx-glass-rim',
	imports: [LxHtml],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		@if (visible()) {
			<div style="display: contents" [lxHtml]="filters()"></div>
			@for (piece of pieces(); track piece.key) {
				<i
					class="glass-rim"
					aria-hidden="true"
					[style.translate]="x() + piece.x + 'px ' + (y() + piece.y) + 'px'"
					[style.width.px]="piece.width"
					[style.height.px]="piece.height"
					[style.border-radius]="piece.radius"
					[style.z-index]="layer() + 1"
					[style.backdrop-filter]="'url(#' + filterIdentifier(piece) + ')'"
				></i>
			}
		}
	`,
})
export class GlassRimView {
	readonly windowId = input.required<string>()
	readonly x = input.required<number>()
	readonly y = input.required<number>()
	readonly width = input.required<number>()
	readonly height = input.required<number>()
	readonly layer = input.required<number>()
	readonly tokens = fromReactive(deskTheme.tokens)
	readonly radius = computed(() => Number.parseFloat(String((this.tokens() as Record<string, string>)['glass-radius'] ?? '0')))
	readonly tiles = computed(() => (this.radius() >= MINIMUM_SIDES ? createRimTiles(this.radius(), THICKNESS_LIMIT) : undefined))
	readonly pieces = computed(() => {
		const tiles = this.tiles()
		return tiles === undefined ? [] : piecesOf(tiles, this.width(), this.height())
	})
	readonly visible = computed(() => {
		const tiles = this.tiles()
		return tiles !== undefined && this.width() >= tiles.corner * MINIMUM_SIDES && this.height() >= tiles.corner * MINIMUM_SIDES
	})
	readonly filters = computed(() => {
		const tiles = this.tiles()
		return tiles === undefined ? '' : filtersMarkup(this.windowId(), tiles, this.pieces())
	})

	filterIdentifier(piece: TPiece): string {
		return filterIdentifierOf(this.windowId(), piece)
	}
}
