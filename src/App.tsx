import { useState, type MouseEvent } from 'react'
import { Navbar } from './components/layout/Navbar'
import { AppOverlays } from './components/modals/AppOverlays'
import { OverviewPage } from './components/overview/OverviewPage'
import { Toast } from './components/ui/Toast'
import { CategoryWorkspace } from './components/workspace/CategoryWorkspace'
import { useAppearance } from './hooks/useAppearance'
import { useHashRoute } from './hooks/useHashRoute'
import { useLibrary } from './hooks/useLibrary'
import { useOverlay } from './hooks/useOverlay'
import { useToast } from './hooks/useToast'
import { useTypographyFonts } from './hooks/useTypographyFonts'
import { overlayItemId } from './types/overlay'
import { isPlainLeftClick } from './utils/events'
import { defaultSpecimen } from './utils/fonts'
import { countByCategory, findItem, itemsInCategory } from './utils/library'
import { defaultFormCategory } from './utils/routing'

export default function App() {
  const { toast, notify } = useToast()
  const [menuOpen, setMenuOpen] = useState(false)
  const {
    overlay,
    open: openOverlay,
    switchTo: switchOverlay,
    close: closeOverlay,
    dismiss: dismissOverlay,
  } = useOverlay()
  // Any navigation closes the mobile menu and drops the open dialog without restoring focus.
  const { view, reselect } = useHashRoute({
    onNavigate: () => {
      setMenuOpen(false)
      dismissOverlay()
    },
  })
  // The landing is an immersive, always-dark stage over the WebGL owl: no navbar, dark tokens.
  const isLanding = view === 'overview'
  const showNavbar = !isLanding
  const { theme, activeTheme, accent, rawAccent, accentStyle, toggleTheme, updateAccent } =
    useAppearance({ isLanding, notify })
  const { library, addTag, toggleFavorite, saveItem, deleteItem } = useLibrary({ notify })
  const [specimen, setSpecimen] = useState(defaultSpecimen)

  const counts = countByCategory(library.items)
  const activeItem = findItem(library.items, overlayItemId(overlay))

  useTypographyFonts(library.items)

  function handleSameRouteClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (!isPlainLeftClick(event)) return
    setMenuOpen(false)
    reselect(id)
  }

  return (
    <div
      className="app"
      data-theme={activeTheme}
      style={accentStyle}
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
          onToggleTheme={toggleTheme}
          onOpenAdd={(trigger) => openOverlay({ kind: 'add' }, trigger)}
        />
      )}

      <main>
        {view === 'overview' ? (
          <OverviewPage
            counts={counts}
            total={library.items.length}
          />
        ) : (
          <CategoryWorkspace
            key={view}
            category={view}
            items={itemsInCategory(library.items, view)}
            tags={library.tagsByCategory[view]}
            specimen={specimen}
            onChangeSpecimen={setSpecimen}
            onOpenAdd={() => openOverlay({ kind: 'add' })}
            onAddTag={(tag) => addTag(view, tag)}
            onInspect={(item) => openOverlay({ kind: 'inspect', id: item.id })}
            onToggleFavorite={toggleFavorite}
            notify={notify}
          />
        )}
      </main>

      <AppOverlays
        overlay={overlay}
        activeItem={activeItem}
        toast={toast}
        notify={notify}
        onClose={closeOverlay}
        onSwitch={switchOverlay}
        accent={accent}
        theme={theme}
        onUpdateAccent={updateAccent}
        initialCategory={defaultFormCategory(view)}
        tagsByCategory={library.tagsByCategory}
        onAddTag={addTag}
        onSaveItem={saveItem}
        specimen={specimen}
        onToggleFavorite={toggleFavorite}
        onDeleteItem={deleteItem}
      />

      {/* Open dialogs announce status inline, so the page-level toast yields to them. */}
      {!overlay && <Toast message={toast} />}
    </div>
  )
}
