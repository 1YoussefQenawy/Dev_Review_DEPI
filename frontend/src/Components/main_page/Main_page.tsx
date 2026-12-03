import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/auth-context';
import Robot from '../robot/Robot';

const features = [
  {
    index: '01',
    title: 'Bug Detection',
    desc: 'Catch hidden bugs and edge cases before they reach production.',
  },
  {
    index: '02',
    title: 'Performance Tips',
    desc: 'Get actionable suggestions to optimize speed and efficiency.',
  },
  {
    index: '03',
    title: 'Security Analysis',
    desc: 'Identify vulnerabilities and enforce secure coding standards.',
  },
  {
    index: '04',
    title: 'Best Practices',
    desc: 'Follow industry patterns and clean code principles effortlessly.',
  },
];

const codeLines = [
  { parts: [{ text: 'function ', cls: 'code-keyword' }, { text: 'fetchUser', cls: 'code-func' }, { text: '(id) {', cls: 'code-plain' }] },
  { parts: [{ text: '  const ', cls: 'code-keyword' }, { text: 'res = await fetch(', cls: 'code-plain' }, { text: '`/api/${id}`', cls: 'code-string' }, { text: ')', cls: 'code-plain' }] },
  { parts: [{ text: '  // TODO: add error handling', cls: 'code-comment' }] },
  { parts: [{ text: '  return ', cls: 'code-keyword' }, { text: 'res.json()', cls: 'code-plain' }] },
  { parts: [{ text: '}', cls: 'code-plain' }] },
];

const reviewItems = [
  { badge: 'warning', label: 'Warning', text: "Line 1: fetchUser uses await but isn't declared async, so this is a syntax error." },
  { badge: 'error', label: 'Error', text: 'Line 2: a failed request is never handled. Wrap the call in try/catch and check res.ok.' },
  { badge: 'tip', label: 'Tip', text: 'Line 2: validate id before it goes into the URL.' },
];

export default function Main_page() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="app-page">
      <section className="hero-section">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-6 hero-content">
              <h1 className="hero-text">
                Get a code review before you open the pull request
              </h1>
              <p className={`hero-subtitle ${isAuthenticated ? 'mb-0' : ''}`}>
                Upload a JavaScript or TypeScript snippet and DevReview AI points out style problems and bugs, suggests refactors, and drafts the documentation and unit test stubs.
              </p>
              {!isAuthenticated && (
                <NavLink to="/register" className="btn-accent btn-cta-mobile-full">
                  Create an account
                </NavLink>
              )}
            </div>
            <div className="col-lg-6 d-flex justify-content-center">
              <div className="robot-container">
                <Robot />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="main-section">
        <div className="container">
          <div className="text-center section-header">
            <h2 className="section-title">What a review gives you</h2>
            <p className="section-desc mx-auto">
              Upload a JavaScript or TypeScript file and read the review right next to your code.
            </p>
          </div>
          <div className="row g-4">
            {features.map((f) => (
              <div className="col-sm-6 col-lg-3" key={f.index}>
                <div className="feature-card h-100">
                  <span className="feature-index">{f.index}</span>
                  <h3 className="feature-card-title">{f.title}</h3>
                  <p className="feature-card-desc">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="main-section">
        <div className="container">
          <div className="text-center section-header">
            <h2 className="section-title">A review, line by line</h2>
            <p className="section-desc mx-auto">
              A small example of what comes back for a short function.
            </p>
          </div>
          <div className="row g-4 align-items-stretch">
            <div className="col-lg-6">
              <div className="code-window h-100 d-flex flex-column">
                <div className="code-window-header">
                  <span className="code-window-title">fetchUser.js</span>
                  <span className="code-window-lang">javascript</span>
                </div>
                <div className="code-window-body flex-grow-1">
                  {codeLines.map((line, i) => (
                    <div className="code-window-line" key={i}>
                      <span className="code-line-num">{i + 1}</span>
                      <span className="code-line-text">
                        {line.parts.map((p, j) => (
                          <span className={p.cls} key={j}>{p.text}</span>
                        ))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="review-result h-100">
                {reviewItems.map((r, i) => (
                  <div className="review-item" key={i}>
                    <span className={`review-badge review-badge-${r.badge}`}>{r.label}</span>
                    <p className="review-item-text">{r.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {!isAuthenticated && (
        <section className="cta-section">
          <div className="container">
            <h2 className="cta-heading">Try it on a file you already have</h2>
            <p className="cta-desc">Create an account, upload a snippet, and read the review.</p>
            <NavLink to="/register" className="btn-accent btn-cta-mobile-full">
              Create an account
            </NavLink>
          </div>
        </section>
      )}
    </div>
  );
}
