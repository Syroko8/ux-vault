import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react'
import { Navbar, type RouteView } from './components/layout/Navbar'
import { AccentModal } from './components/modals/AccentModal'
import { InspectorModal } from './components/modals/InspectorModal'
import { ItemFormModal } from './components/modals/ItemFormModal'
import { OverviewPage } from './components/overview/OverviewPage'
import { ConfirmModal } from './components/ui/ConfirmModal'
import { Toast } from './components/ui/Toast'
import { CategoryWorkspace } from './components/workspace/CategoryWorkspace'
import { CATEGORIES } from './data/seedData'
import {
  createNewTagSchema,
  type CategoryId,
  type Theme,
  type VaultItem,
  type VaultLibrary,
} from './schemas/vaultSchema'
import {
  accentKey,
  accentTokens,
  createSampleLibrary,
  libraryKey,
  orange,
  readAccent,
  readLibrary,
  readLocal,
  themeKey,
  writeLocal,
} from './utils/appearance'
import { defaultSpecimen, loadFont } from './utils/fonts'

type OverlayState =
  | { kind: 'accent' | 'reset' | 'add' }
  | { kind: 'inspect' | 'edit' | 'delete'; id: string }

const ROUTE_IDS: ReadonlyArray<RouteView> = [
  'overview',
  ...CATEGORIES.map((c) => c.id),
]

export default function App() {
  const [library, setLibrary] = useState<VaultLibrary>(readLibrary)
  const [theme, setTheme] = useState<Theme>(() =>
    readLocal(themeKey) === 'dark' ? 'dark' : 'light',
  )
  const [accent, setAccent] = useState(readAccent)
  const [route, setRoute] = useState(() => ({
    hash: location.hash.slice(1),
    focus: false,
  }))
  const [menuOpen, setMenuOpen] = useState(false)
  const [overlay, setOverlay] = useState<OverlayState | null>(null)
  const [specimen, setSpecimen] = useState(defaultSpecimen)
  const [toast, setToast] = useState('')

  const toastTimerRef = useRef(0)
  const openerRef = useRef<HTMLElement | null>(null)
  const restoreFocusRef = useRef(false)

  const view: RouteView = ROUTE_IDS.find((id) => id === route.hash) ?? 'overview'
  // The landing is an immersive, always-dark stage over the WebGL owl: no navbar, dark tokens.
  const isLanding = view === 'overview'
  const showNavbar = !isLanding
  const activeTheme: Theme = isLanding ? 'dark' : theme
  const counts = Object.fromEntries(
    CATEGORIES.map((c) => [
      c.id,
      library.items.filter((i) => i.category === c.id).length,
    ]),
  ) as Record<CategoryId, number>
  const activeItem =
    overlay && 'id' in overlay
      ? library.items.find((item) => item.id === overlay.id)
      : undefined
  const rawAccent = accent.selected === 'orange' ? orange(activeTheme) : accent.selected

  useEffect(() => {
    function handleHash() {
      setRoute({ hash: location.hash.slice(1), focus: true })
      setMenuOpen(false)
      setOverlay(null)
    }
    window.addEventListener('hashchange', handleHash)
    return () => {
      window.removeEventListener('hashchange', handleHash)
      window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  useEffect(() => {
    library.items.forEach((item) => {
      if (item.category === 'typography') loadFont(item.googleFont)
    })
  }, [library.items])

  useLayoutEffect(() => {
    const categoriesHash = route.hash === 'categories'
    if (!route.focus && !categoriesHash) return
    const target = document.getElementById(categoriesHash ? 'categories' : 'view-title')
    target?.focus({ preventScroll: true })
    if (categoriesHash) {
      target?.scrollIntoView({
        behavior:
          route.focus && !matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'smooth'
            : 'instant',
      })
    } else {
      window.scrollTo(0, 0)
    }
  }, [route])

  function notify(message: string) {
    window.clearTimeout(toastTimerRef.current)
    setToast(message)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3800)
  }

  function persistLibrary(next: VaultLibrary, message: string) {
    setLibrary(next)
    notify(
      writeLocal(libraryKey, JSON.stringify(next))
        ? message
        : `${message}. Browser storage is unavailable; changes last for this session.`,
    )
  }

  function openOverlay(
    next: OverlayState,
    trigger: HTMLElement | null = document.activeElement as HTMLElement | null,
  ) {
    openerRef.current = trigger
    setOverlay(next)
  }

  useLayoutEffect(() => {
    if (overlay || !restoreFocusRef.current) return
    restoreFocusRef.current = false
    const previousTrigger = openerRef.current
    if (previousTrigger?.isConnected && previousTrigger.getClientRects().length) {
      previousTrigger.focus()
    } else {
      document.getElementById('view-title')?.focus({ preventScroll: true })
    }
  }, [overlay])

  function closeOverlay() {
    restoreFocusRef.current = true
    setOverlay(null)
  }

  function handleAddTag(category: CategoryId, input: string): string | null {
    const existing = library.tagsByCategory[category]
    const parsed = createNewTagSchema(existing).safeParse(input)
    if (!parsed.success) {
      return parsed.error.issues[0]?.message ?? 'Enter a valid tag name.'
    }
    persistLibrary(
      {
        ...library,
        tagsByCategory: {
          ...library.tagsByCategory,
          [category]: [...existing, parsed.data],
        },
      },
      `Added ${parsed.data}`,
    )
    return null
  }

  function handleToggleFavorite(item: VaultItem) {
    persistLibrary(
      {
        ...library,
        items: library.items.map((i) =>
          i.id === item.id ? { ...i, favorite: !i.favorite } : i,
        ),
      },
      item.favorite ? 'Removed from favorites' : 'Added to favorites',
    )
  }

  function handleSameRouteClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return
    }
    setMenuOpen(false)
    if (location.hash === `#${id}`) {
      setRoute({ hash: id, focus: true })
    }
  }

  return (
    <div
      className="app"
      data-theme={activeTheme}
      style={accentTokens(rawAccent, activeTheme) as CSSProperties}
    >
      {showNavbar && (
        <Navbar
          activeView={view}
          theme={theme}
          rawAccent={rawAccent}
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((prev) => !prev)}
          onCloseMenu={() => setMenuOpen(false)}
          onSameRouteClick={handleSameRouteClick}
          onOpenAccent={(trigger) => openOverlay({ kind: 'accent' }, trigger)}
          onToggleTheme={() => {
            const nextTheme: Theme = theme === 'light' ? 'dark' : 'light'
            setTheme(nextTheme)
            if (!writeLocal(themeKey, nextTheme)) {
              notify('Theme changed for this session only.')
            }
          }}
          onOpenAdd={(trigger) => openOverlay({ kind: 'add' }, trigger)}
        />
      )}

      <main>
        {view === 'overview' ? (
          <OverviewPage
            counts={counts}
            total={library.items.length}
            onReset={() => openOverlay({ kind: 'reset' })}
          />
        ) : (
          <CategoryWorkspace
            key={view}
            category={view}
            items={library.items.filter((i) => i.category === view)}
            tags={library.tagsByCategory[view]}
            specimen={specimen}
            onChangeSpecimen={setSpecimen}
            onOpenAdd={() => openOverlay({ kind: 'add' })}
            onAddTag={(tag) => handleAddTag(view, tag)}
            onInspect={(item) => openOverlay({ kind: 'inspect', id: item.id })}
            onToggleFavorite={handleToggleFavorite}
            notify={notify}
          />
        )}
      </main>

      {overlay?.kind === 'accent' && (
        <AccentModal
          accent={accent}
          theme={theme}
          toastMessage={toast}
          onUpdate={(next) => {
            setAccent(next)
            if (!writeLocal(accentKey, JSON.stringify(next))) {
              notify(
                'Accent changed for this session only. Browser storage is unavailable.',
              )
            }
          }}
          onClose={closeOverlay}
        />
      )}

      {(overlay?.kind === 'add' || overlay?.kind === 'edit') && (
        <ItemFormModal
          item={activeItem}
          initialCategory={view === 'overview' ? 'typography' : view}
          tagsByCategory={library.tagsByCategory}
          toastMessage={toast}
          onAddTag={handleAddTag}
          notify={notify}
          onClose={closeOverlay}
          onSave={(savedItem) => {
            persistLibrary(
              {
                ...library,
                items: activeItem
                  ? library.items.map((i) => (i.id === savedItem.id ? savedItem : i))
                  : [savedItem, ...library.items],
              },
              activeItem ? 'Entry updated' : 'Entry added',
            )
            closeOverlay()
          }}
        />
      )}

      {overlay?.kind === 'inspect' && activeItem && (
        <InspectorModal
          item={activeItem}
          specimen={specimen}
          toastMessage={toast}
          onClose={closeOverlay}
          onToggleFavorite={() => handleToggleFavorite(activeItem)}
          onEdit={() => setOverlay({ kind: 'edit', id: activeItem.id })}
          onDelete={() => setOverlay({ kind: 'delete', id: activeItem.id })}
          notify={notify}
        />
      )}

      {overlay?.kind === 'reset' && (
        <ConfirmModal
          title="Reset sample data?"
          label="UX Vault / Library"
          message="Restore the curated sample entries and default tags? This replaces your library but keeps your appearance settings."
          confirmLabel="Restore samples"
          toastMessage={toast}
          onCancel={closeOverlay}
          onConfirm={() => {
            persistLibrary(createSampleLibrary(), 'Sample library restored')
            closeOverlay()
          }}
        />
      )}

      {overlay?.kind === 'delete' && activeItem && (
        <ConfirmModal
          title="Delete entry?"
          label="UX Vault / Library"
          message={`“${activeItem.title}” will be removed from your library.`}
          confirmLabel="Delete entry"
          toastMessage={toast}
          onCancel={() => setOverlay({ kind: 'inspect', id: activeItem.id })}
          onConfirm={() => {
            persistLibrary(
              {
                ...library,
                items: library.items.filter((i) => i.id !== activeItem.id),
              },
              'Entry deleted',
            )
            closeOverlay()
          }}
        />
      )}

      {!overlay && <Toast message={toast} />}
    </div>
  )
}
