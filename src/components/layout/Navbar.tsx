import { useRef, type MouseEvent } from 'react'
import { CATEGORIES } from '../../data/seedData'
import type { CategoryId, Theme } from '../../schemas/vaultSchema'
import { Icon } from '../ui/Icon'

export type RouteView = 'overview' | CategoryId

const NAV_ITEMS: ReadonlyArray<{ id: RouteView; label: string }> = [
  { id: 'overview', label: 'Overview' },
  ...CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
]

interface NavbarProps {
  activeView: RouteView
  theme: Theme
  rawAccent: string
  menuOpen: boolean
  onToggleMenu: () => void
  onCloseMenu: () => void
  onSameRouteClick: (event: MouseEvent<HTMLAnchorElement>, id: string) => void
  onOpenAccent: (trigger: HTMLElement | null) => void
  onToggleTheme: () => void
  onOpenAdd: (trigger: HTMLElement | null) => void
}

/** Sticky navigation bar with text-only desktop links and wipe-bar icon hover reveal. */
export function Navbar({
  activeView,
  theme,
  rawAccent,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onSameRouteClick,
  onOpenAccent,
  onToggleTheme,
  onOpenAdd,
}: NavbarProps) {
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  const renderLinks = () =>
    NAV_ITEMS.map((item) => (
      <a
        className="nav-link"
        key={item.id}
        href={`#${item.id}`}
        aria-current={activeView === item.id ? 'page' : undefined}
        onClick={(e) => onSameRouteClick(e, item.id)}
      >
        <span>{item.label}</span>
        <span className="nav-icon" aria-hidden="true">
          <Icon name={item.id} size={17} />
        </span>
      </a>
    ))

  return (
    <header
      className="site-header"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && menuOpen) {
          onCloseMenu()
          menuButtonRef.current?.focus()
        }
      }}
    >
      <div className="wrap header-row">
        <a
          className="brand"
          href="#overview"
          onClick={(e) => onSameRouteClick(e, 'overview')}
          aria-label="UX Vault Overview"
        >
          <span className="brand-mark">
            <Icon name="overview" size={17} />
          </span>
          <span>UX VAULT</span>
        </a>

        <nav className="desktop-nav" aria-label="Primary navigation">
          {renderLinks()}
        </nav>

        <div className="header-actions flex items-center">
          <button
            type="button"
            className="icon-action"
            aria-label="Accent color"
            title="Accent color"
            onClick={(e) => onOpenAccent(e.currentTarget)}
          >
            <span className="color-dot" style={{ background: rawAccent }} />
          </button>

          <button
            type="button"
            className="icon-action"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            onClick={onToggleTheme}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>

          <button
            type="button"
            className="icon-action header-add"
            aria-label="Add entry"
            onClick={(e) => onOpenAdd(e.currentTarget)}
          >
            <Icon name="plus" />
            <span>Add</span>
          </button>

          <button
            type="button"
            ref={menuButtonRef}
            className="icon-action menu-button"
            aria-label="Navigation menu"
            aria-expanded={menuOpen}
            aria-controls="compact-nav"
            onClick={onToggleMenu}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>
        </div>
      </div>

      <nav
        id="compact-nav"
        className="wrap compact-nav"
        aria-label="Primary navigation"
        hidden={!menuOpen}
      >
        {renderLinks()}
        <button
          type="button"
          className="nav-link compact-add"
          onClick={() => {
            onCloseMenu()
            onOpenAdd(menuButtonRef.current)
          }}
        >
          <Icon name="plus" size={17} /> Add entry
        </button>
      </nav>
    </header>
  )
}
