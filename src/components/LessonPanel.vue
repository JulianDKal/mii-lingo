<template>
    <aside class="left-panel">
        <div class="left-panel__top-wrap">
        <img class="left-panel__top" src="/images/lessonTop.svg" alt="" />
        <div class="left-panel__name">{{ characterName }}</div>
        </div>

        <div class="left-panel__body">
        <div class="left-panel__content">
            <LessonCard
            v-for="lesson in lessons"
            :key="lesson.lessonNumber"
            :lessonName="lesson.title"
            :lessonKey="lesson.lessonNumber"
            @on-lesson-selected="$emit('onLessonSelected', $event)"
            />
        </div>
        </div>
    </aside>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import LessonCard from './LessonCard.vue'

const props = defineProps({
  jsonPath: { type: String, required: true },
})

const lessons = ref([])
const characterName = ref('')

const emit = defineEmits(['onLessonSelected'])

async function load() {
    try {
        console.log(props.jsonPath)
        const res = await fetch(props.jsonPath)
        const data = await res.json()
        lessons.value = data.Lessons ?? []
        // Use whatever field holds the name; fall back to the filename
        characterName.value = data.name ?? props.jsonPath.split('/').pop()?.replace('.json', '') ?? ''

    } catch (err) {
        console.error('LeftPanel failed to load', props.jsonPath, err)
    }
}

onMounted(load)
watch(() => props.jsonPath, load)
</script>

<style scoped>
.left-panel {
    position: fixed;
    left: 0;
    top: 0;
    height: 100vh;
    width: 33vw;          
    z-index: 30;           
    pointer-events: none; 
    display: flex;
    flex-direction: column;
    align-items: center;
}

.left-panel__top {
    pointer-events: auto;
    width: 88%;
    margin-top: 18px;
    flex-shrink: 0;
    display: block;
    background-color: #ffffff;
    border-radius: 25% 25% 0 0;
    z-index: 2;
}

.left-panel__top-wrap {
    position: relative;
    width: 100%;
    margin-top: 18px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
}

.left-panel__name {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 65%;
    min-height: 30%;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 10px 22px;
    box-sizing: border-box;
    border-radius: 25px;
    background: rgba(64, 64, 64, 0.7);   /* dark gray, semitransparent */
    color: #fff;
    font: inherit;
    font-size: 50px;
    font-weight: 700;
    pointer-events: none;
    z-index: 10;
}

.left-panel__body {
  pointer-events: auto;
  width: 88%;
  flex: 1;                     /* fill the rest of the panel */
  margin-top: 0;               /* no gap to the top */
  margin-bottom: 18px;         /* slight gap to the bottom */
  margin-top: -80px;
  background: #ffffff;
  border-radius: 18px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
  box-sizing: border-box;
  padding: 16px;
  padding-left: 25px;
  padding-right: 25px;
  padding-top: 12vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;            /* keep rounded corners */
}

.left-panel__content {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  overflow-y: auto;            /* scroll if many lessons */
}
</style>