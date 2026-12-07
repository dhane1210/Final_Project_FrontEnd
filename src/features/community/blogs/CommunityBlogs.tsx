import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowUpRight, BookOpen, PenLine } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiClient } from '@/shared/api/client'
import { buttonVariants } from '@/shared/ui/button-variants'
import { PatientState } from '@/features/patient/PatientState'
import { joinedCommunities } from '@/features/patient/patient-api'
import { communityDetail, communityPath, type CommunityWorkspace } from '../community-api'
import { AnalysisPanel } from '../analysis/AnalysisPanel'
import { BlogComposer } from './BlogComposer'
import { blogDirectoryPath, blogPath, blogQuery, blogsQuery, ownedBlogIds, type Blog } from './blog-api'

function routeId(value: string | undefined) {
  const id = Number(value)
  return value && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(id) ? id : null
}

export function CommunityBlogs({ accountId, workspace = 'patient' }: { accountId: number; workspace?: CommunityWorkspace }) {
  const { communityId, blogId } = useParams()
  const group = routeId(communityId)
  const article = routeId(blogId)
  if (group === null || (blogId !== undefined && article === null)) {
    return <>
      <Link className={buttonVariants({ variant: 'ghost' })} to={`/${workspace}/communities`}>All communities</Link>
      <PatientState state="error" title="Article unavailable" description="Choose an article from a community’s blog directory." />
    </>
  }
  return article === null ? <BlogDirectory key={group} accountId={accountId} communityId={group} workspace={workspace} />
    : <BlogReader key={`${group}/${article}`} accountId={accountId} communityId={group} workspace={workspace} blogId={article} />
}

const articleDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

function Byline({ blog }: { blog: Blog }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-muted-foreground">
      <span className="font-semibold">{blog.authorName ?? 'Community member'}</span>
      <time dateTime={blog.createdAt}>{articleDate.format(new Date(blog.createdAt))}</time>
    </div>
  )
}

function BlogDirectory({ accountId, communityId, workspace }: { accountId: number; communityId: number; workspace: CommunityWorkspace }) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const [composing, setComposing] = useState(false)
  const group = useQuery(communityDetail(accountId, communityId))
  const membership = useQuery({ ...joinedCommunities(accountId), enabled: !!group.data && group.data.createdBy !== accountId })
  const options = blogsQuery(accountId, communityId)
  const blogs = useQuery({ ...options, enabled: !!group.data })
  const canPublish = group.data?.createdBy === accountId ||
    (!membership.isError && !!membership.data?.some(item => item.id === communityId))
  const Title = workspace === 'doctor' ? 'h2' : 'h1'
  const ArticleTitle = workspace === 'doctor' ? 'h3' : 'h2'
  const articles = [...(blogs.data ?? [])].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))

  return (
    <>
      <Link to={communityPath(communityId, workspace)} className={buttonVariants({ variant: 'ghost' })}>
        <ArrowLeft aria-hidden="true" /> Back to community
      </Link>
      {group.isPending ? <PatientState state="loading" title="Community blogs" description="Opening the community." />
        : group.isError ? <PatientState state="error" title="Community unavailable" description="This blog directory could not be opened." retry={group.refetch} />
        : <>
          <header className="flex flex-wrap items-end justify-between gap-4 rounded-xl bg-accent p-5 text-accent-foreground sm:p-7">
            <div className="min-w-0 space-y-2 wrap-anywhere">
              <BookOpen aria-hidden="true" className="size-6 text-primary" />
              <p className="text-sm font-semibold">{group.data.name}</p>
              <Title className="text-2xl font-bold sm:text-3xl">Community blogs</Title>
              <p className="text-sm">Reflections and stories from the community.</p>
            </div>
            {canPublish && !composing && <button className={buttonVariants()} type="button" onClick={() => setComposing(true)}>
              <PenLine aria-hidden="true" /> Write an article
            </button>}
          </header>
          {membership.isError && !canPublish && <PatientState state="error" title="Publishing access"
            description="Could not verify your membership." retry={membership.refetch} />}
          {composing && canPublish && <BlogComposer communityId={communityId} onCancel={() => setComposing(false)}
            onPublished={id => {
              void client.invalidateQueries({ queryKey: options.queryKey, exact: true })
              void client.invalidateQueries({ queryKey: ownedBlogIds(accountId).queryKey, exact: true })
              navigate(blogPath(communityId, id, workspace))
            }} />}
          {blogs.isPending ? <PatientState state="loading" title="Articles" description="Loading the latest articles." />
            : blogs.isError ? <PatientState state="error" title="Articles" description="Could not load this directory." retry={blogs.refetch} />
            : articles.length === 0 ? <PatientState state="empty" title="No articles yet" description="Published articles will appear here." />
            : <ul className="grid gap-4 lg:grid-cols-2">
              {articles.map(blog => <li key={blog.id} className="min-w-0">
                <Link to={blogPath(communityId, blog.id, workspace)}
                  className="group flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-5 wrap-anywhere hover:border-primary">
                  <div className="flex items-start justify-between gap-3">
                    <ArticleTitle className="font-heading text-xl leading-snug font-bold group-hover:text-primary">{blog.title}</ArticleTitle>
                    <ArrowUpRight aria-hidden="true" className="size-5 shrink-0 text-primary" />
                  </div>
                  <p className="line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">{blog.content}</p>
                  <Byline blog={blog} />
                </Link>
              </li>)}
            </ul>}
        </>}
    </>
  )
}

function BlogReader({ accountId, communityId, blogId, workspace }: { accountId: number; communityId: number; blogId: number; workspace: CommunityWorkspace }) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const options = blogQuery(accountId, communityId, blogId)
  const article = useQuery(options)
  const ownership = useQuery({ ...ownedBlogIds(accountId), enabled: article.data?.anonymous === true })
  const Title = workspace === 'doctor' ? 'h2' : 'h1'
  const mayDelete = article.data?.anonymous ? ownership.data?.includes(blogId) : article.data?.authorId === accountId
  const group = useQuery({ ...communityDetail(accountId, communityId), enabled: !!mayDelete })
  const membership = useQuery({
    ...joinedCommunities(accountId),
    enabled: !!mayDelete && group.isSuccess && group.data.createdBy !== accountId,
  })
  const mayAnalyze = mayDelete && group.isSuccess && (group.data.createdBy === accountId ||
    (membership.isSuccess && membership.data.some(item => item.id === communityId)))
  const remove = useMutation({
    mutationFn: () => apiClient.delete(`/blogs/${blogId}`, { verifySessionOnUnauthorized: true }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: blogsQuery(accountId, communityId).queryKey, exact: true })
      void client.invalidateQueries({ queryKey: ownedBlogIds(accountId).queryKey, exact: true })
      client.removeQueries({ queryKey: options.queryKey, exact: true })
      navigate(blogDirectoryPath(communityId, workspace), { replace: true })
    },
  })

  return (
    <>
      <Link to={blogDirectoryPath(communityId, workspace)} className={buttonVariants({ variant: 'ghost' })}>
        <ArrowLeft aria-hidden="true" /> All articles
      </Link>
      {article.isPending ? <PatientState state="loading" title="Article" description="Opening the article." />
        : article.isError ? <PatientState state="error" title="Article unavailable" description="This article could not be opened in this community." retry={article.refetch} />
        : <article className="overflow-hidden rounded-xl border border-border bg-card">
          <header className="space-y-3 border-b border-border bg-accent p-5 text-accent-foreground sm:p-8">
            <Title className="max-w-3xl text-3xl leading-tight font-bold wrap-anywhere sm:text-4xl">{article.data.title}</Title>
            <Byline blog={article.data} />
          </header>
          <div className="space-y-5 p-5 sm:p-8">
            <p className="max-w-prose leading-relaxed whitespace-pre-wrap wrap-anywhere">{article.data.content}</p>
            {article.data.anonymous && ownership.isError && <PatientState state="error" title="Article ownership"
              description="Could not verify whether you can delete this article." retry={ownership.refetch} />}
            {mayAnalyze && <AnalysisPanel accountId={accountId} communityId={communityId} contentType="BLOG" sourceId={blogId} />}
            {mayDelete && (confirm ? <div className="space-y-2 border-t border-border pt-4 text-sm">
              <p>Delete this article permanently?</p>
              {remove.isError && <p role="alert" className="text-destructive">Could not delete this article. It is still listed.</p>}
              <div className="flex flex-wrap gap-2">
                <button type="button" className={buttonVariants()} disabled={remove.isPending}
                  onClick={() => remove.mutate()}>{remove.isPending ? 'Deleting…' : 'Confirm article deletion'}</button>
                <button type="button" className={buttonVariants({ variant: 'ghost' })} disabled={remove.isPending}
                  onClick={() => { setConfirm(false); remove.reset() }}>Cancel</button>
              </div>
            </div> : <button type="button" className="rounded-md text-sm font-semibold text-destructive underline"
              onClick={() => setConfirm(true)}>Delete article</button>)}
          </div>
        </article>}
    </>
  )
}
