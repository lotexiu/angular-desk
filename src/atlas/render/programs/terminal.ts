import { Random } from '@lotexiu/typescript'
import type { TCanvasProgram } from '@lotexiu/dom'

const GLYPHS = 'ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ0123456789ABCDEF<>/\\{}[]=+*'
const CELL = 16
const DROP_ROWS_PER_SECOND = 24

export const terminal: TCanvasProgram = {
	framesPerSecond: 30,
	keepsPreviousFrame: true,
	create: () => {
		const random = new Random(21)
		const drops: number[] = []
		return {
			frame: ({ context, width, height, deltaSeconds }) => {
				const columns = Math.ceil(width / CELL)
				while (drops.length < columns) drops.push(random.int(-40, 0))
				context.fillStyle = 'rgba(0, 8, 2, 0.12)'
				context.fillRect(0, 0, width, height)
				context.font = `${CELL}px monospace`
				for (let column = 0; column < columns; column += 1) {
					const glyph = GLYPHS[random.int(0, GLYPHS.length - 1)]
					context.fillStyle = Math.floor(drops[column]) % 7 === 0 ? '#d9ffe0' : '#27d65a'
					context.fillText(glyph, column * CELL, drops[column] * CELL)
					drops[column] = drops[column] * CELL > height && random.chance(0.03) ? 0 : drops[column] + DROP_ROWS_PER_SECOND * deltaSeconds
				}
			},
		}
	},
}
