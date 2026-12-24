import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, viewChild } from '@angular/core'
import { fromReactive } from '@lotexiu/angular'
import { RadioGroup } from '@lotexiu/typescript'
import { openEntry } from '@lotexiu/atlas/apps/arquivos/open'
import { CAMERA_FILTER_IDS, CAMERA_FILTERS, CAMERA_TIMER_LABELS, CAMERA_TIMERS, cameraCountdown, cameraFilter, cameraFlashing, cameraMirror, cameraProblem, cameraState, cameraTimer, lastPhoto, mountCamera, startCamera, startScene, stopCamera, takePhoto } from '@lotexiu/atlas/apps/camera/session'
import { RadioGroupView } from '../../ui/controls'
import { FileThumbView } from '../../ui/file-thumb'
import { IconView } from '../../ui/icon'

@Component({
	selector: 'lx-camera',
	imports: [IconView, RadioGroupView, FileThumbView],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
	template: `
		<div class="camera">
			<div class="camera-stage">
				<canvas #canvas [hidden]="!running()" aria-label="Imagem da câmera"></canvas>
				@if (!running()) {
					<div class="camera-welcome">
						<lx-icon name="Camera" [size]="46" />
						<p>{{ problem() ?? 'A imagem fica só neste navegador: nada é enviado.' }}</p>
						<div class="row" style="justify-content: center">
							<button type="button" class="btn" data-kind="primary" [disabled]="state() === 'starting'" (click)="start()">{{ state() === 'starting' ? 'Esperando a permissão…' : 'Ligar a câmera' }}</button>
							<button type="button" class="btn" (click)="startScene()">Usar uma cena de mentira</button>
						</div>
					</div>
				}
				@if (countdown() > 0) {
					<span class="camera-count" role="timer">{{ countdown() }}</span>
				}
				@if (flashing()) {
					<span class="camera-flash"></span>
				}
			</div>
			<div class="camera-panel">
				<div class="row" style="justify-content: center"><lx-radio-group [control]="filters" label="Filtro" /></div>
				<div class="camera-main">
					<div class="row">
						<lx-radio-group [control]="timers" label="Temporizador" />
						<button type="button" class="btn" data-size="small" data-icon aria-label="Espelhar" title="Espelhar" [attr.aria-pressed]="mirror()" [attr.data-kind]="mirror() ? 'primary' : null" (click)="toggleMirror()"><lx-icon name="FlipHorizontal2" /></button>
					</div>
					<button type="button" class="camera-shutter" [attr.aria-label]="countdown() > 0 ? 'Cancelar' : 'Tirar foto'" [title]="countdown() > 0 ? 'Cancelar' : 'Tirar foto'" [disabled]="!running()" (click)="take()"></button>
					<div class="row">
						@if (running()) {
							<button type="button" class="btn" data-size="small" (click)="stop()"><lx-icon name="Power" [size]="14" /> Parar</button>
						}
						@if (last(); as photo) {
							<button type="button" class="camera-last" aria-label="Ver a última foto" [title]="photo.name" (click)="open(photo.id)"><lx-file-thumb [entry]="photo" [iconSize]="22" /></button>
						}
					</div>
				</div>
			</div>
		</div>
	`,
})
export class CameraView {
	readonly state = fromReactive(cameraState)
	readonly running = computed(() => this.state() === 'live' || this.state() === 'scene')
	readonly problem = fromReactive(cameraProblem)
	readonly countdown = fromReactive(cameraCountdown)
	readonly flashing = fromReactive(cameraFlashing)
	readonly mirror = fromReactive(cameraMirror)
	readonly last = fromReactive(lastPhoto)
	readonly filters = new RadioGroup<string, string>({ items: CAMERA_FILTER_IDS, label: (id) => CAMERA_FILTERS.find((filter) => filter.id === id)?.label ?? id, value: cameraFilter })
	readonly timers = new RadioGroup<string, string>({ items: CAMERA_TIMERS, label: (key) => CAMERA_TIMER_LABELS[key], value: cameraTimer })
	readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')
	readonly start = startCamera
	readonly startScene = startScene
	readonly stop = stopCamera
	readonly take = takePhoto
	readonly open = openEntry

	constructor() {
		effect((onCleanup) => onCleanup(mountCamera(this.canvas().nativeElement)))
	}

	toggleMirror(): void {
		cameraMirror.set(!this.mirror())
	}
}
