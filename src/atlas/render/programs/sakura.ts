import { PathBuilder, Random, ValueNoise } from '@lotexiu/typescript'
import type { TCanvasProgram } from '@lotexiu/dom'

const PETAL_COUNT = 46
const TURN = Math.PI * 2
const BRANCH_POINTS = [{ x: 1, y: 0.04 }, { x: 0.82, y: 0.1 }, { x: 0.68, y: 0.08 }, { x: 0.56, y: 0.2 }, { x: 0.46, y: 0.18 }]

export const sakura: TCanvasProgram = {
	scale: 0.75,
	framesPerSecond: 30,
	create: () => {
		const noise = new ValueNoise(5)
		const random = new Random(13)
		const petals = Array.from({ length: PETAL_COUNT }, () => ({ x: random.uniform(), offset: random.uniform(), size: 5 + random.uniform() * 7, speed: 0.025 + random.uniform() * 0.03, spin: random.uniform() * TURN, tone: random.int(335, 350) }))
		return {
			frame: ({ context, width, height, seconds }) => {
				const sky = context.createLinearGradient(0, 0, 0, height)
				sky.addColorStop(0, '#2a1630')
				sky.addColorStop(1, '#5a2a46')
				context.fillStyle = sky
				context.fillRect(0, 0, width, height)
				const branch = new Path2D(PathBuilder.curve(BRANCH_POINTS.map((point) => ({ x: point.x * width, y: point.y * height }))))
				context.strokeStyle = '#1a0d1c'
				context.lineWidth = 8
				context.lineCap = 'round'
				context.stroke(branch)
				petals.forEach((petal) => {
					const progress = (petal.offset + seconds * petal.speed) % 1
					const x = petal.x * width + (noise.at(petal.offset * 20, seconds * 0.15) - 0.5) * 140 + progress * 60
					const y = progress * (height + 40) - 20
					context.save()
					context.translate(x, y)
					context.rotate(petal.spin + seconds * 0.8)
					context.fillStyle = `hsla(${petal.tone}, 85%, 82%, 0.85)`
					context.beginPath()
					context.ellipse(0, 0, petal.size, petal.size * 0.55, 0, 0, TURN)
					context.fill()
					context.restore()
				})
			},
		}
	},
}
