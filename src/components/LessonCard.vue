<template>
    <div class="lesson-card">
        <span class="lesson-card__name">{{ lessonName }}</span>
        <img
        :src="checkIcon"
        :class="['lesson-card__check', { 'lesson-card__check--done': completed }]"
        alt=""
        />
    </div>
</template>

<script setup>
import checkIcon from '../assets/check.svg'

defineProps({
    lessonName: { type: String, required: true },
    completed: { type: Boolean, default: false },
})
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
    transition: transform 0.15s ease;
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

.lesson-card__check--done {
  filter: none;  
}
</style>