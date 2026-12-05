import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { Button, EmptyState } from '@wefaber/ui'

/** The empty screen: drop the pack, open it, or load the sample. */
export function Dropzone({
  onFile,
  onSample,
  error,
}: {
  onFile: (file: File) => void
  onSample: () => void
  error: string | null
}) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  return (
    <EmptyState className={`grid gap-3 ${over ? 'border-accent' : ''}`}>
      <p className="text-body-lg text-text">
        Arrastrá el{' '}
        <code className="font-mono text-body">slop-report.json</code> del build.
      </p>
      <p className="text-body">
        Se genera con{' '}
        <code className="font-mono text-body">wefaber-slop . --report out</code>
        .
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={() => input.current?.click()}>
          <Upload size={16} aria-hidden="true" />
          Abrir JSON
        </Button>
        <Button onClick={onSample}>Ver ejemplo</Button>
      </div>
      {error ? (
        <p role="alert" className="text-body text-danger">
          {error}
        </p>
      ) : null}
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="slop-report.json"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onFile(file)
        }}
      />
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          const file = event.dataTransfer.files?.[0]
          if (file) onFile(file)
        }}
        className="h-16 rounded-card border border-dashed border-border"
        aria-hidden="true"
      />
    </EmptyState>
  )
}
