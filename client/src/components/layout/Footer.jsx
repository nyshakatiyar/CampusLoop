import { ArrowUpRight, ExternalLink, Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageContainer from './PageContainer';
import useAuth from '../../hooks/useAuth';

export default function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="site-footer">
      <PageContainer>
        <div className="footer-main">
          <div className="footer-brand-block">
            <Link className="brand brand-footer" to="/">
              <span className="brand-mark"><span /></span>
              <span>campus<span className="brand-light">loop</span></span>
            </Link>
            <p>A little more sharing. A lot less waste.<br />Made for campus life.</p>
          </div>
          <div className="footer-links">
            <div>
              <h3>Explore</h3>
              <Link to="/marketplace">Marketplace <ArrowUpRight size={13} /></Link>
              {!isAuthenticated && <Link to="/register">Join CampusLoop <ArrowUpRight size={13} /></Link>}
            </div>
            <div>
              <h3>{isAuthenticated ? 'Your CampusLoop' : 'Your account'}</h3>
              {isAuthenticated ? (
                <>
                  <Link to="/dashboard">Dashboard <ArrowUpRight size={13} /></Link>
                  <Link to="/my-listings">My listings <ArrowUpRight size={13} /></Link>
                  <Link to="/requests">Requests <ArrowUpRight size={13} /></Link>
                </>
              ) : (
                <>
                  <Link to="/login">Log in <ArrowUpRight size={13} /></Link>
                  <Link to="/register">Create account <ArrowUpRight size={13} /></Link>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} CampusLoop. Made for students, with care.</span>
          <span className="footer-note"><Leaf size={14} /> Keep good things in the loop <ExternalLink size={14} /></span>
        </div>
      </PageContainer>
    </footer>
  );
}
