import * as THREE from 'three'

export class CameraTween {
  private onComplete?: () => void;

  private targetTween: {
    start: THREE.Vector3
    end: THREE.Vector3
    duration: number
    elapsed: number
    active: boolean
  } | null = null

  private zoomTween: {
    start: number
    end: number
    duration: number
    elapsed: number
    active: boolean
  } | null = null

  slerpTargetPos(
    targetPos: THREE.Vector3,
    duration: number,
    controls: { target: THREE.Vector3 }
  ): void {
    this.targetTween = {
      start: controls.target.clone(),
      end: targetPos.clone(),
      duration,
      elapsed: 0,
      active: true,
    }
  }

  slerpZoom(
    camera: THREE.OrthographicCamera | THREE.PerspectiveCamera,
    zoom: number,
    duration: number,
    onComplete?: () => void
  ): void {
    this.zoomTween = {
      start: camera.zoom,
      end: zoom,
      duration,
      elapsed: 0,
      active: true,
    }
    this.onComplete = onComplete;
  }

  update(
    delta: number,
    camera: THREE.OrthographicCamera | THREE.PerspectiveCamera,
    controls?: { target: THREE.Vector3; update?: () => void }
  ): void {
    if (this.targetTween && this.targetTween.active) {
      const t = this.targetTween
      t.elapsed += delta
      const alpha = Math.min(t.elapsed / t.duration, 1)
      if (controls) {
        controls.target.lerpVectors(t.start, t.end, alpha)
        controls.update?.()
      }
      if (alpha >= 1) t.active = false
    }

    if (this.zoomTween && this.zoomTween.active) {
      const z = this.zoomTween
      z.elapsed += delta
      const alpha = Math.min(z.elapsed / z.duration, 1)
      camera.zoom = THREE.MathUtils.lerp(z.start, z.end, alpha)
      camera.updateProjectionMatrix()
      if (alpha >= 1) {
        z.active = false
        camera.zoom = z.end;
        if(this.onComplete) {
            const cb = this.onComplete
            this.onComplete = undefined
            cb()
        }
      }
    }
  }
}