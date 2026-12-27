import { createRouter, createWebHistory } from 'vue-router'
import ThreeScene from './components/ThreeScene.vue'
import PracticePage from './components/PracticePage.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: ThreeScene },
    { path: '/practice', component: PracticePage },
  ],
})

export default router