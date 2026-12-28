import { reactive } from "vue";

export const appState = reactive({
  currentCharacter: null,
  hasSeenIntro: false,
  selectedLesson: 0,
  lessonSelected: false
});