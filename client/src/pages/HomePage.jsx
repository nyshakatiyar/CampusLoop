import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bike,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Heart,
  Laptop,
  Leaf,
  Microscope,
  MoveUpRight,
  Recycle,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import useAuth from '../hooks/useAuth';

const categories = [
  { label: 'Textbooks', detail: 'Find your next chapter', icon: BookOpen },
  { label: 'Electronics', detail: 'Useful tech, passed on', icon: Laptop },
  { label: 'Lab equipment', detail: 'Ready for practicals', icon: Microscope },
  { label: 'Bikes', detail: 'Get around campus', icon: Bike },
];

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  return (
    <>
      <section className="hero-section">
        <PageContainer className="hero-grid">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> The campus marketplace</span>
            <h1>Good things<br />go <span>around.</span></h1>
            <p className="hero-tagline">Less spending. More sharing.</p>
            <p className="hero-description">
              Find what you need from someone just down the hall. Pass on what you don’t.
              CampusLoop makes student essentials easier on your wallet and the planet.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary button-large" to="/marketplace">
                Explore the marketplace <ArrowRight size={17} />
              </Link>
              {!isAuthenticated && (
                <Link className="hero-text-link" to="/register">
                  Join your campus <MoveUpRight size={15} />
                </Link>
              )}
            </div>
            <div className="hero-note">
              <span className="hero-note-icon"><ShieldCheck size={17} /></span>
              <span>Made for students. Kept on campus.</span>
            </div>
          </div>
          <div className="hero-art" aria-label="Illustration of books and a plant shared between students" role="img">
            <div className="art-sun" />
            <div className="art-sticker sticker-top"><Sparkles size={16} /> good finds</div>
            <div className="art-shelf">
              <div className="plant-pot"><span className="plant-stem" /><span className="plant-leaf leaf-one" /><span className="plant-leaf leaf-two" /><span className="plant-leaf leaf-three" /><span className="pot" /></div>
              <div className="art-book book-one"><span>THE<br />FIELD<br />GUIDE</span></div>
              <div className="art-book book-two"><span>small<br />habits</span></div>
              <div className="art-book book-three"><span>DESIGN<br />FOR<br />LIVING</span></div>
              <div className="art-camera"><span className="camera-lens" /><span className="camera-flash" /></div>
              <div className="art-pencil" />
              <div className="shelf-line" />
            </div>
            <div className="art-sticker sticker-bottom"><Recycle size={16} /> second life, first choice</div>
            <div className="art-side-note">A little more<br />room to grow.</div>
          </div>
        </PageContainer>
        <div className="hero-bottom">
          <PageContainer className="hero-bottom-inner">
            <span>YOUR CAMPUS, IN THE LOOP</span>
            <span className="hero-bottom-line" />
            <a href="#how-it-works">A better way to share <ArrowDown size={14} /></a>
          </PageContainer>
        </div>
      </section>

      <section className="exchange-section section-pad">
        <PageContainer>
          <div className="section-heading section-heading-split">
            <div>
              <span className="eyebrow">One loop. Lots of good.</span>
              <h2>Get it. Use it.<br /><span>Pass it on.</span></h2>
            </div>
            <p>Not everything needs to be brand new. Sometimes the best thing is the one already doing the rounds.</p>
          </div>
          <div className="exchange-grid">
            <article className="exchange-card exchange-buy">
              <span className="exchange-number">01 / BUY</span>
              <div className="exchange-illustration buy-illustration"><BookOpen size={42} strokeWidth={1.4} /><span className="illustration-coin"><CircleDollarSign size={20} /></span></div>
              <h3>Good finds.<br />Better prices.</h3>
              <p>Pick up the things you need from students who are ready to pass them on.</p>
              <Link to="/marketplace" className="card-link">Find a good deal <ArrowUpRight size={16} /></Link>
            </article>
            <article className="exchange-card exchange-borrow">
              <span className="exchange-number">02 / BORROW</span>
              <div className="exchange-illustration borrow-illustration"><Clock3 size={43} strokeWidth={1.4} /><span className="borrow-spark">↗</span></div>
              <h3>Need it for<br />a little while?</h3>
              <p>Borrow what you need for the moment. Return it when you’re done.</p>
              <Link to="/marketplace" className="card-link">See what’s lendable <ArrowUpRight size={16} /></Link>
            </article>
            <article className="exchange-card exchange-donate">
              <span className="exchange-number">03 / DONATE</span>
              <div className="exchange-illustration donate-illustration"><Heart size={43} strokeWidth={1.4} /><span className="donate-heart">♥</span></div>
              <h3>Pass on a little<br />good fortune.</h3>
              <p>Give useful things a new home and help someone else get started.</p>
              <Link to={isAuthenticated ? '/listings/new' : '/register'} className="card-link">Give something away <ArrowUpRight size={16} /></Link>
            </article>
          </div>
        </PageContainer>
      </section>

      <section className="categories-section section-pad">
        <PageContainer>
          <div className="section-heading">
            <span className="eyebrow">The useful stuff</span>
            <h2>For campus life,<br /><span>and all of it.</span></h2>
            <p>From first lecture to final year, find the things that make student life a little easier.</p>
          </div>
          <div className="category-grid">
            {categories.map(({ label, detail, icon: Icon }, index) => (
              <Link className={`category-card category-card-${index + 1}`} to="/marketplace" key={label}>
                <span className="category-icon"><Icon size={22} strokeWidth={1.7} /></span>
                <span className="category-copy"><strong>{label}</strong><small>{detail}</small></span>
                <ArrowUpRight className="category-arrow" size={17} />
              </Link>
            ))}
            <Link className="category-card category-card-more" to="/marketplace">
              <span className="category-icon"><Sparkles size={22} strokeWidth={1.7} /></span>
              <span className="category-copy"><strong>And plenty more</strong><small>Furniture, stationery & more</small></span>
              <ArrowUpRight className="category-arrow" size={17} />
            </Link>
          </div>
          <div className="category-cta"><span>There’s probably someone nearby with just the thing.</span><Link to="/marketplace">Take a look <ArrowRight size={15} /></Link></div>
        </PageContainer>
      </section>

      <section className="how-section section-pad" id="how-it-works">
        <PageContainer className="how-grid">
          <div className="how-intro">
            <span className="eyebrow"><span className="eyebrow-dot" /> Simple by design</span>
            <h2>Good things<br />happen <span>in a loop.</span></h2>
            <p>CampusLoop brings the campus community together around the things we already have.</p>
            <Link to="/register" className="button button-light button-large">Get started <ArrowRight size={17} /></Link>
          </div>
          <div className="how-steps">
            <article className="how-step"><span className="step-count">01</span><div><h3>Find your campus</h3><p>Sign up with your campus details and see what’s nearby.</p></div><ChevronDown size={17} /></article>
            <article className="how-step"><span className="step-count">02</span><div><h3>Find your thing</h3><p>Browse, search and connect with students sharing useful essentials.</p></div><ChevronDown size={17} /></article>
            <article className="how-step"><span className="step-count">03</span><div><h3>Keep it in the loop</h3><p>Buy, borrow or donate. When you’re done, pass something on.</p></div><Check size={17} /></article>
            <div className="how-footnote"><UsersRound size={16} /> Student to student, right where you are.</div>
          </div>
        </PageContainer>
      </section>

      <section className="closing-section">
        <PageContainer className="closing-inner">
          <div className="closing-icon"><Leaf size={22} /></div>
          <div><span className="eyebrow">Small choices, close to home</span><h2>Less waste.<br /><span>More room for what’s next.</span></h2></div>
          <p>Sharing what we already have is a practical way to spend less and make good things go further. It starts right here, on campus.</p>
          <Link className="button button-primary button-large" to="/marketplace">Find your next good thing <ArrowRight size={17} /></Link>
        </PageContainer>
      </section>
    </>
  );
}
