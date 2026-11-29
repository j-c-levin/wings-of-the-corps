import { mount } from 'svelte'
import './ui/theme.css'
import './ui/cards.css'
import App from './ui/App.svelte'
import { expose, game } from './ui/store.svelte'

game.boot()
expose()

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
