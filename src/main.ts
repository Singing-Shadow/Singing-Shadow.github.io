import { createApp } from 'vue'

import App from '@/App.vue'
import '@/assets/styles/index.css'
import { reveal } from '@/directives/reveal'
import router from '@/router'

const app = createApp(App)
app.use(router)
app.directive('reveal', reveal)
app.config.errorHandler = (error) => {
  console.error('[Pising]', error)
}
app.mount('#app')
