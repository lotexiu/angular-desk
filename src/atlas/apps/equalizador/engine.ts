import { BiquadUtils } from '@lotexiu/typescript'
import type { TBiquadFilter } from '@lotexiu/typescript'
import { createDemoLoop } from './demo-loop'

export type TEqualizerSettings = {
	readonly filters: readonly Required<TBiquadFilter>[]
	readonly preamp: number
	readonly volume: number
}

export type TAnalysers = { readonly before: AnalyserNode; readonly after: AnalyserNode; readonly sampleRate: number }

type TGraph = TAnalysers & {
	readonly context: AudioContext
	readonly input: GainNode
	readonly preamp: GainNode
	readonly output: GainNode
}

const SMOOTHING_SECONDS = 0.02

type TRoutableContext = AudioContext & { setSinkId(deviceId: string): Promise<void> }

export const canChooseOutput = typeof AudioContext !== 'undefined' && 'setSinkId' in AudioContext.prototype

const routeTo = async (context: AudioContext, deviceId: string) => {
	if (canChooseOutput) await (context as TRoutableContext).setSinkId(deviceId)
}

export class EqualizerEngine {
	#graph: TGraph | null = null
	#filters: BiquadFilterNode[] = []
	#source: AudioNode | null = null
	#stream: MediaStream | null = null
	#settings: TEqualizerSettings = { filters: [], preamp: 0, volume: 0.6 }
	#outputDevice = ''
	#audible = true
	#request = 0
	#closed = false

	get analysers(): TAnalysers | null {
		return this.#source === null ? null : this.#graph
	}

	apply(settings: TEqualizerSettings) {
		this.#settings = settings
		if (this.#graph === null) return
		const { context, preamp, output } = this.#graph
		const active = settings.filters
		if (active.length !== this.#filters.length) this.#rebuild(active.length)
		active.forEach((band, index) => {
			const filter = this.#filters[index]
			filter.type = band.type
			filter.frequency.setTargetAtTime(band.frequency, context.currentTime, SMOOTHING_SECONDS)
			filter.gain.setTargetAtTime(band.gain, context.currentTime, SMOOTHING_SECONDS)
			filter.Q.setTargetAtTime(BiquadUtils.nodeQuality(band.type, band.quality), context.currentTime, SMOOTHING_SECONDS)
		})
		preamp.gain.setTargetAtTime(10 ** (settings.preamp / 20), context.currentTime, SMOOTHING_SECONDS)
		output.gain.setTargetAtTime(this.#audible ? settings.volume : 0, context.currentTime, SMOOTHING_SECONDS)
	}

	open() {
		this.#closed = false
	}

	async playDemo(): Promise<boolean> {
		if (this.#closed) return false
		const request = this.#begin()
		const graph = await this.#resume()
		if (request !== this.#request) return false
		this.#playBuffer(graph, createDemoLoop(graph.context))
		return true
	}

	async playFile(file: File): Promise<boolean> {
		if (this.#closed) return false
		const request = this.#begin()
		const graph = await this.#resume()
		const buffer = await graph.context.decodeAudioData(await file.arrayBuffer())
		if (request !== this.#request) return false
		this.#playBuffer(graph, buffer)
		return true
	}

	async listen(capture: () => Promise<MediaStream>, audible: boolean, onEnd: () => void): Promise<MediaStream | undefined> {
		if (this.#closed) return undefined
		const request = this.#begin()
		const graph = await this.#resume()
		const stream = await capture()
		if (request !== this.#request) {
			stream.getTracks().forEach((track) => track.stop())
			return undefined
		}
		this.#stream = stream
		stream.getAudioTracks()[0].addEventListener('ended', onEnd)
		this.#connect(graph.context.createMediaStreamSource(stream), audible)
		return stream
	}

	async setOutputDevice(deviceId: string) {
		this.#outputDevice = deviceId
		if (this.#graph !== null) await routeTo(this.#graph.context, deviceId)
	}

	setAudible(audible: boolean) {
		this.#audible = audible
		this.apply(this.#settings)
	}

	stop() {
		this.#request++
		if (this.#source instanceof AudioBufferSourceNode) this.#source.stop()
		this.#source?.disconnect()
		this.#source = null
		this.#stream?.getTracks().forEach((track) => track.stop())
		this.#stream = null
	}

	dispose() {
		this.#closed = true
		this.stop()
		void this.#graph?.context.close()
		this.#graph = null
		this.#filters = []
	}

	#begin() {
		this.stop()
		return this.#request
	}

	async #resume(): Promise<TGraph> {
		this.#graph ??= this.#create()
		const graph = this.#graph
		if (this.#outputDevice !== '') await routeTo(graph.context, this.#outputDevice)
		await graph.context.resume()
		return graph
	}

	#create(): TGraph {
		const context = new AudioContext()
		const input = context.createGain()
		const preamp = context.createGain()
		const before = context.createAnalyser()
		const after = context.createAnalyser()
		const output = context.createGain()
		const limiter = context.createDynamicsCompressor()
		for (const analyser of [before, after]) {
			analyser.fftSize = 4096
			analyser.smoothingTimeConstant = 0.8
		}
		limiter.threshold.value = -3
		limiter.ratio.value = 20
		input.connect(before)
		input.connect(preamp)
		preamp.connect(after)
		after.connect(output)
		output.connect(limiter)
		limiter.connect(context.destination)
		return { context, input, preamp, before, after, output, sampleRate: context.sampleRate }
	}

	#rebuild(count: number) {
		const graph = this.#graph!
		graph.preamp.disconnect()
		this.#filters.forEach((filter) => filter.disconnect())
		this.#filters = Array.from({ length: count }, () => graph.context.createBiquadFilter())
		const last = this.#filters.reduce<AudioNode>((previous, filter) => previous.connect(filter), graph.preamp)
		last.connect(graph.after)
	}

	#playBuffer(graph: TGraph, buffer: AudioBuffer) {
		const player = graph.context.createBufferSource()
		player.buffer = buffer
		player.loop = true
		player.start()
		this.#connect(player, true)
	}

	#connect(source: AudioNode, audible: boolean) {
		this.#source = source
		source.connect(this.#graph!.input)
		this.#audible = audible
		this.apply(this.#settings)
	}
}
