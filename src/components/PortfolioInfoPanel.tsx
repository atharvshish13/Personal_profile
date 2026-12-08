import type { RefObject } from 'react';
import { certificates } from './Certificates';
import { projects } from './Projects';

export type PortfolioInfoTab =
  | 'About'
  | 'Skills'
  | 'Experience'
  | 'Projects'
  | 'Services'
  | 'AI & Proof'
  | 'Contact';

const tabs: PortfolioInfoTab[] = [
  'About',
  'Skills',
  'Experience',
  'Projects',
  'Services',
  'AI & Proof',
  'Contact',
];

const tabId = (tab: PortfolioInfoTab) =>
  `portfolio-info-tab-${tab.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

const skillGroups = [
  { title: 'Programming languages', items: ['Python', 'Java', 'JavaScript', 'C'] },
  { title: 'Frontend', items: ['HTML5', 'CSS3', 'React.js'] },
  { title: 'Backend', items: ['Node.js', 'REST APIs'] },
  { title: 'Database & cloud', items: ['Firebase', 'Google Cloud'] },
  { title: 'Tools & IDEs', items: ['Git', 'GitHub', 'Android Studio', 'VS Code'] },
  { title: 'Specializations', items: ['Full stack', 'MERN', 'AI / ML', 'Cloud computing'] },
];

type Props = {
  activeTab: PortfolioInfoTab;
  closeButtonRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onTabChange: (tab: PortfolioInfoTab) => void;
};

function SkillChips({ items }: { items: string[] }) {
  return (
    <div className="portfolio-info-chips">
      {items.map(item => <span key={item}>{item}</span>)}
    </div>
  );
}

export default function PortfolioInfoPanel({
  activeTab,
  closeButtonRef,
  onClose,
  onTabChange,
}: Props) {
  return (
    <div
      className="portfolio-info-backdrop"
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="portfolio-info-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="portfolio-info-title"
        onKeyDown={event => {
          if (event.key !== 'Tab') return;
          const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          );
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (!first || !last) return;
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        <header className="portfolio-info-header">
          <div>
            <h2 id="portfolio-info-title">ATHARVSHISH BARWAT</h2>
            <small>Full Stack Developer &amp; AI/ML Student · Dream. Build. Create The Future.</small>
          </div>
          <button
            ref={closeButtonRef}
            className="portfolio-info-close"
            type="button"
            onClick={onClose}
            aria-label="Close information panel"
          >
            ×
          </button>
        </header>

        <nav className="portfolio-info-tabs" role="tablist" aria-label="Portfolio information">
          {tabs.map(tab => (
            <button
              key={tab}
              id={tabId(tab)}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              aria-controls="portfolio-info-content"
              className={activeTab === tab ? 'is-active' : ''}
              onClick={() => onTabChange(tab)}
            >
              {tab}
            </button>
          ))}
        </nav>

        <div
          key={activeTab}
          id="portfolio-info-content"
          className="portfolio-info-body"
          role="tabpanel"
          aria-labelledby={tabId(activeTab)}
          tabIndex={0}
        >
          {activeTab === 'About' && (
            <>
              <h3>Profile</h3>
              <p>
                Full Stack Developer and Computer Science Engineering student specializing in Artificial
                Intelligence and Machine Learning, based in Amravati, Maharashtra.
              </p>
              <h3>At a glance</h3>
              <ul>
                <li><b>Education:</b> B.Tech in Computer Science Engineering (AI &amp; ML)</li>
                <li><b>Technical focus:</b> Full stack development, Android, and REST APIs</li>
                <li><b>Specialization:</b> AI, machine learning, NLP, and cloud systems</li>
                <li><b>Goal:</b> Building useful, intelligent software for real-world problems</li>
              </ul>
            </>
          )}

          {activeTab === 'Skills' && (
            <>
              {skillGroups.map(group => (
                <section className="portfolio-info-skill-group" key={group.title}>
                  <h3>{group.title}</h3>
                  <SkillChips items={group.items} />
                </section>
              ))}
            </>
          )}

          {activeTab === 'Experience' && (
            <>
              <h3>Full Stack Engineer &amp; Technical Advisor</h3>
              <p><b>Shri Multy Service</b> — Amravati, Maharashtra</p>
              <ul>
                <li>Designed and developed the official business website.</li>
                <li>Built a customer engagement Android application.</li>
                <li>Worked across planning, implementation, and deployment.</li>
                <li>Improved customer communication and access to business services.</li>
              </ul>
              <a className="portfolio-info-link" href="https://www.shrimultyservices.co.in" target="_blank" rel="noopener noreferrer">
                Visit Shri Multy Service ↗
              </a>
            </>
          )}

          {activeTab === 'Projects' && (
            <>
              <h3>Featured projects</h3>
              <ul className="portfolio-info-projects">
                {projects.map(project => (
                  <li key={project.id}>
                    <b>{project.title}</b> — {project.description}
                    <SkillChips items={project.tech} />
                    <div className="portfolio-info-links">
                      {project.website && (
                        <a href={project.website} target="_blank" rel="noopener noreferrer">Live website ↗</a>
                      )}
                      {project.github && (
                        <a href={project.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          {activeTab === 'Services' && (
            <>
              <h3>Services</h3>
              <ul>
                <li><b>Web development</b> — responsive websites and web applications.</li>
                <li><b>Android development</b> — customer-focused mobile applications.</li>
                <li><b>Full stack development</b> — frontends, APIs, databases, and deployment.</li>
                <li><b>AI-powered solutions</b> — machine learning and computer-vision prototypes.</li>
              </ul>
            </>
          )}

          {activeTab === 'AI & Proof' && (
            <>
              <h3>Projects and learning</h3>
              <SkillChips items={[
                `${projects.length} featured projects`,
                'Full stack development',
                'Artificial intelligence',
                'Machine learning',
              ]} />
              <h3>Certificates</h3>
              <p>{certificates.length} certificates and achievements are available to explore.</p>
              <ul>
                {certificates.map(certificate => (
                  <li key={certificate.id}>
                    <b>{certificate.title}</b> — {certificate.issuer}
                  </li>
                ))}
              </ul>
              <a className="portfolio-info-link" href="/certificates">Explore certificates ↗</a>
            </>
          )}

          {activeTab === 'Contact' && (
            <>
              <h3>Say hello</h3>
              <p>For project inquiries, collaboration, or questions, use any of these links:</p>
              <div className="portfolio-info-links">
                <a href="mailto:atharvshish13@gmail.com">Email ↗</a>
                <a href="mailto:atharvshish13@gmail.com?subject=Project%20inquiry">Discuss a project ↗</a>
                <a href="https://www.atharvshish.in" target="_blank" rel="noopener noreferrer">Website ↗</a>
                <a href="https://github.com/atharvshish13" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                <a href="https://linkedin.com/in/atharvshishbarwat13022007" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
