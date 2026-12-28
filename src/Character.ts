import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export class Character {
  name: string
  level: number
  loader: GLTFLoader
  mixer: THREE.AnimationMixer | null = null
  model: THREE.Group | null = null
  modelPath: string
  dialoguePath: string //This is the path to the .json file that contains all the lessons
  ready: Promise<void> //This fires when the character finished loading, in other screens we can use this to set some attributes

  actions: Record<string, THREE.AnimationAction> = {}
  defaultAction: string = 'idleAnimation'
  position: THREE.Vector2

  constructor(name: string, level: number, posXZ: THREE.Vector2, modelPath: string, scene: THREE.Scene) {
    this.name = name
    this.level = this.getLevel()
    this.position = posXZ
    this.modelPath = modelPath
    this.dialoguePath = `/data/${this.name}.json`;

    this.loader = new GLTFLoader()
    this.ready = this.loadModel(modelPath, scene)
      .then((result) => {
        this.model = result
        this.model.position.set(posXZ.x, 0, posXZ.y)
        // console.log(this.actions)
        this.playAnimation('idleAnimation')
      })
      .catch((error) => {
        console.error('Mapping failed:', error)
      })
  }

  loadModel(file_url: string, scene: THREE.Scene): Promise<THREE.Group> {
    return new Promise((resolve, reject) => {
      this.loader.load(
        file_url,
        (gltf) => {
          const model = gltf.scene
          model.rotateY(THREE.MathUtils.degToRad(-45))
          model.userData = { name: this.name }
          scene.add(model)

          this.mixer = new THREE.AnimationMixer(model)

          // Traverse and set shadow flags
          model.traverse((child: THREE.Object3D) => {
            if (child instanceof THREE.Mesh) {
              child.castShadow = true
              child.material.shadowSide = THREE.DoubleSide
            }
          })

          // Register every clip from the top-level gltf.animations
          if (gltf.animations && gltf.animations.length > 0) {
            gltf.animations.forEach((clip) => {
              const action = this.mixer!.clipAction(clip)
              this.actions[clip.name] = action
            })

            // One-shot clips should revert to the default when they finish
            this.mixer.addEventListener('finished', (e) => {
              if (e.action === this.actions[this.defaultAction]) return
              const idle = this.actions[this.defaultAction]
              if (idle) {
                e.action.fadeOut(0.2)
                idle.reset().fadeIn(0.2).play()
              }
            })
          }
          // console.log(Object.keys(this.actions))

          resolve(model)
        },
        undefined,
        (error) => {
          console.error('GLB loading failed:', error)
          reject(error)
        }
      )
    })
  }

  /**
   * Play an animation by name.
   * @param name  clip name (as in gltf.animations)
   * @param loop  true → loop forever; false → play once and blend back to default
   */
  playAnimation(name: string, loop: boolean = true, fadeDuration = 0.2): THREE.AnimationAction | null {
    console.log("trying to play animation: ", name)
    const next = this.actions[name]
    // console.log(next)
    if (!next) {
      console.warn(`[${this.name}] animation "${name}" not found`)
      return null
    }

    // Configure looping for this play
    if (loop) {
      next.setLoop(THREE.LoopRepeat, Infinity)
      next.clampWhenFinished = false
    } else {
      next.setLoop(THREE.LoopOnce, 1)
      next.clampWhenFinished = true
    }

    // Fade out every other running action
    Object.values(this.actions).forEach((action) => {
      if (action !== next && action.isRunning()) {
        action.fadeOut(fadeDuration)
      }
    })

    next.reset().fadeIn(fadeDuration).play()
    return next
  }

  update(delta: number): void {
    if (this.mixer) this.mixer.update(delta)
  }

  getLevel(): number {
    const key = this.name
    const stored = localStorage.getItem(key)

    if (stored === null) {
      localStorage.setItem(key, '1')
      return 1
    }

    const level = parseInt(stored, 10)
    if (Number.isNaN(level)) {
      localStorage.setItem(key, '1')
      return 1
    }

    return level
}


  storeProgress(levelID: number): void {
    const key = this.name
    const stored = localStorage.getItem(key)

    if (stored === null) {
      localStorage.setItem(key, '1')
      console.log('Reset level to 1!')
      return
    }

    const storedLevel = parseInt(stored, 10)
    console.log("Stored level is: ", storedLevel, " Setting it to: ", levelID)
    if (Number.isNaN(storedLevel)) {
      localStorage.setItem(key, '1')
      return
    }

    if (levelID > storedLevel) {
      localStorage.setItem(key, String(levelID))
      console.log('Set level to ', levelID)
    }
  }

  getModel(): THREE.Group | null {
    return this.model
  }
}