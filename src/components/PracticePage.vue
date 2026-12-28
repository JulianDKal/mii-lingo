<template>
    <img class="screen-transition-img" src="/images/transition.png" alt="" />
    <div class="practice-page">
        <button class="home-button" @click="goHome">
            <img :src="homeIcon" class="home-icon"/>
        </button>
        <button class="enter-button" 
        :disabled="!hasSelectedAnswer"
        :class="{ 'enter-button--disabled': !hasSelectedAnswer }"
        @click="showCurrentExercise">
            <img :src="enterIcon" class="enter-icon" />
        </button>

        <div class="mii-panel">
            <div class="three-panel">
                <div ref="threeContainer" class="three-canvas-container"></div>
            </div>
            <button v-if="speechBubbleVisible" class="character-speech-bubble">
                {{ characterSpeech }}
            </button>
            <div v-if="lessonFinished" class="practice-panel">
                <div class="speech-bubble">Lesson completed!</div>
                <div style="height: 30%;"></div>
                <button class="answer-button lesson-over-button" @click="goHome">
                    Go Back
                </button>
            </div>
            <div v-else-if="lessonType === 'sentence'" class="practice-panel">
                <div class="speech-bubble">{{ headingText }}</div>
                <div style="height: 3.5rem;"></div>

                <button
                    class="answer-button"
                    :class="{
                        'answer-correct': buttonFeedback.type === 'correct' && buttonFeedback.index === 0,
                        'answer-wrong':   buttonFeedback.type === 'wrong'   && buttonFeedback.index === 0,
                        'answer-highlight': correctAnswer === 0
                    }"
                    @click="selectAnswer(0)"
                >
                    {{ answerBubble1 }}
                </button>

                <button
                    class="answer-button"
                    :class="{
                        'answer-correct': buttonFeedback.type === 'correct' && buttonFeedback.index === 1,
                        'answer-wrong':   buttonFeedback.type === 'wrong'   && buttonFeedback.index === 1,
                        'answer-highlight': correctAnswer === 1
                    }"
                    @click="selectAnswer(1)"
                >
                    {{ answerBubble2 }}
                </button>

                <button
                    class="answer-button"
                    :class="{
                        'answer-correct': buttonFeedback.type === 'correct' && buttonFeedback.index === 2,
                        'answer-wrong':   buttonFeedback.type === 'wrong'   && buttonFeedback.index === 2,
                        'answer-highlight': correctAnswer === 2
                    }"
                    @click="selectAnswer(2)"
                >
                    {{ answerBubble3 }}
                </button>
            </div>

            <div v-else-if="lessonType === 'vocabulary'" class="vocabulary-panel">
                <template v-if="lesson">
                    <div class="vocab-column">
                        <div
                            v-for="(word, i) in lesson.vocabulary"
                            :key="'es-' + i"
                            class="vocab-chip"
                        >
                            {{ word.spanish }}
                        </div>
                    </div>
                    <div class="vocab-column">
                        <div
                            v-for="(word, i) in lesson.vocabulary"
                            :key="'de-' + i"
                            class="vocab-chip"
                        >
                            {{ word.german }}
                        </div>
                    </div>
                </template>
            </div>

        </div>
    </div>
</template>

<script setup>
    import homeIcon from '../assets/home.svg'
    import enterIcon from '../assets/enterIcon.svg'
    import { useRouter } from 'vue-router'
    import { ref, onMounted, onUnmounted } from 'vue'
    import * as THREE from 'three'
    import { appState } from '../state'
    import { Character } from '../Character'
    import { Lesson } from '../Lesson'
    import { ParticleEmitter } from '../ParticleEmitter'

    const router = useRouter()

    const headingText = ref("")
    const answerBubble1 = ref("")
    const answerBubble2 = ref("")
    const answerBubble3 = ref("")

    const lessonType = ref('vocabulary') // possible types: vocabulary, sentence

    const threeContainer = ref(null)
    const hasSelectedAnswer = ref(true)

    let threeRenderer, threeScene, threeCamera, emitter
    let char = null
    const lesson = ref(null)
    const lessonFinished = ref(false)

    // Answer state for the current exercise
    const currentExercise = ref(null)
    const correctAnswer = ref(-1)
    const buttonFeedback = ref({ index: -1, type: '' })

    const speechBubbleVisible = ref(false)
    const characterSpeech = ref('')

    const clock = new THREE.Timer()

    function showVocabulary() {
        lessonType.value = 'vocabulary'
    }

    function showCurrentExercise() {
        hasSelectedAnswer.value = true;
        const ex = lesson.value.next()
        if (lesson.value.lessonCompleted) {
            hasSelectedAnswer.value = false; //This prevents the user from clicking on the enter button and trigerring this again
            lessonFinished.value = true
            speechBubbleVisible.value = false;
            char.storeProgress(lesson.value.lessonNumber + 1)
            char?.playAnimation('winAnimation', false)
            emitter.shoot('/textures/star_particle_white.png', 6, new THREE.Vector3(0, 1, -0.5), 1.0, 0.25, 0.9)
            return
        }

        if (ex.type === 'multipleChoice') {
            hasSelectedAnswer.value = false
            lessonType.value = 'sentence'
            headingText.value = ex.sentence
            answerBubble1.value = ex.options[0] ?? ''
            answerBubble2.value = ex.options[1] ?? ''
            answerBubble3.value = ex.options[2] ?? ''

            currentExercise.value = ex

            // Reset ALL answer state — nothing should be highlighted on load
            buttonFeedback.value = { index: -1, type: '' }
            correctAnswer.value = -1
        } else {
            lessonType.value = 'vocabulary'
        }

        if(ex.characterSentence !== '') {
            char?.playAnimation('talkAnimation', false)
            console.log(ex.characterSentence)
            speechBubbleVisible.value = true;
            characterSpeech.value = ex.characterSentence;
        }
        else {
            speechBubbleVisible.value = false;
        }
    }

    function selectAnswer(index) {
        const ex = currentExercise.value
        if (!ex) return

        // Ignore clicks after an answer has already been given
        if (buttonFeedback.value.index !== -1) return

        if (index === ex.correctOption) {
            buttonFeedback.value = { index, type: 'correct' }
        } else {
            char?.playAnimation('sadAnimation', false)
            buttonFeedback.value = { index, type: 'wrong' }
            correctAnswer.value = ex.correctOption   // reveal the right answer
        }

        hasSelectedAnswer.value = true;
    }

    async function initThreePanel() {
        const container = threeContainer.value
        if (!container) return

        const width = container.clientWidth
        const height = container.clientHeight

        threeScene = new THREE.Scene()
        threeScene.background = null

        threeCamera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100)
        threeCamera.position.set(0, 0.5, 3.5)
        threeCamera.lookAt(0, 0, 0)

        threeRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
        threeRenderer.setSize(width, height)
        threeRenderer.setPixelRatio(window.devicePixelRatio)
        threeRenderer.setClearColor(0x000000, 0)
        container.appendChild(threeRenderer.domElement)

        const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 2)
        threeScene.add(hemi)

        const dir = new THREE.DirectionalLight(0xffffff, 2)
        dir.position.set(5, 5, 5)
        threeScene.add(dir)

        if (appState.currentCharacter) {
            char = new Character(
                appState.currentCharacter.name,
                0,
                new THREE.Vector3(),
                appState.currentCharacter.modelPath,
                threeScene
            )
            await char.ready
            if (char.model) {
                char.model.position.y -= 1.4
                char.model.rotateY(THREE.MathUtils.degToRad(45))
            }
        }

        const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(1, 32, 32),
            new THREE.MeshStandardMaterial({ color: 0xeeeeee })
        )
        sphere.position.y = -2.4
        threeScene.add(sphere)

        emitter = new ParticleEmitter(threeScene)
    }

    function animateThreePanel() {
        requestAnimationFrame(animateThreePanel)
        clock.update()
        if (!threeRenderer) return

        const delta = clock.getDelta()
        if (char) char.update(delta)
        if (emitter) emitter.update(delta)
        threeRenderer.render(threeScene, threeCamera)
    }

    async function goHome() {
        const img = document.querySelector('.screen-transition-img')
        img.classList.add('exit')
        await new Promise((resolve) => setTimeout(resolve, 600))
        router.push('/')
    }

    const onKeyDown = (event) => {
        if (event.key === 'Enter' && !event.repeat) {
            if(!hasSelectedAnswer.value) return;
            event.preventDefault()
            showCurrentExercise()
        }
        if (event.key === 'p' && !event.repeat) {
            emitter.shoot('/textures/star_particle_white.png', 6, new THREE.Vector3(0, 0.3, -0.5), 0.85, 0.25, 0.8)
        }
    }

    onMounted(async () => {
        try {

            showVocabulary()

            await initThreePanel()
            // await char.ready()

            lesson.value = new Lesson()
            await lesson.value.getLesson(char.dialoguePath, appState.selectedLesson - 1)
            //Reset the selectedLesson so that when we go back to the ThreeScene no lesson is selected
            appState.selectedLesson = -1; 

            const introText = lesson.value.intro ?? ''
            if (introText) {
                char?.playAnimation('waveAnimation', false)
                characterSpeech.value = introText
                speechBubbleVisible.value = true
            } else {
                speechBubbleVisible.value = false
            }

            animateThreePanel()
        } catch (err) {
            console.error('Failed to load lesson:', err)
        }

        window.addEventListener('keydown', onKeyDown)
        const img = document.querySelector('.screen-transition-img')
        img.classList.add('enter')
    })

    onUnmounted(() => {
        window.removeEventListener('keydown', onKeyDown)
        if (threeRenderer) {
            threeRenderer.dispose()
            threeRenderer.domElement.remove()
        }
    })
</script>

<style scoped>
    .three-canvas-container {
        width: 100%;
        height: 100%;
    }

    .practice-page {
        position: relative;
        width: 100vw;
        height: 100vh;
        overflow: hidden;
        background-image: url('/images/background.png');
        background-size: cover;
        background-position: center;
        background-repeat: no-repeat;
        background-attachment: fixed;
    }

    .home-button {
        position: absolute;
        top: 20px;
        left: 20px;
        z-index: 10;
        width: 90px;
        height: 90px;
        padding: 10px 18px;
        border: none;
        border-radius: 50%;
        background: #F8F8F8;
        color: white;
        font-size: 15px;
        cursor: pointer;
        filter: drop-shadow(0px 4px #00000040);
    }

    .home-icon {
        width: 50px;
        height: 50px;
    }

    .enter-button {
        position: absolute;
        bottom: 20px;
        right: 20px;
        z-index: 10;
        width: 90px;
        height: 90px;
        padding: 10px 18px;
        border: none;
        border-radius: 50%;
        background: #F8F8F8;
        color: white;
        font-size: 15px;
        cursor: pointer;
        filter: drop-shadow(0px 4px #00000040);
    }

    .enter-button--disabled {
        filter: grayscale(1) opacity(0.4);
        cursor: not-allowed;
        pointer-events: none;
    }

    .enter-icon {
        width: 50px;
        height: 50px;
    }

    .home-button:hover {
        background: #F0F0F0;
    }

    .enter-button:hover {
        background: #F0F0F0;
    }

    .mii-panel {
        display: flex;
        width: 100%;
        height: 100%;
    }

    .three-panel {
        flex: 1.3;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
    }

    .three-panel img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
    }

    .practice-panel {
        flex: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        padding: 40px;
        text-align: center;
        font-size: 20px;
        color: #333;
    }

    .answer-button {
        background: url('/images/speechBubble.svg') center / 100% 100% no-repeat;
        border: none;
        padding: 1rem 1.5rem;
        cursor: pointer;
        color: #222;
        font: inherit;
        margin-bottom: 50px;
        font-size: 33px;
        font-weight: 600;
        width: 70%;
        min-height: 15%;
        transition: background-color 0.15s ease, filter 0.15s ease;
    }

    @keyframes shake {
        0%   { transform: translateX(0); }
        20%  { transform: translateX(-3px) rotate(-1deg); }
        40%  { transform: translateX(3px) rotate(1deg); }
        60%  { transform: translateX(-2px) rotate(-0.5deg); }
        80%  { transform: translateX(2px) rotate(0.5deg); }
        100% { transform: translateX(0); }
    }

    .answer-button:hover {
        animation: shake 0.35s ease-in-out;
        filter: brightness(0.95);
    }

    .answer-correct {
        background-image: url('/images/speechBubbleGreen.svg');
    }
    .answer-wrong {
        background-image: url('/images/speechBubbleRed.svg');
    }

    .answer-highlight {
        background-color: #c8e6c9;
        background-image: none;
        color: #1b5e20;
        box-shadow: 0 0 0 4px #4caf50;
    }

    .speech-bubble {
        background: url('/images/sentenceBubble.svg') center / 100% 100% no-repeat;
        width: 80%;
        min-height: 25%;
        margin: 0;
        padding: 1.5rem 2.5rem 3rem;
        box-sizing: border-box;

        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;

        font-size: 45px;
        font-weight: 700;
        line-height: 1.3;
        color: #222;
    }

    .character-speech-bubble {
        position: absolute;
        left: 4vw;              
        top: 13vh;
        z-index: 20;
        background: url('/images/thoughtBubble.svg') center / 100% 100% no-repeat;
        border: none;
        padding: 1.8rem 3rem 4.6rem;
        box-sizing: border-box;
        height: 30vh;
        width: 30vw;
        cursor: default;
        font: inherit;
        font-size: 30px;
        font-weight: 700;
        line-height: 1.25;
        color: #222;
        text-align: center;
        animation: float 2.4s ease-in-out infinite;
    }

    @keyframes float {
        0%, 100% { transform: translateY(0); }
        50%      { transform: translateY(-8px); }
    }

    .vocabulary-panel {
        flex: 2;
        display: flex;
        justify-content: flex-end;
        align-items: center;
        padding: 60px;
        padding-left: 190px;
        gap: 0px;
    }

    .vocab-column {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 18px;
        flex: 1;
    }

    .vocab-chip {
        background: url('/images/vocabularyBubble.svg') center / 100% 100% no-repeat;
        width: 100%;
        min-height: 140px;
        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 1rem 1.5rem;
        box-sizing: border-box;
        font-size: 38px;
        font-weight: 700;
        color: #222;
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
    }

    .screen-transition-img.enter {
        transform: translateX(-100%);
    }

    .screen-transition-img.exit {
        transform: translateX(0);
    }
</style>