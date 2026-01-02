/**
 * Application header component.
 */
import { Breadcrumbs } from './Breadcrumbs.jsx'
import { CopyPathButton } from './CopyPathButton.jsx'
import { ThemeToggle } from './ThemeToggle.jsx'
import { SearchInput } from './SearchInput.jsx'
import { WidthSlider } from './WidthSlider.jsx'

/**
 * Header component.
 */
export function Header({
  currentPath,
  absolutePath,
  currentUrl,
  currentTheme,
  currentWidth,
  onNavigate,
  onThemeChange,
  onWidthChange,
  onOpenFilePicker,
  onToggleSidebar,
  navigate,
  searchInputRef,
}) {
  return (
    <header class="app-header">
      <div class="header-left">
        <button
          class="hamburger-button"
          onClick={onToggleSidebar}
          title="Toggle sidebar (b)"
          aria-label="Toggle sidebar"
        >
          {'\u2630'}
        </button>
        <button
          class="header-logo"
          onClick={onOpenFilePicker}
          title="Open file picker (Ctrl+P)"
        >
          Glimpse
        </button>
        <Breadcrumbs path={currentPath} onNavigate={onNavigate} />
      </div>
      <div class="header-center">
        <SearchInput
          navigate={navigate}
          inputRef={searchInputRef}
        />
      </div>
      <div class="header-right">
        <WidthSlider
          currentWidth={currentWidth}
          onWidthChange={onWidthChange}
        />
        <CopyPathButton
          path={currentPath}
          absolutePath={absolutePath}
          url={currentUrl}
        />
        <ThemeToggle
          currentTheme={currentTheme}
          onThemeChange={onThemeChange}
        />
      </div>
    </header>
  )
}
