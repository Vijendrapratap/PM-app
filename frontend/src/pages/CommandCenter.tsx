import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, FolderKanban } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../hooks/useProjects';
import type { Project } from '../types';
import { projectProgressTone } from '../utils/projectProgress';
import './command.css';

const dueInfo = (project: Project) => {
  const value = project.estimatedCompletionDate || project.deadline;
  if (!value) return null;
  const date = new Date(value.includes('T') ? value : `${value}T12:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(date);
  due.setHours(0, 0, 0, 0);
  const days = Math.round((due.getTime() - today.getTime()) / 86400000);
  return {
    days,
    overdue: days < 0,
    label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    relative: days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days}d`,
  };
};

const CommandCenter = () => {
  const { user } = useAuth();
  const { projects, loading, error } = useProjects();
  const active = projects.filter((project) => project.status !== 'Completed' && !project.archived);
  const overdue = active.filter((project) => dueInfo(project)?.overdue);
  const held = active.filter((project) => project.status === 'On Hold' || project.status === 'Blocked');
  const dueSoon = active.filter((project) => {
    const due = dueInfo(project);
    return Boolean(due && due.days >= 0 && due.days <= 7);
  });

  return <div className="command-page animate-fade-in">
    <header className="command-header">
      <div>
        <span className="page-eyebrow">Command center</span>
        <h1 className="page-title">{user?.name?.split(' ')[0] || 'There'}, run the work from here</h1>
        <p className="page-subtitle">One place for the live projects. Scope, boundaries, and decisions stay in project docs.</p>
      </div>
      <Link className="btn btn-primary" to="/docs"><BookOpen size={16}/>Project docs</Link>
    </header>

    <p className="command-summary">
      <span><strong>{active.length}</strong> active</span>
      <span><strong>{overdue.length}</strong> overdue</span>
      <span><strong>{dueSoon.length}</strong> due this week</span>
    </p>

    {error && <div className="command-error" role="alert">{error}</div>}

    {loading ? <section className="command-loading" aria-label="Loading projects"><div className="skeleton"/><div className="skeleton"/><div className="skeleton"/></section> : <>
      {held.length > 0 && <section className="command-attention" aria-label="Projects that need attention">
        <header><strong>Needs a look</strong><small>Blocked or on hold</small></header>
        {held.map((project) => {
          const due = dueInfo(project);
          return <Link to={`/docs/${project._id}`} key={project._id}><span>{project.name}</span><small>{due?.overdue ? due.relative : project.status}</small><ArrowUpRight size={14}/></Link>;
        })}
      </section>}

      <section className="section-card command-list">
        <header className="section-card-header"><span className="section-card-title">Projects</span><Link to="/projects">All projects</Link></header>
        {active.length === 0 ? <div className="command-empty"><FolderKanban size={22}/><strong>No active projects</strong><p>When a project exists, its docs open from this list.</p><Link className="btn btn-secondary" to="/projects">Go to projects</Link></div> : <ul>
          {active.map((project) => {
            const due = dueInfo(project);
            return <li key={project._id}>
              <div>
                <strong>{project.name}</strong>
                <p>{project.description?.trim() || 'Scope is not written yet. Add it in project docs.'}</p>
                <small>{project.status} · {project.owner?.name || 'No owner'}{due ? ` · ${due.relative}` : ''}</small>
              </div>
              <div className={`command-progress progress-${projectProgressTone(project)}`} aria-label={`${project.progress}% complete`}><span><i style={{ width: `${project.progress}%` }}/></span><b>{project.progress}%</b></div>
              <div className="command-row-actions">
                <Link className="btn btn-primary" to={`/docs/${project._id}`}><BookOpen size={14}/>Docs</Link>
                <Link className="btn btn-secondary" to={`/projects/${project._id}`}>Open</Link>
              </div>
            </li>;
          })}
        </ul>}
      </section>
    </>}
  </div>;
};

export default CommandCenter;
