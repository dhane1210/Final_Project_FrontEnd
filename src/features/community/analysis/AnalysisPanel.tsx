import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { useId, useRef, useState } from 'react'
import { buttonVariants } from '@/shared/ui/button-variants'
import { displayTime } from '@/features/patient/patient-api'
import { analyzeSource, savedAnalysis, type AnalysisSource } from './analysis-api'

const confidenceFormat = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 2 })

function analysisError(error: unknown) {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined
  switch (status) {
    case 502:
    case 503:
    case 504:
      return 'MentalBERT is currently unavailable. You can try again when the service is back.'
    case 403:
      return 'You no longer have permission to analyze this content.'
    case 404:
    case 422:
      return 'This content is no longer available or is ineligible for analysis.'
    default:
      if (axios.isAxiosError(error) && (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT')) {
        return 'MentalBERT did not respond in time. Check saved results before trying again.'
      }
      return 'Could not complete the analysis. Please try again.'
  }
}

export function AnalysisPanel({ accountId, sourceId, contentType, communityId }: { accountId: number } & AnalysisSource) {
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const submitting = useRef(false)
  const client = useQueryClient()
  const options = savedAnalysis(accountId, communityId)
  const history = useQuery({ ...options, enabled: open })
  const run = useMutation({
    mutationFn: () => analyzeSource(accountId, { sourceId, contentType, communityId }),
    retry: false,
    onSuccess: () => client.invalidateQueries({ queryKey: options.queryKey, exact: true }),
    onSettled: () => { submitting.current = false },
  })
  const latest = [...(history.data ?? []), ...(run.data ? [run.data] : [])]
    .filter(item => item.sourceId === sourceId && item.contentType === contentType)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)[0]

  return (
    <div className="space-y-2">
      <button type="button" aria-expanded={open} aria-controls={panelId}
        className={buttonVariants({ variant: 'ghost' })} onClick={() => setOpen(!open)}>
        {open ? 'Hide private analysis' : 'Private analysis'}
      </button>
      <section id={panelId} hidden={!open} aria-label="Private MentalBERT analysis"
        className="space-y-3 rounded-xl border border-border bg-muted p-4 text-sm">
        <p className="font-semibold">MentalBERT analysis</p>
        <p className="text-muted-foreground">
          Experimental and informational. This does not provide a medical diagnosis.
          Model confidence does not measure clinical probability or condition severity.
        </p>
        {history.isPending && <p role="status" className="text-muted-foreground">Loading saved analysis…</p>}
        {history.isError && <div className="space-y-1">
          <p role="alert" className="text-destructive">Could not load saved analysis.</p>
          <button type="button" className="text-primary underline" onClick={() => void history.refetch()}>Reload saved analysis</button>
        </div>}
        {latest ? <div className="space-y-2 rounded-md border border-border bg-card p-3" aria-live="polite">
          <p className="font-semibold">Latest saved snapshot</p>
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Predicted category</dt><dd className="font-semibold wrap-anywhere">{latest.prediction}</dd></div>
            <div><dt className="text-muted-foreground">Model confidence</dt><dd className="font-semibold">{confidenceFormat.format(latest.confidenceScore)}</dd></div>
            <div className="sm:col-span-2"><dt className="text-muted-foreground">Analyzed at</dt>
              <dd><time dateTime={latest.createdAt}>{displayTime(latest.createdAt)}</time></dd></div>
          </dl>
          <p className="text-muted-foreground">This snapshot may predate edits to the content.</p>
        </div> : history.isSuccess && <p className="text-muted-foreground">No saved analysis for this content.</p>}
        {run.isPending && <p role="status" className="text-muted-foreground">Analyzing saved content…</p>}
        {run.isError && <p role="alert" className="text-destructive">{analysisError(run.error)}</p>}
        <button type="button" className={buttonVariants({ variant: 'secondary' })}
          disabled={run.isPending} onClick={() => {
            if (submitting.current) return
            submitting.current = true
            run.mutate()
          }}>
          {run.isPending ? 'Analyzing…' : run.isError ? 'Try analysis again' : latest ? 'Run analysis again' : 'Run analysis'}
        </button>
      </section>
    </div>
  )
}
