import * as THREE from 'three'

export class Particle {
  boxSize: number
  position: THREE.Vector3
  active: boolean
  lifetime: number
  timer: number

  constructor(boxSize: number, lifetime:number) {
    this.boxSize = boxSize
    this.position = new THREE.Vector3()
    this.active = true
    this.timer = 0
    this.lifetime = lifetime
    this.resetTimer()
    this.randomizePosition()
  }

  resetTimer(): void {
    // Random lifetime between 1 and 4 seconds
    this.timer = this.lifetime + Math.random();
  }

  randomizePosition(): void {
    this.position.set(
      (Math.random() - 0.5) * this.boxSize,
      (Math.random() - 0.5) * this.boxSize,
      (Math.random() - 0.5) * this.boxSize
    )
  }

  update(delta: number): void {
    if (!this.active) return
    this.timer -= delta
    if (this.timer <= 0) {
      this.active = false
    }
  }

  respawn(): void {
    this.randomizePosition()
    this.active = true
    this.resetTimer()
  }
}