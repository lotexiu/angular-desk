import { Random, ValueNoise } from '@lotexiu/typescript'
import type { TCanvasProgram } from '@lotexiu/dom'

const WAVE_LAYERS = [
	{ base: 0.55, amplitude: 0.07, frequency: 1.6, speed: 0.12, color: '16, 88, 140', alpha: 0.5 },
	{ base: 0.66, amplitude: 0.08, frequency: 1.2, speed: -0.09, color: '10, 120, 170', alpha: 0.55 },
	{ base: 0.78, amplitude: 0.06, frequency: 2.1, speed: 0.16, color: '6, 150, 190', alpha: 0.6 },
	{ base: 0.9, amplitude: 0.05, frequency: 1.4, speed: -0.2, color: '4, 180, 210', alpha: 0.7 },
]
const BUBBLE_COUNT = 26
const WAVE_STEP = 14

export const ocean: TCanvasProgram = {
	scale: 0.5,
	framesPerSecond: 30,
	create: () => {
		const noise = new ValueNoise(31)
		const random = new Random(9)
		const bubbles = Array.from({ length: BUBBLE_COUNT }, () => ({ x: random.uniform(), offset: random.uniform(), radius: 2 + random.uniform() * 6, speed: 0.02 + random.uniform() * 0.05 }))
		return {
			frame: ({ context, width, height, seconds }) => {
				const sky = context.createLinearGradient(0, 0, 0, height)
				sky.addColorStop(0, '#031a33')
				sky.addColorStop(1, '#05395a')
				context.fillStyle = sky
				context.fillRect(0, 0, width, height)
				bubbles.forEach((bubble) => {
					const y = height - ((bubble.offset + seconds * bubble.speed) % 1) * height
					context.beginPath()
					context.arc(bubble.x * width + noise.at(bubble.offset * 9, seconds * 0.2) * 30, y, bubble.radius, 0, Math.PI * 2)
					context.strokeStyle = 'rgba(180, 235, 255, 0.35)'
					context.stroke()
				})
				WAVE_LAYERS.forEach((layer) => {
					context.beginPath()
					context.moveTo(0, height)
					for (let x = 0; x <= width + WAVE_STEP; x += WAVE_STEP) {
						const wave = noise.at((x / width) * layer.frequency * 3 + seconds * layer.speed, layer.base * 10) - 0.5
						context.lineTo(x, height * (layer.base + wave * layer.amplitude * 2))
					}
					context.lineTo(width, height)
					context.closePath()
					context.fillStyle = `rgba(${layer.color}, ${layer.alpha})`
					context.fill()
				})
			},
		}
	},
}
