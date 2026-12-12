import { ArrowRight, Menu, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Button from '../ui/Button';

const navClass = ({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`;

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const leave = () => {
    setOpen(false);
    logout();
    navigate('/');
  };

  const closeMenu = () => setOpen(false);

  return (
    <header className="site-header">
      <div className="nav-inner">
        <Link className="brand" to="/" aria-label="CampusLoop home" onClick={closeMenu}>
          <span className="brand-mark"><span /></span>
          <span>campus<span className="brand-light">loop</span></span>
        </Link>
        <button
          type="button"
          className="mobile-menu-toggle"
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav className={`nav-content${open ? ' nav-content-open' : ''}`} aria-label="Main navigation">
          <div className="nav-links">
            <NavLink className={navClass} to="/marketplace" onClick={closeMenu}>Marketplace</NavLink>
            {isAuthenticated && (
              <>
                <NavLink className={navClass} to="/dashboard" onClick={closeMenu}>Dashboard</NavLink>
                <NavLink className={navClass} to="/my-listings" onClick={closeMenu}>My listings</NavLink>
                <NavLink className={navClass} to="/requests" onClick={closeMenu}>Requests</NavLink>
              </>
            )}
          </div>
          <div className="nav-actions">
            {isAuthenticated ? (
              <>
                <span className="nav-greeting">Hi, {user?.name?.split(' ')[0]}</span>
                <Button className="nav-post-button" onClick={() => { closeMenu(); navigate('/listings/new'); }}>
                  <Plus size={16} /> Post an item
                </Button>
                <button className="nav-logout" type="button" onClick={leave}>Log out</button>
              </>
            ) : (
              <>
                <Link className="nav-login" to="/login" onClick={closeMenu}>Log in</Link>
                <Link className="button button-primary nav-join" to="/register" onClick={closeMenu}>
                  Join your campus <ArrowRight size={15} />
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
      <div className="nav-shadow" />
    </header>
  );
}
