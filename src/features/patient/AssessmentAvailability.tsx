import { StateMessage } from '@/shared/ui/StateMessage'

export function AssessmentAvailability() {
  return (
    <>
      <header className="rounded-xl bg-accent p-5 text-accent-foreground sm:p-7">
        <h1 className="text-2xl font-bold sm:text-3xl">Wellbeing assessments</h1>
      </header>
      <StateMessage state="empty" title="Assessments are currently unavailable"
        description="The questionnaire and scoring rules are unavailable. Wellbeing assessments are informational and do not provide a medical diagnosis." />
    </>
  )
}
