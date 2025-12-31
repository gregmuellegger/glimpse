/**
 * Content width slider component.
 */
import { MIN_WIDTH, MAX_WIDTH, applyWidth, setStoredWidth } from '../width.js'

/**
 * Width slider component.
 */
export function WidthSlider({ currentWidth, onWidthChange }) {
  const handleChange = (e) => {
    const width = parseInt(e.target.value, 10)
    applyWidth(width, document)
    setStoredWidth(width, localStorage)
    onWidthChange(width)
  }

  return (
    <div class="width-slider" title={`Content width: ${currentWidth}px`}>
      <input
        type="range"
        class="width-slider-input"
        min={MIN_WIDTH}
        max={MAX_WIDTH}
        value={currentWidth}
        onInput={handleChange}
      />
    </div>
  )
}
