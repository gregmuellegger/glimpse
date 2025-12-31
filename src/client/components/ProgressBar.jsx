/**
 * Progress bar component for showing loading state.
 *
 * Shows a thin animated bar at the top of the viewport during content loading.
 * Has a 50ms delay before appearing to avoid flash on fast loads.
 */
import { PROGRESS_BAR_DELAY } from '../progress-bar.js'

/**
 * ProgressBar component.
 * @param {{ loading: boolean }} props
 */
export function ProgressBar({ loading }) {
  const { useState, useEffect, useRef } = window.preactHooks || require('preact/hooks')

  const [visible, setVisible] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => {
    if (loading) {
      // Schedule showing the progress bar after delay
      timerRef.current = setTimeout(() => {
        setVisible(true)
        timerRef.current = null
      }, PROGRESS_BAR_DELAY)
    } else {
      // Hide immediately and cancel pending timer
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      setVisible(false)
    }

    // Cleanup on unmount
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
      }
    }
  }, [loading])

  if (!visible) {
    return null
  }

  return (
    <div class="progress-bar" role="progressbar" aria-busy="true">
      <div class="progress-bar-fill" />
    </div>
  )
}
