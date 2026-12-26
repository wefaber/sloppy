import { useEffect, useRef, useState } from 'react'
import type { IconComponent } from 'runeicons-react'
import {
  ChartBar,
  ClipboardList,
  FileText,
  LayoutGrid,
  ListFilter,
} from 'runeicons-react'
import {
  BackToTop,
  Button,
  Chip,
  Dock,
  SectionTransition,
  Tile,
} from '@wefaber/ui'
import { FixPack } from '@/components/FixPack'
import { Glyph } from '@/components/Glyph'
import { ImageGrid } from '@/components/ImageGrid'
import { Resumen } from '@/components/Resumen'
import { TellDock } from '@/components/TellDock'
import { TellsSection } from '@/components/TellsSection'
import { TextFixed } from '@/components/TextFixed'
import { tellsOn } from '@/lib/report'
import type { SlopFixPack, SlopTell } from '@/lib/pack-types'

const DOCK_WIDTH = 460
const SECTION_IDS = [
  'resumen',
  'imagenes',
  'texto',
  'tells',
  'tarea',
] as const
export type ReportSection = (typeof SECTION_IDS)[number]

/** Some sections exist only for one kind of report: a link to one of them opens the summary on the others. */
const hasSection = (pack: SlopFixPack, id: ReportSection) =>
  id === 'imagenes'
    ? pack.subject === 'image'
    : id === 'texto'
      ? pack.texts?.some((text) => text.fixed !== undefined) === true
      : true

const sectionFromHash = (pack: SlopFixPack): ReportSection | null => {
  if (typeof window === 'undefined') return null
  const hash = window.location.hash.slice(1) as ReportSection
  if (!SECTION_IDS.includes(hash)) return null
  return hasSection(pack, hash) ? hash : null
}

interface SectionEntry {
  id: ReportSection
  label: string
  icon: IconComponent
  badge?: number
}

/** The report itself: a sticky section index on desktop, floating chips on a phone, and tell details in a dock. */
export function ReportView({
  pack,
  initialSection,
  initialImage = null,
}: {
  pack: SlopFixPack
  initialSection?: ReportSection
  initialImage?: string | null
}) {
  const isImage = pack.subject === 'image'
  const [section, setSection] = useState<ReportSection>(() => {
    if (initialSection && hasSection(pack, initialSection))
      return initialSection
    return sectionFromHash(pack) ?? 'resumen'
  })
  const [image, setImage] = useState<string | null>(initialImage)
  const [selectedTell, setSelectedTell] = useState<SlopTell | null>(null)
  const [viewport, setViewport] = useState(() =>
    typeof window === 'undefined' ? 1280 : window.innerWidth,
  )
  const lastFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const onResize = () => setViewport(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const onHash = () => {
      const next = sectionFromHash(pack)
      if (next) setSection(next)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [pack])

  const dockOpen = Boolean(selectedTell)
  useEffect(() => {
    if (!dockOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setSelectedTell(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      lastFocus.current?.focus()
    }
  }, [dockOpen])

  const dockWidth = Math.min(DOCK_WIDTH, viewport)
  const visibleTells = image ? tellsOn(pack, image).length : pack.tells.length
  const sections: SectionEntry[] = [
    { id: 'resumen', label: 'Resumen', icon: ChartBar },
    ...(isImage
      ? [
          {
            id: 'imagenes' as const,
            label: 'Imágenes',
            icon: LayoutGrid,
            badge: pack.images?.length,
          },
        ]
      : []),
    ...(hasSection(pack, 'texto')
      ? [
          {
            id: 'texto' as const,
            label: 'Texto corregido',
            icon: FileText,
          },
        ]
      : []),
    { id: 'tells', label: 'Tells', icon: ListFilter, badge: visibleTells },
    { id: 'tarea', label: 'Tarea para un agente', icon: ClipboardList },
  ]
  const current = sections.find((entry) => entry.id === section) ?? sections[0]!

  const go = (next: ReportSection) => {
    setSection(next)
    setSelectedTell(null)
    const { pathname, search } = globalThis.location ?? {
      pathname: '/',
      search: '',
    }
    globalThis.history?.replaceState(null, '', `${pathname}${search}#${next}`)
  }

  const selectImage = (file: string) => {
    setSelectedTell(null)
    setImage((currentImage) => (currentImage === file ? null : file))
  }

  const openTell = (tell: SlopTell) => {
    lastFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    setSelectedTell(tell)
  }

  const clearImage = () => {
    setImage(null)
    setSelectedTell(null)
  }

  return (
    <>
      <div className="grid gap-gutter lg:grid-cols-[236px_minmax(0,1fr)] lg:items-start">
        <aside className="hidden lg:block">
          <nav
            aria-label="Secciones del reporte"
            className="sticky top-5 grid gap-1 rounded-tile border border-(--tile-edge) bg-surface p-tile"
          >
            <p className="px-3 pb-1 text-meta text-muted">Reporte</p>
            {sections.map((entry) => {
              const active = entry.id === section
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => go(entry.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-9 items-center gap-2 rounded-control px-3 py-2 text-left text-body transition-colors duration-(--dur-fast) pointer-coarse:min-h-11 ${
                    active
                      ? 'bg-text/8 font-medium text-text'
                      : 'text-muted hover:bg-text/8 hover:text-text'
                  }`}
                >
                  <Glyph icon={entry.icon} />
                  <span className="min-w-0 flex-1">{entry.label}</span>
                  {entry.badge != null ? (
                    <span className="font-mono text-meta text-muted tabular-nums">
                      {entry.badge}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </nav>
        </aside>

        <div className="grid min-w-0 gap-gutter">
          <nav
            aria-label="Secciones del reporte"
            className="sticky top-0 z-20 -mx-4 border-b border-border bg-bg sm:-mx-6 lg:hidden"
          >
            <div
              role="tablist"
              className="flex gap-1.5 overflow-x-auto py-2.5 [scrollbar-width:none]"
            >
              {sections.map((entry) => (
                <Chip
                  key={entry.id}
                  role="tab"
                  selected={entry.id === section}
                  aria-controls="reporte-seccion"
                  onClick={() => go(entry.id)}
                  className="gap-1.5 font-sans text-body"
                >
                  <Glyph icon={entry.icon} size={14} />
                  {entry.label}
                </Chip>
              ))}
            </div>
          </nav>

          {image ? (
            <div
              role="status"
              className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-card border border-accent/50 bg-accent/8 px-4 py-2.5 text-body"
            >
              <p className="min-w-0 flex-1">
                Viendo sólo{' '}
                <span className="font-mono text-meta break-all">{image}</span>
              </p>
              <Button variant="ghost" onClick={clearImage}>
                Ver todas
              </Button>
            </div>
          ) : null}

          <div id="reporte-seccion" role="tabpanel" aria-label={current.label}>
            <SectionTransition id={section} lift={false}>
              {section === 'resumen' ? <Resumen pack={pack} /> : null}
              {section === 'imagenes' && isImage ? (
                <Tile title="Imágenes">
                  <p className="mb-3 max-w-[65ch] text-body text-muted">
                    Peor primero. Tocá un diseño para ver sólo sus tells y su
                    tarea; tocá de nuevo para ver todo.
                  </p>
                  <ImageGrid
                    images={pack.images ?? []}
                    selected={image}
                    onSelect={selectImage}
                  />
                </Tile>
              ) : null}
              {section === 'texto' ? (
                <Tile title="Texto corregido">
                  <TextFixed pack={pack} />
                </Tile>
              ) : null}
              {section === 'tells' ? (
                <Tile title="Tells">
                  <TellsSection
                    pack={pack}
                    image={image}
                    onOpenTell={openTell}
                  />
                </Tile>
              ) : null}
              {section === 'tarea' ? (
                <Tile title="Tarea para un agente">
                  <FixPack pack={pack} image={image} />
                </Tile>
              ) : null}
            </SectionTransition>
          </div>
        </div>
      </div>

      <Dock open={dockOpen} width={dockWidth}>
        {selectedTell ? (
          <TellDock
            pack={pack}
            tell={selectedTell}
            image={image}
            onClose={() => setSelectedTell(null)}
          />
        ) : null}
      </Dock>

      <BackToTop
        label="Volver arriba"
        right={dockOpen && viewport > DOCK_WIDTH ? dockWidth + 24 : 24}
      />
    </>
  )
}
