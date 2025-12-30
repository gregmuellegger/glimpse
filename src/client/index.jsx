import { render } from 'preact'
import * as hooks from 'preact/hooks'
import { App } from './components/App.jsx'
import './styles.css'

// Make hooks available globally for components
window.preactHooks = hooks

render(<App />, document.getElementById('app'))
