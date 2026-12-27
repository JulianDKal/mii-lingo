import * as THREE from 'three'

interface Particle {
    sprite: THREE.Sprite
    velocity: THREE.Vector3
    life: number
    maxLife: number
}

export class ParticleEmitter {
    private scene: THREE.Scene
    private particles: Particle[] = []
    private textureCache: Map<string, THREE.Texture> = new Map()

    constructor(scene: THREE.Scene) {
        this.scene = scene
    }

    shoot(spritePath: string, count: number, position: THREE.Vector3, radius: number, particleScale: number, maxLife:number): void {
        const texture = this.getTexture(spritePath)

        for (let i = 0; i < count; i++) {
            const material = new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthWrite: false,
            })
            const sprite = new THREE.Sprite(material)

            // const dir = new THREE.Vector3(
            // Math.random() - 0.5,
            // Math.random() - 0.5,
            // Math.random() - 0.5
            // )
            const angle = Math.random() * Math.PI * 2
            const dir = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0)

            // Guard against the near-zero vector (rare) and normalize
            if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0)
            dir.normalize()

            // Place sprite on the sphere surface at the given radius
            sprite.position.copy(position).addScaledVector(dir, radius)

            const scale = particleScale + Math.random() * 0.1
            sprite.scale.set(scale, scale, 1)

            // Velocity points outward from the center (same direction as placement),
            // with a bit of randomness so they don't all move in lockstep
            const speed = 0.8 + Math.random() * 0.8
            const velocity = dir.clone().multiplyScalar(speed).add(new THREE.Vector3(
            (Math.random() - 0.5) * 0.6,
            (Math.random() - 0.5) * 0.6,
            (Math.random() - 0.5) * 0.6
            ))

            this.scene.add(sprite)
            this.particles.push({ sprite, velocity, life: 0, maxLife })
        }
    }

    /** Call every frame. */
    update(delta: number): void {
        for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i]
        p.life += delta

        // Move
        p.sprite.position.addScaledVector(p.velocity, delta)

        // Fade out
        const t = Math.min(p.life / p.maxLife, 1)
        // p.sprite.material.opacity = 1 - t

        // Remove when done
        if (p.life >= p.maxLife) {
            this.scene.remove(p.sprite)
            p.sprite.material.dispose()
            this.particles.splice(i, 1)
        }
        }
    }

    private getTexture(path: string): THREE.Texture {
        let tex = this.textureCache.get(path)
        if (!tex) {
        tex = new THREE.TextureLoader().load(path)
        this.textureCache.set(path, tex)
        }
        return tex
    }

    dispose(): void {
        for (const p of this.particles) {
        this.scene.remove(p.sprite)
        p.sprite.material.dispose()
        }
        this.particles = []
        for (const tex of this.textureCache.values()) tex.dispose()
        this.textureCache.clear()
    }
}