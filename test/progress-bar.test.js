import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

/**
 * Tests for ProgressBar constants and component behavior.
 *
 * The ProgressBar shows a thin animated bar at the top of the viewport
 * during content loading. It has a 50ms delay before appearing to avoid
 * flash on fast loads.
 *
 * These tests mock the preact hooks to verify the component's timer logic
 * without needing a DOM environment.
 */

describe('ProgressBar constants', () => {
  describe('PROGRESS_BAR_DELAY', () => {
    it('is 50 milliseconds', async () => {
      const { PROGRESS_BAR_DELAY } = await import('../src/client/progress-bar.js')
      expect(PROGRESS_BAR_DELAY).toBe(50)
    })
  })
})

describe('ProgressBar component', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.resetModules()
  })

  afterEach(() => {
    vi.useRealTimers()
    delete globalThis.window
  })

  /**
   * Creates mock hooks that track state, effects, and refs.
   * Returns an object with the mocks and tracking data.
   */
  function createMockHooks(initialVisible = false) {
    let visible = initialVisible
    const setVisible = vi.fn((v) => { visible = v })
    const ref = { current: null }
    let effectCleanup = null

    const hooks = {
      useState: vi.fn(() => [visible, setVisible]),
      useEffect: vi.fn((effect, _deps) => {
        effectCleanup = effect()
      }),
      useRef: vi.fn(() => ref),
    }

    globalThis.window = { preactHooks: hooks }

    return {
      hooks,
      getVisible: () => visible,
      setVisible,
      ref,
      getCleanup: () => effectCleanup,
    }
  }

  describe('initial rendering', () => {
    it('renders nothing when visible is false (initial state with loading=false)', async () => {
      createMockHooks(false)
      const { ProgressBar } = await import('../src/client/components/ProgressBar.jsx')

      const result = ProgressBar({ loading: false })

      expect(result).toBeNull()
    })

    it('renders nothing initially even when loading is true (before delay)', async () => {
      const mocks = createMockHooks(false)
      const { ProgressBar } = await import('../src/client/components/ProgressBar.jsx')

      const result = ProgressBar({ loading: true })

      // Before the delay, component still renders null
      expect(result).toBeNull()
      // Timer should be scheduled
      expect(mocks.ref.current).not.toBeNull()
    })
  })

  describe('timer scheduling', () => {
    it('schedules timer with PROGRESS_BAR_DELAY when loading becomes true', async () => {
      const mocks = createMockHooks(false)
      const { ProgressBar } = await import('../src/client/components/ProgressBar.jsx')
      const { PROGRESS_BAR_DELAY } = await import('../src/client/progress-bar.js')

      ProgressBar({ loading: true })

      // Timer should be pending
      expect(mocks.ref.current).not.toBeNull()

      // Advance time but not quite to the delay
      vi.advanceTimersByTime(PROGRESS_BAR_DELAY - 1)
      expect(mocks.setVisible).not.toHaveBeenCalled()

      // Advance past the delay
      vi.advanceTimersByTime(1)
      expect(mocks.setVisible).toHaveBeenCalledWith(true)
      expect(mocks.ref.current).toBeNull() // timer ref cleared after firing
    })

    it('sets visible to true after 50ms delay', async () => {
      const mocks = createMockHooks(false)
      const { ProgressBar } = await import('../src/client/components/ProgressBar.jsx')

      ProgressBar({ loading: true })

      vi.advanceTimersByTime(50)

      expect(mocks.setVisible).toHaveBeenCalledWith(true)
    })
  })

  describe('hiding behavior', () => {
    it('sets visible to false immediately when loading becomes false', async () => {
      const mocks = createMockHooks(false)
      const { ProgressBar } = await import('../src/client/components/ProgressBar.jsx')

      ProgressBar({ loading: false })

      expect(mocks.setVisible).toHaveBeenCalledWith(false)
    })

    it('clears pending timer when loading becomes false', async () => {
      // First, simulate that a timer was previously scheduled
      const ref = { current: null }
      let effectCleanup = null

      globalThis.window = {
        preactHooks: {
          useState: vi.fn(() => [false, vi.fn()]),
          useEffect: vi.fn((effect, _deps) => {
            effectCleanup = effect()
          }),
          useRef: vi.fn(() => ref),
        },
      }

      const { ProgressBar } = await import('../src/client/components/ProgressBar.jsx')

      // First render with loading=true to schedule timer
      ProgressBar({ loading: true })
      const scheduledTimer = ref.current
      expect(scheduledTimer).not.toBeNull()

      // Reset for second render
      vi.resetModules()

      // Use the same ref with the timer value
      const setVisible = vi.fn()
      globalThis.window = {
        preactHooks: {
          useState: vi.fn(() => [false, setVisible]),
          useEffect: vi.fn((effect, _deps) => { effect() }),
          useRef: vi.fn(() => ({ current: scheduledTimer })),
        },
      }

      const { ProgressBar: ProgressBar2 } = await import('../src/client/components/ProgressBar.jsx')

      // Spy on clearTimeout after timer is created
      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')

      // Render with loading=false
      ProgressBar2({ loading: false })

      // clearTimeout should have been called with the timer
      expect(clearTimeoutSpy).toHaveBeenCalled()

      clearTimeoutSpy.mockRestore()
    })

    it('cancels timer when loading becomes false before delay completes', async () => {
      const mocks = createMockHooks(false)
      const { ProgressBar } = await import('../src/client/components/ProgressBar.jsx')

      // Start loading
      ProgressBar({ loading: true })
      const scheduledTimer = mocks.ref.current
      expect(scheduledTimer).not.toBeNull()

      // Advance partway through delay
      vi.advanceTimersByTime(25)
      expect(mocks.setVisible).not.toHaveBeenCalledWith(true)

      // Reset for re-render with loading=false
      vi.resetModules()

      const setVisible2 = vi.fn()
      const ref2 = { current: scheduledTimer }
      globalThis.window = {
        preactHooks: {
          useState: vi.fn(() => [false, setVisible2]),
          useEffect: vi.fn((effect, _deps) => { effect() }),
          useRef: vi.fn(() => ref2),
        },
      }

      const { ProgressBar: ProgressBar2 } = await import('../src/client/components/ProgressBar.jsx')
      ProgressBar2({ loading: false })

      // Timer ref should be cleared
      expect(ref2.current).toBeNull()

      // Complete the remaining delay - setVisible(true) should NOT be called
      // because the timer was cancelled
      vi.advanceTimersByTime(25)
      expect(setVisible2).toHaveBeenCalledWith(false) // Only false, never true
      expect(setVisible2).not.toHaveBeenCalledWith(true)
    })
  })

  describe('cleanup on unmount', () => {
    it('returns cleanup function from useEffect', async () => {
      const mocks = createMockHooks(false)
      const { ProgressBar } = await import('../src/client/components/ProgressBar.jsx')

      ProgressBar({ loading: true })

      const cleanup = mocks.getCleanup()
      expect(cleanup).toBeInstanceOf(Function)
    })

    it('clears timer on unmount when timer is pending', async () => {
      const ref = { current: null }
      let cleanup = null

      globalThis.window = {
        preactHooks: {
          useState: vi.fn(() => [false, vi.fn()]),
          useEffect: vi.fn((effect, _deps) => {
            cleanup = effect()
          }),
          useRef: vi.fn(() => ref),
        },
      }

      const { ProgressBar } = await import('../src/client/components/ProgressBar.jsx')

      ProgressBar({ loading: true })

      // Timer should be set
      const timerValue = ref.current
      expect(timerValue).not.toBeNull()

      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')

      // Call cleanup (simulates unmount)
      cleanup()

      expect(clearTimeoutSpy).toHaveBeenCalled()

      clearTimeoutSpy.mockRestore()
    })

    it('does not call clearTimeout on unmount when no timer is pending', async () => {
      const ref = { current: null }
      let cleanup = null

      globalThis.window = {
        preactHooks: {
          useState: vi.fn(() => [false, vi.fn()]),
          useEffect: vi.fn((effect, _deps) => {
            cleanup = effect()
          }),
          useRef: vi.fn(() => ref),
        },
      }

      const { ProgressBar } = await import('../src/client/components/ProgressBar.jsx')

      ProgressBar({ loading: false })

      // ref.current should still be null (no timer scheduled)
      expect(ref.current).toBeNull()

      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')

      // Call cleanup
      cleanup()

      // clearTimeout should not have been called
      expect(clearTimeoutSpy).not.toHaveBeenCalled()

      clearTimeoutSpy.mockRestore()
    })
  })

})
