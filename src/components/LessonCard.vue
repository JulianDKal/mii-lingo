<template>
    <div
        class="lesson-card"
        :class="{ 
            'lesson-card--selected': isSelected,
            'lesson-card--unreachable': isUnreachable
        }"
        
        @click="selectLesson"
    >
        <span class="lesson-card__name">{{ lessonName }}</span>
        <img
        :src="checkIcon"
        :class="['lesson-card__check', { 'lesson-card__check--done': isCompleted }]"
        alt=""
        />
    </div>
</template>

<script setup>
import { computed } from 'vue'
import checkIcon from '../assets/check.svg'
import { appState } from '../state'

const props = defineProps({
    lessonName: { type: String, required: true },
    lessonKey: { type: Number, required: true },
})

const emit = defineEmits(['onLessonSelected'])

const isCompleted = computed(() => {
  const level = appState.currentCharacter?.level ?? 0
  return props.lessonKey + 1 <= level
})

const isUnreachable = computed(() => {
  const level = appState.currentCharacter?.level ?? 0
  return props.lessonKey > level
})

const isSelected = computed(() => appState.selectedLesson === props.lessonKey)

function selectLesson() {
    // isSelected = true;
    emit('onLessonSelected', props.lessonKey)
}
</script>

<style scoped>
.lesson-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 90%;
    min-height: 64px;
    padding: 12px 18px;
    margin-left: 15px;
    margin-right: 15px;
    box-sizing: border-box;
    border-radius: 12px;
    background: rgba(250, 250, 250, 0.85);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
    transition: transform 0.15s ease, background-color 0.15s ease;
    cursor: pointer;
    position: relative;
    z-index: 0;
}

.lesson-card__name {
    font-size: 20px;
    font-weight: 600;
    color: #222;
}

.lesson-card__check {
    width: 28px;
    height: 28px;
    filter: grayscale(1) opacity(0.4);
}

.lesson-card:hover {
    transform: scale(1.1);
}

.lesson-card--selected {
    transform: scale(1.1);
    background: rgba(200, 200, 200, 0.95);
    z-index: 1;
}

.lesson-card__check--done {
    filter: none;
}

.lesson-card--unreachable {
  filter: grayscale(1) opacity(0.4);
  cursor: not-allowed;
  pointer-events: none;
}

.lesson-card--unreachable:hover {
  transform: none;
}
</style>