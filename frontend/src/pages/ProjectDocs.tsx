import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, ChevronDown, ChevronUp, Plus, Search, Trash2 } from 'lucide-react';
import { projectPagesApi, type ProjectPage, type ProjectPageInput } from '../api/projectPagesApi';
import ConfirmDialog from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { createDemoPage, listDemoPages, removeDemoPage, reorderDemoPages, updateDemoPage } from '../context/demoPages';
import { useProjects } from '../hooks/useProjects';
import { getErrorMessage } from '../utils/errorMessage';
import { canApproveAgentWork, isLead } from '../utils/roles';
import './command.css';

const emptyDraft = (): ProjectPageInput => ({ title: '', scope: '', outOfScope: '', body: '' });
const draftFrom = (page: ProjectPage): ProjectPageInput => ({ title: page.title, scope: page.scope, outOfScope: page.outOfScope, body: page.body });

const ProjectDocs = ({ projectId: forcedProjectId, embedded = false }: { projectId?: string; embedded?: boolean }) => {
  const params = useParams();
  const projectId = forcedProjectId || params.projectId;
  const { user, isDemo } = useAuth();
  const { projects, loading: projectsLoading } = useProjects();
  const project = projects.find((item) => item._id === projectId) || null;
  const canEdit = Boolean(project && project.status !== 'Completed' && (canApproveAgentWork(user?.role) || isLead(user?.role)));
  const [pages, setPages] = useState<ProjectPage[]>([]);
  const [loading, setLoading] = useState(Boolean(projectId));
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | 'new'>('new');
  const [draft, setDraft] = useState<ProjectPageInput>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [removing, setRemoving] = useState<ProjectPage | null>(null);

  const load = useCallback(async (preferId?: string) => {
    if (!projectId) return;
    if (!preferId) setLoading(true);
    setError('');
    try {
      const next = isDemo ? listDemoPages(projectId) : await projectPagesApi.list(projectId);
      setPages(next);
      const chosen = preferId && (preferId === 'new' || next.some((page) => page._id === preferId))
        ? preferId
        : next[0]?._id || 'new';
      const chosenPage = next.find((page) => page._id === chosen);
      setSelectedId(chosen);
      setDraft(chosenPage ? draftFrom(chosenPage) : emptyDraft());
    } catch (reason) {
      setError(getErrorMessage(reason, 'Project docs could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [isDemo, projectId]);

  useEffect(() => { void load(); }, [load]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return pages;
    return pages.filter((page) => [page.title, page.scope, page.outOfScope, page.body].some((value) => value.toLowerCase().includes(needle)));
  }, [pages, query]);

  const selected = pages.find((page) => page._id === selectedId) || null;

  const edit = (patch: Partial<ProjectPageInput>) => {
    setSaved(false);
    setDraft((current) => ({ ...current, ...patch }));
  };

  const choose = (id: string | 'new') => {
    const page = pages.find((item) => item._id === id);
    setSelectedId(id);
    setDraft(page ? draftFrom(page) : emptyDraft());
    setSaved(false);
    setError('');
  };

  const save = async () => {
    if (!projectId || !draft.title.trim() || saving) return;
    setSaving(true);
    setSaved(false);
    setError('');
    const input = { title: draft.title.trim(), scope: draft.scope.trim(), outOfScope: draft.outOfScope.trim(), body: draft.body.trim() };
    try {
      const stored = isDemo
        ? (selectedId === 'new' ? createDemoPage(projectId, input) : updateDemoPage(projectId, selectedId, input))
        : (selectedId === 'new' ? await projectPagesApi.create(projectId, input) : await projectPagesApi.update(projectId, selectedId, input));
      await load(stored._id);
      setSaved(true);
    } catch (reason) {
      setError(getErrorMessage(reason, 'The page could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const move = async (pageId: string, direction: -1 | 1) => {
    if (!projectId || saving) return;
    const index = pages.findIndex((page) => page._id === pageId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= pages.length) return;
    const ids = pages.map((page) => page._id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setSaving(true);
    setError('');
    try {
      if (isDemo) setPages(reorderDemoPages(projectId, ids));
      else setPages(await projectPagesApi.reorder(projectId, ids));
    } catch (reason) {
      setError(getErrorMessage(reason, 'The pages could not be reordered.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!projectId || !removing) return;
    setSaving(true);
    setError('');
    try {
      if (isDemo) removeDemoPage(projectId, removing._id);
      else await projectPagesApi.remove(projectId, removing._id);
      setRemoving(null);
      await load(selectedId === removing._id ? undefined : selectedId);
    } catch (reason) {
      setError(getErrorMessage(reason, 'The page could not be removed.'));
    } finally {
      setSaving(false);
    }
  };

  if (!projectId) {
    const needle = query.trim().toLowerCase();
    const listed = projects.filter((item) => item.status !== 'Completed' && !item.archived && (!needle || item.name.toLowerCase().includes(needle) || item.description?.toLowerCase().includes(needle)));
    return <div className="docs-page animate-fade-in">
      <header className="command-header">
        <div>
          <span className="page-eyebrow">Project docs</span>
          <h1 className="page-title">Find a project, then its pages</h1>
          <p className="page-subtitle">Each page keeps what the work is, what it is not, and the decisions around it.</p>
        </div>
      </header>
      <label className="docs-search"><Search size={15}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a project" aria-label="Find a project"/></label>
      {projectsLoading ? <section className="command-loading" aria-label="Loading projects"><div className="skeleton"/><div className="skeleton"/></section> : <section className="docs-index">
        {listed.map((item) => <Link to={`/docs/${item._id}`} key={item._id}><BookOpen size={16}/><span><strong>{item.name}</strong><small>{item.description?.trim() || 'No scope written yet'}</small></span></Link>)}
        {!listed.length && <div className="command-empty"><BookOpen size={22}/><strong>No matching projects</strong></div>}
      </section>}
    </div>;
  }

  return <div className={`docs-page ${embedded ? 'docs-embedded' : ''} animate-fade-in`}>
    {!embedded && <header className="command-header">
      <div>
        <span className="page-eyebrow">Project docs</span>
        <h1 className="page-title">{project?.name || 'Project docs'}</h1>
        <p className="page-subtitle">{project?.description?.trim() || 'Write the scope on a page so the boundary stays visible.'}</p>
      </div>
      <Link className="btn btn-secondary" to="/docs">All docs</Link>
    </header>}

    {error && <div className="command-error" role="alert">{error}</div>}

    {loading ? <section className="command-loading" aria-label="Loading pages"><div className="skeleton"/><div className="skeleton"/></section> : <div className="docs-workspace">
      <aside className="docs-tree" aria-label="Pages">
        <label className="docs-search"><Search size={15}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a page" aria-label="Find a page"/></label>
        {canEdit && <button type="button" className={selectedId === 'new' ? 'active' : ''} onClick={() => choose('new')}><Plus size={15}/>New page</button>}
        <ul>
          {visible.map((page) => {
            const index = pages.findIndex((item) => item._id === page._id);
            return <li key={page._id}>
              <button type="button" className={selectedId === page._id ? 'active' : ''} onClick={() => choose(page._id)}><strong>{page.title}</strong><small>{page.scope || 'No scope yet'}</small></button>
              {canEdit && <span>
                <button type="button" aria-label={`Move ${page.title} up`} disabled={saving || index <= 0} onClick={() => void move(page._id, -1)}><ChevronUp size={14}/></button>
                <button type="button" aria-label={`Move ${page.title} down`} disabled={saving || index === pages.length - 1} onClick={() => void move(page._id, 1)}><ChevronDown size={14}/></button>
              </span>}
            </li>;
          })}
        </ul>
        {!visible.length && <p className="docs-tree-empty">{pages.length ? 'No pages match that search.' : 'No pages yet.'}</p>}
      </aside>

      <section className="docs-editor" aria-label="Page">
        {!canEdit && !selected ? <div className="command-empty"><BookOpen size={22}/><strong>No pages yet</strong><p>A project manager can add the first page.</p></div> : canEdit ? <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <label className="form-group"><span className="form-label">Title</span><input className="form-input" value={draft.title} onChange={(event) => edit({ title: event.target.value })} placeholder="Scope" maxLength={160} autoFocus={selectedId === 'new'}/></label>
          <div className="docs-bounds">
            <label><span>This is</span><textarea value={draft.scope} onChange={(event) => edit({ scope: event.target.value })} placeholder="What this work includes" maxLength={2000}/></label>
            <label><span>This is not</span><textarea value={draft.outOfScope} onChange={(event) => edit({ outOfScope: event.target.value })} placeholder="What is out of bounds" maxLength={2000}/></label>
          </div>
          <label className="form-group"><span className="form-label">Notes and decisions</span><textarea className="form-input docs-body" value={draft.body} onChange={(event) => edit({ body: event.target.value })} placeholder="Decisions, constraints, and open questions" maxLength={20000}/></label>
          <footer>
            <button type="submit" className="btn btn-primary" disabled={saving || !draft.title.trim()}>{saving ? 'Saving…' : selectedId === 'new' ? 'Create page' : 'Save page'}</button>
            {saved && <span className="docs-saved" role="status">Saved</span>}
            {selected && <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => setRemoving(selected)}><Trash2 size={14}/>Remove</button>}
          </footer>
        </form> : <article>
          <h2>{selected?.title}</h2>
          <div className="docs-bounds">
            <div><span>This is</span><p>{selected?.scope || 'Not written yet.'}</p></div>
            <div><span>This is not</span><p>{selected?.outOfScope || 'Not written yet.'}</p></div>
          </div>
          <p className="docs-read-body">{selected?.body || 'No notes yet.'}</p>
        </article>}
      </section>
    </div>}

    {removing && <ConfirmDialog title="Remove this page?" message={`“${removing.title}” will leave the project docs list.`} confirmLabel="Remove" danger loading={saving} onClose={() => setRemoving(null)} onConfirm={() => void remove()}/>}
  </div>;
};

export default ProjectDocs;
