import * as THREE from 'three'
import { Particle } from './Particle'

interface ParticleSystemOptions {
  count: number
  boxSize: number
  position: THREE.Vector3
  texture: THREE.Texture
  particleMaxSize: number
  timeToLive: number
}

export class ParticleSystem {
  count: number
  boxSize: number
  particles: Particle[]

  positions: Float32Array
  alphas: Float32Array
  sizes: Float32Array

  geometry: THREE.BufferGeometry
  material: THREE.ShaderMaterial
  points: THREE.Points

  constructor({ count, boxSize, position, texture, particleMaxSize, timeToLive }: ParticleSystemOptions) {
    this.count = count
    this.boxSize = boxSize
    this.particles = []

    // Create particles
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(boxSize, timeToLive))
    }

    // Build geometry
    this.positions = new Float32Array(count * 3)
    this.alphas = new Float32Array(count)
    this.sizes = new Float32Array(count)

    this.particles.forEach((p, i) => {
      this.positions[i * 3] = p.position.x
      this.positions[i * 3 + 1] = p.position.y
      this.positions[i * 3 + 2] = p.position.z
      this.alphas[i] = p.active ? 1 : 0
      this.sizes[i] =  Math.random() * particleMaxSize
    })

    this.geometry = new THREE.BufferGeometry()
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3))
    this.geometry.setAttribute('alpha', new THREE.BufferAttribute(this.alphas, 1))
    this.geometry.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1))

    // Shader material so each particle can fade independently
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: texture },
        uColor: { value: new THREE.Color(0xffffff) },
      },
      vertexShader: `
        attribute float alpha;
        attribute float size;
        varying float vAlpha;
        void main() {
          vAlpha = alpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec4 texColor = texture2D(uTexture, gl_PointCoord);
          gl_FragColor = vec4(uColor, texColor.a * vAlpha);
          if (gl_FragColor.a < 0.01) discard;
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    this.points = new THREE.Points(this.geometry, this.material)
    this.points.position.copy(position)
  }

  update(delta: number): void {
    this.particles.forEach((p, i) => {
      if (p.active) {
        p.update(delta)
        // Fade out toward end of life
        const lifeRatio = Math.min(p.timer / 1.0, 1.0)
        this.alphas[i] = p.active ? Math.min(lifeRatio, 1) : 0
        this.positions[i * 3] = p.position.x
        this.positions[i * 3 + 1] = p.position.y
        this.positions[i * 3 + 2] = p.position.z
      } else {
        // p.update(delta) // counting down respawn timer
        this.alphas[i] = 0
        if (p.timer <= 0) {
          p.respawn()
          this.positions[i * 3] = p.position.x
          this.positions[i * 3 + 1] = p.position.y
          this.positions[i * 3 + 2] = p.position.z
        }
      }
    })

    this.geometry.attributes.position.needsUpdate = true
    this.geometry.attributes.alpha.needsUpdate = true
  }

  dispose(): void {
    this.geometry.dispose()
    this.material.dispose()
    this.material.uniforms.uTexture.value.dispose()
  }
}