import { Activity, BarChart3, FlaskConical, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from './authState.js';

export default function WorkspaceLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const links = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/experiments', label: 'Experiments', icon: FlaskConical },
    { to: '/compare', label: 'Compare', icon: BarChart3 },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Administration', icon: Activity }] : []),
  ];

  const signOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="workspace">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <NavLink to="/dashboard" className="brand workspace-brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark"><FlaskConical size={18} /></span>
          <span>Experiment<span className="brand-light">Log</span></span>
        </NavLink>
        <p className="nav-caption">WORKSPACE</p>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
              <Icon size={17} strokeWidth={1.9} /> <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="user-summary"><span className="avatar">{user?.name?.slice(0, 1).toUpperCase()}</span><span><strong>{user?.name}</strong><small>{user?.role}</small></span></div>
          <button type="button" className="nav-link sign-out" onClick={signOut}><LogOut size={17} /> <span>Sign out</span></button>
        </div>
      </aside>
      {menuOpen && <button type="button" className="mobile-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="workspace-main">
        <header className="workspace-header">
          <button type="button" className="mobile-menu icon-button" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
          <div className="header-context"><span>Research workspace</span><span className="header-dot">·</span><span>{user?.role === 'admin' ? 'Administrator' : 'Researcher'}</span></div>
          <span className="header-avatar" aria-hidden="true">{user?.name?.slice(0, 1).toUpperCase()}</span>
        </header>
        <div className="workspace-content"><Outlet /></div>
      </div>
    </div>
  );
}
