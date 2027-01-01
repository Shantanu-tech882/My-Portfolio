import { homeHref } from './navigation'
import { tr } from './language/runtime'
import { ArrowLeft, ArrowUpRight, Download, FileText, MapPin, Printer } from 'lucide-react'
import { profile, projects } from './profile'
import { resume } from './resume-data'
import { logos } from './ResumeLogos'
import photo from './assets/shantanu-resume.webp'
import pdf from './assets/Shantanu-Shaw-Resume.pdf?url'
import word from './assets/Shantanu-Shaw-ATS.docx?url'

// The single-file preview detects the DOCX container as a ZIP archive.
const wordUrl = word.replace(
  'data:application/zip;',
  'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;',
)

const social = [
  ['GitHub', profile.github],
  ['LinkedIn', profile.linkedin],
  ['Instagram', profile.instagram],
  ['X', profile.x],
] as const

function Entries({ rows }: { rows: ReadonlyArray<readonly [string, string]> }) {
  return (
    <dl>
      {rows.map(([label, value]) => (
        <div key={tr(label)}>
          <dt>{tr(label)}</dt>
          <dd>{tr(value)}</dd>
        </div>
      ))}
    </dl>
  )
}

function ResumeActions() {
  return (
    <div className="cv-actions">
      <a className="line-link" href={homeHref('top')}>
        <ArrowLeft aria-hidden="true" /> {tr('Portfolio')}
      </a>
      <div className="cv-formats">
        <button
          type="button"
          onClick={() => window.print()}
          aria-label={tr('Print / Save PDF')}
          title={tr('Print / Save PDF')}
        >
          <Printer aria-hidden="true" size={18} />
          <span>{tr('Print')}</span>
        </button>
        <a
          download="Shantanu-Shaw-ATS.docx"
          href={wordUrl}
          aria-label={tr('Download the editable Word résumé without a photo')}
          title={tr('Editable Word résumé without a photo')}
        >
          <FileText aria-hidden="true" size={17} />
          Word
        </a>
        <a
          className="pill primary"
          download="Shantanu-Shaw-Resume.pdf"
          href={pdf}
          aria-label={tr('Download PDF with photo')}
        >
          <Download aria-hidden="true" size={17} />
          <span>
            <span className="cv-verb">{tr('Download')} </span>PDF
          </span>
        </a>
      </div>
    </div>
  )
}

function ResumeHeading() {
  return (
    <header className="cv-heading">
      <div className="cv-name">
        <h1 lang="en" dir="ltr">
          Shantanu <em>Shaw</em>
        </h1>
        <p>{tr(resume.role)}</p>
      </div>
      <div className="cv-photo">
        <img alt={profile.name} src={photo} width={775} height={1599} />
      </div>
      <div className="cv-connect">
        <div className="cv-details">
          <a href={homeHref('contact')} aria-label={tr('Write to Shantanu')}>
            {logos.Mail}
            <span>{tr('Write to Shantanu')}</span>
          </a>
          <span>
            <MapPin aria-hidden="true" />
            {tr(resume.location)}
          </span>
        </div>
        <nav aria-label={tr('Social profiles')}>
          {social.map(([network, url]) => (
            <a
              key={network}
              href={url}
              aria-label={network + ' profile'}
              target="_blank"
              rel="noopener noreferrer"
            >
              {logos[network]}
              <span>{network}</span>
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}

export function Resume() {
  return (
    <div className="cv">
      <ResumeActions />
      <article>
        <ResumeHeading />
        <p className="cv-summary">{tr(resume.summary)}</p>
        <section className="cv-education">
          <h2>{tr('Education')}</h2>
          <h3>
            {tr(resume.degree)} <span>{resume.grade}</span>
          </h3>
          <p>
            {tr(resume.specialization)} <span>{tr(resume.year)}</span>
          </p>
          <p>{tr(resume.college)}</p>
        </section>
        <section>
          <h2>{tr('Selected projects')}</h2>
          {resume.projects.map(({ id, tech, bullets }) => (
            <section className="cv-project" key={id}>
              <h3>
                <a href={profile[id]} target="_blank" rel="noopener noreferrer">
                  <strong>{projects[id]}</strong>
                  <span>
                    {new URL(profile[id]).hostname}
                    <ArrowUpRight aria-hidden="true" />
                  </span>
                </a>
              </h3>
              <p>{tech}</p>
              <ul>
                {bullets.map((text) => (
                  <li key={tr(text)}>{tr(text)}</li>
                ))}
              </ul>
            </section>
          ))}
        </section>
        <section>
          <h2>{tr('Technical skills')}</h2>
          <Entries rows={resume.skills} />
        </section>
        <section className="cv-achievements">
          <h2>{tr('Achievements and certifications')}</h2>
          {resume.achievements.map(([name, detail]) => (
            <p key={name}>
              <strong>{name}.</strong> {tr(detail)}
            </p>
          ))}
        </section>
        <section>
          <h2>{tr('Languages and interests')}</h2>
          <Entries rows={resume.personal} />
        </section>
      </article>
    </div>
  )
}
