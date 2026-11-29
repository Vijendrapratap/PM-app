import { Search } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canApproveAgentWork } from '../utils/roles';
import NotificationBell from './NotificationBell';

const BREADCRUMB_MAP: Record<string, string> = {
  '/': 'Today',
  '/projects': 'Active Projects',
  '/completed': 'Completed Projects',
  '/team': 'Team Members',
  '/messages': 'Important Messages',
  '/daily-todo': 'Tasks',
  '/workday': 'Workday',
  '/ideas': 'Ideas',
  '/agents': 'Agent Studio',
  '/reports': 'Reports',
  '/notifications': 'Notifications',
  '/documents-links': 'Documents & Links',
};

const Header = () => {
  const location = useLocation();
  const { user } = useAuth();
  const isProjectDetail = location.pathname.startsWith('/projects/') && location.pathname.length > 10;
  const current = isProjectDetail
    ? 'Project Details'
    : location.pathname.startsWith('/docs')
      ? 'Project docs'
      : location.pathname === '/' && canApproveAgentWork(user?.role)
        ? 'Command'
        : BREADCRUMB_MAP[location.pathname] ?? 'Page';

  return (
    <header className="header">
      <div className="header-context">
        <span>codesstellar</span>
        <strong>{current}</strong>
      </div>

      <div className="header-search">
        <Search size={15}/>
        <input type="search" placeholder="Search work, people, projects" aria-label="Search" />
        <kbd>⌘ K</kbd>
      </div>

      <div className="header-actions">
        <NotificationBell />
        <div className="header-identity"><div className="avatar">{user?.name?.charAt(0)?.toUpperCase() ?? '?'}</div><span><strong>{user?.name || 'Account'}</strong><small>{user?.role}{user?.department ? ` · ${user.department}` : ''}</small></span></div>
      </div>
    </header>
  );
};

export default Header;
