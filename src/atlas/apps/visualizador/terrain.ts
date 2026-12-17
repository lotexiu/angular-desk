import { ValueNoise } from '@lotexiu/typescript'

export const MAP_WIDTH = 1600
export const MAP_HEIGHT = 1000
const NOISE_SCALE = 0.006
const PIXEL_BYTES = 4

const LEVELS: readonly { readonly below: number; readonly color: readonly [number, number, number] }[] = [
	{ below: 0.36, color: [28, 70, 140] },
	{ below: 0.44, color: [46, 120, 190] },
	{ below: 0.48, color: [226, 208, 150] },
	{ below: 0.62, color: [74, 156, 84] },
	{ below: 0.74, color: [48, 112, 64] },
	{ below: 0.86, color: [126, 120, 112] },
	{ below: 2, color: [240, 244, 250] },
]

export function paintTerrain(canvas: HTMLCanvasElement, seed: number): void {
	canvas.width = MAP_WIDTH
	canvas.height = MAP_HEIGHT
	const context = canvas.getContext('2d')!
	const noise = new ValueNoise(seed)
	const image = context.createImageData(MAP_WIDTH, MAP_HEIGHT)
	for (let row = 0; row < MAP_HEIGHT; row++) {
		for (let column = 0; column < MAP_WIDTH; column++) {
			const height = noise.fractal(column * NOISE_SCALE, row * NOISE_SCALE, { octaves: 5 })
			const shade = 0.88 + noise.at(column * 0.08, row * 0.08) * 0.24
			const [red, green, blue] = LEVELS.find((level) => height < level.below)!.color
			const offset = (row * MAP_WIDTH + column) * PIXEL_BYTES
			image.data[offset] = red * shade
			image.data[offset + 1] = green * shade
			image.data[offset + 2] = blue * shade
			image.data[offset + 3] = 255
		}
	}
	context.putImageData(image, 0, 0)
}
