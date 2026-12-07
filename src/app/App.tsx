import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { ProfessionalPreview } from '@/features/design-preview/ProfessionalPreview'
import { CommunityPreview } from '@/features/design-preview/CommunityPreview'
import { Home } from '@/features/home/Home'
import { buttonVariants } from '@/shared/ui/button-variants'
import { PublicLayout } from './layouts/PublicLayout'

export function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="preview" element={<Navigate to="/preview/community" replace />} />
        <Route path="preview/community" element={<CommunityPreview />} />
        <Route path="preview/dashboard" element={<Navigate to="/preview/professional" replace />} />
        <Route path="preview/professional" element={<ProfessionalPreview />} />
        <Route path="*" element={
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold">Page not found</h1>
            <Link to="/" className={buttonVariants()}>Back to home</Link>
          </div>
        } />
      </Route>
    </Routes>
  )
}
