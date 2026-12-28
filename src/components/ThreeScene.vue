<template>
  <img class="screen-transition-img" src="/public/images/transition.png" alt="" aria-hidden="true" />
  <div ref="canvasContainer" class="scene-container"></div>
  <LessonPanel v-if="showButtons" :jsonPath="charDialoguePath" @on-lesson-selected="onLessonSelected"></LessonPanel>

  <div v-if="showButtons" class="action-buttons">
    <button class="go-back-button" @click="goBackZoomOut"></button>
    <button
      class="start-button"
      :disabled="!hasSelectedLesson"
      :class="{ 'start-button--disabled': !hasSelectedLesson }"
      @click="startPractice">
  <!-- <img :src="enterIcon" class="enter-icon" /> -->
    </button>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Lensflare, LensflareElement } from 'three/addons/objects/Lensflare.js';
import { TrackballControls } from 'three/addons/controls/TrackballControls.js';
import { ParticleSystem } from '../ParticleSystem'
import { Character } from '../Character';
import { CameraTween } from '../CameraTween';
import { useRouter } from 'vue-router'
import { appState } from '../state.ts'
import { ParticleEmitter } from '../ParticleEmitter';
import LessonPanel from './LessonPanel.vue';

const hasSelectedLesson = ref(false)

function onLessonSelected(lessonKey) {
  hasSelectedLesson.value = true
  appState.selectedLesson = lessonKey
  console.log("Selected the lesson ", appState.selectedLesson)
}

const router = useRouter()

const raycaster = new THREE.Raycaster()
const mouse = new THREE.Vector2()

const showButtons = ref(false)

const canvasContainer = ref(null)
let scene, camera, renderer, controls, controls2, particleSystem, emitter = null
let aaron = null, julian = null, nico = null, till = null, flo = null
let characters = []
let icamPos = new THREE.Vector3(-6.8, 5.2, 8.5);
let camTween

let mixer = null
const clock = new THREE.Timer()

const viewHeight = 10                       // world units visible vertically
let charDialoguePath = ref('/data/aaron.json')

function initScene() {
  scene = new THREE.Scene()
  scene.background = new THREE.Color("white")

    const aspect = window.innerWidth / window.innerHeight
    const viewWidth = viewHeight * aspect

    camera = new THREE.OrthographicCamera(
    viewWidth / -2, viewWidth / 2,
    viewHeight / 2, viewHeight / -2,
    -100, 1000
    )
    camera.position.set(icamPos.x, icamPos.y,icamPos.z)
    camera.lookAt(0, 0, 0)

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.VSMShadowMap
  
  if (canvasContainer.value) {
    canvasContainer.value.appendChild(renderer.domElement)
  }

  controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(0, 0, 0)
  controls.enablePan = false;
  controls.enableRotate = false;
  controls.minZoom = 0.8
  controls.maxZoom = 1.2
  controls.enableZoom = false;

  controls2 = new TrackballControls(camera, renderer.domElement);
  controls2.noRotate = true;
  controls2.noPan = true;
  controls2.noZoom = false;
  controls2.zoomSpeed = 0.7;
  controls2.target.set(0, 0, 0)
  // controls2.maxZoom = 1.2
  // controls2.minZoom = 0.8
  controls2.dynamicDampingFactor = 0.25
  controls2.staticMoving = false

  camTween = new CameraTween();

  emitter = new ParticleEmitter(scene)

  const light = new THREE.DirectionalLight('white', 1);
  light.position.set(10, 10, 10);
  light.name = "Light";
  light.castShadow = true 
  light.shadow.radius = 1
  light.shadow.blurSamples = 2
  scene.add(light)

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 3.3)
  scene.add(hemiLight)

  // const pLight = new THREE.PointLight( 0xffffff, 1.5, 2000 );
// const lensflare = new Lensflare();
// lensflare.addElement( new LensflareElement( textureFlare0, 512, 0 ) );
// lensflare.addElement( new LensflareElement( textureFlare1, 512, 0 ) );
// lensflare.addElement( new LensflareElement( textureFlare2, 60, 0.6 ) );
// pLight.add( lensflare );


  const textureLoader = new THREE.TextureLoader()
  const albedoMap = textureLoader.load('/textures/Floor_Alb.png')
  const specularMap = textureLoader.load('/textures/Floor_Spm.png')
  const emissiveMap = textureLoader.load('/textures/Floor_Emm.png')
  const normalMap = textureLoader.load('/textures/Floor_Nom.png')

  emissiveMap.center.set(0.5, 0.5)
  emissiveMap.rotation = THREE.MathUtils.degToRad(45);

    for (const map of [albedoMap, normalMap]) {
    map.wrapS = THREE.RepeatWrapping
    map.wrapT = THREE.RepeatWrapping
    map.repeat.set(12, 12)
    }

    const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: albedoMap,
    side: THREE.DoubleSide,

    roughnessMap: specularMap,
    roughness: 1.0, 

    emissiveMap: emissiveMap,
    emissive: 0xffffff, 
    emissiveIntensity: 1.0,

    normalMap: normalMap
    })

    const floorGeometry = new THREE.PlaneGeometry(40, 40)
    const floorMesh = new THREE.Mesh(floorGeometry, floorMaterial)
    floorMesh.rotation.x = -Math.PI / 2 
    floorMesh.position.y = 0 
    floorMesh.receiveShadow = true
    scene.add(floorMesh)

    const particleTextureLoader = new THREE.TextureLoader()
    const particleTexture = particleTextureLoader.load('/textures/particle_sparkle_seed1_256.png')
    particleTexture.colorSpace = THREE.SRGBColorSpace

    particleSystem = new ParticleSystem({
      count: 150,
      boxSize: 25, // Size of the box that the particles get spawned in in all directions
      position: new THREE.Vector3(0, 0, 0), 
      texture: particleTexture,
      particleMaxSize: 70,
      timeToLive: 10
    })
    scene.add(particleSystem.points)

    renderer.domElement.addEventListener('click', (event) => {
      console.log(camera.position, camera.zoom)
      const rect = renderer.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      
      const clickableModels = characters.map(c => c.getModel())
      const intersects = raycaster.intersectObjects(clickableModels, true)
      
      if (intersects.length > 0) {
        // console.log('Clicked on the animated model!', intersects[0].object.name, intersects[0].object.id)
        let current = intersects[0].object;
        let miiName = ''
        while (!(current.parent === null || current.parent === undefined)) {
          // console.log("Layer ", counter++, " hit: ", current);
          const name = current.userData?.name;
          if(name) {
            //If there is userdata on the object, we check if its one of the characternames and can stop if we found it
            if(name === 'aaron' || name === 'julian' || name === 'nico' || name === 'till' || name === 'flo'){
              miiName = name
              charDialoguePath.value = `/data/${miiName}.json`
              break;
            }
          }
          current = current.parent;
        }
        console.log("The hit mii is: ", miiName);
        if(!miiName.length !== 0) {
          let currChar = null;
          characters.forEach((char) => { if(char.name === miiName) currChar = char})

          const targetPos = currChar.getModel().position;
          currChar.playAnimation('waveAnimation', false)
  
          const controlsTarget = new THREE.Vector3(targetPos.x, targetPos.y + 1, targetPos.z)
          controls.maxZoom = 10;
          controls2.enabled = false;

          //This places the emit center slightly behind the character so that the particles dont go in front of it
          const characterHeadPosition = new THREE.Vector3(controlsTarget.x + 0.8, controlsTarget.y, controlsTarget.z - 0.8)
          emitter.shoot('/textures/star_particle_white.png', 6, characterHeadPosition, 1.0, 0.35, 0.5)
          
          camTween.slerpTargetPos(controlsTarget, 1.4, controls2)
          camTween.slerpZoom(camera, 3.5, 1.4, () => {
            showButtons.value = true 
          })
          appState.currentCharacter = currChar;
        }
      }
      else {
        console.log("Hit Nothing!")
      }
    })
}

const onKeyDown = (event) => {
  if (event.key.toLowerCase() === 's' && !event.repeat) {
    controls.enablePan = controls.enablePan == true ? false : true;
    controls.enableZoom = true;
    controls.enableRotate = controls.enableRotate == true ? false : true;
    controls.minZoom = 0
    controls.maxZoom = 1000
  }
}
window.addEventListener('keydown', onKeyDown)

// 2. Animation loop
function animate() {
  requestAnimationFrame(animate)
  clock.update()

  const delta = clock.getDelta()
  if(mixer) mixer.update(delta)

  if(controls) controls.update()
  if(controls2) controls2.update()
  
  camTween.update(delta, camera, controls2)
  // console.log(camera.position);
  // console.log(particleSystem)
  particleSystem.update(delta)
  if(emitter) emitter.update(delta)
  if(aaron) aaron.update(delta)
  if(julian) julian.update(delta)
  if(nico) nico.update(delta)
  if(till) till.update(delta)
  if(flo) flo.update(delta)
  
  renderer.render(scene, camera)
}

function goBackZoomOut() {
    const target = new THREE.Vector3();
    showButtons.value = false 
    camTween.slerpTargetPos(target, 1.4, controls2)
    camTween.slerpZoom(camera, 1.0, 1.4, () => {
    controls.maxZoom = 1.2
    controls2.enabled = true;
  })
}

async function startPractice() {
  const img = document.querySelector('.screen-transition-img');
  
  img.classList.add('enter'); //This lets the transition image slide in
  await new Promise((resolve) => setTimeout(resolve, 600));
  
  appState.hasSeenIntro = true;
  router.push('/practice')
}

function onWindowResize() {
  const aspect = window.innerWidth / window.innerHeight
  const viewWidth = viewHeight * aspect
  camera.left = viewWidth / -2
  camera.right = viewWidth / 2
  camera.top = viewHeight / 2
  camera.bottom = viewHeight / -2
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)

}

onMounted(async () => {
  const img = document.querySelector('.screen-transition-img');
  if(appState.hasSeenIntro === true) img.classList.add('cover')
  await new Promise((r) => setTimeout(r, 20));
  initScene();
  animate();
  window.addEventListener('resize', onWindowResize);

  aaron = new Character("aaron", 0, new THREE.Vector2(0, 0),'/animations/aaron_mii_new.glb', scene)
  julian = new Character("julian", 0, new THREE.Vector2(3, 4),'/animations/julian_mii_new.glb', scene)
  nico = new Character("nico", 0, new THREE.Vector2(-1, -2),'/animations/nico_mii.glb', scene)
  till = new Character("till", 0, new THREE.Vector2(2.5, -1),'/animations/till_mii.glb', scene)
  flo = new Character("flo", 0, new THREE.Vector2(-4.5, 2),'/animations/flo_mii.glb', scene)
  

  await flo.ready
  characters.push(aaron, julian, nico, till, flo)
  
  if (appState.hasSeenIntro === true) {
    img.classList.remove('cover');
    img.classList.add('exit');           // translateX(-100%)
    await new Promise((r) => setTimeout(r, 600));
    img.classList.remove('exit');
    // img.classList.remove('enter');       // back to base translateX(100%)
    appState.hasSeenIntro = false;
  }
});

onUnmounted(() => {
  window.removeEventListener('resize', onWindowResize)
  if (renderer) {
    renderer.dispose()
  }
})
</script>

<style scoped>
.scene-container {
  width: 100vw;
  height: 100vh;
  margin: 0;
  overflow: hidden;
}

.action-buttons {
  position: fixed;
  bottom: 80px;
  right: 24px;
  width: 40vw;
  height: 35vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
  z-index: 20;
}

.go-back-button {
  background: url('/public/images/goBackButton.png') center / 100% 100% no-repeat;
  border: none;
  padding: 1rem 1.5rem;
  cursor: pointer;
  color: #222;
  width: 28vw;
  height: 20vh;
  transition: transform 0.15s ease;
}

.start-button {
  background: url('/public/images/startLessonButton.png') center / 100% 100% no-repeat;
  border: none;
  padding: 1rem 1.5rem;
  cursor: pointer;
  color: #222;
  width: 28vw;
  height: 20vh;
  transition: transform 0.15s ease;
}

.start-button--disabled {
  filter: grayscale(1) opacity(0.4);
  cursor: not-allowed;
  pointer-events: none;   /* belt and suspenders: also blocks click */
}

.action-buttons button:hover {
  animation: shake 0.35s ease-in-out;
  transform: scale(1.05);
}

.screen-transition-img {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  object-fit: cover;
  z-index: 9999;
  pointer-events: none;
  transition: transform 0.6s ease-in-out;

  transform: translateX(100%); 
}

/* slide in from right, cover screen */
.screen-transition-img.enter {
  transform: translateX(0);
}

.screen-transition-img.exit {
  transform: translateX(100%);
}

.screen-transition-img.cover {
  transform: translateX(0);
  transition: none;
}
</style>