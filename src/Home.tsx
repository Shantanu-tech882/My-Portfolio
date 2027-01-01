import { pageHref } from './navigation'
import { tr, localized } from './language/runtime'
import { useState } from 'react'
import { ArrowUpRight, Plus, Mountain } from 'lucide-react'
import { goToContact, profile, portrait } from './profile'
import { Work } from './CaseStudy'
import { Achievement } from './Achievement'
import { Valley } from './Valley'
import { Almanac } from './Landmarks'

function About() {
  return (
    <section id="about" className="section container split">
      <div>
        <div className="eyebrow">{tr('About me')}</div>
        {portrait ? (
          <img className="portrait" alt={profile.name} src={portrait} loading="lazy" />
        ) : (
          <h2 lang="en">
            Shantanu
            <br />
            <em>Shaw</em>
            <span className="period">.</span>
          </h2>
        )}
        <a href={pageHref('resume')} className="line-link">
          {tr('View résumé')} <ArrowUpRight />
        </a>
        <Almanac />
      </div>
      <div className="bio">
        <h3>{tr('I like the part where a difficult problem finally starts to make sense.')}</h3>
        <p>
          {localized(
            'Hello, I’m Shantanu Shaw, a Creative and Full-Stack Developer with a passion for turning ideas into meaningful digital experiences. I am currently a second-year Bachelor of Computer Applications (BCA) student, specializing in Artificial Intelligence and Deep Learning at Arka Jain University, Jamshedpur, Jharkhand. Driven by curiosity, creativity, and problem-solving, I strive to build innovative solutions that are both visually compelling and genuinely useful.',
          ) ?? (
            <>
              Hello, I’m Shantanu Shaw, a{' '}
              <strong>
                Creative and <span>Full-Stack</span> Developer
              </strong>{' '}
              with a passion for turning ideas into meaningful digital experiences. I am currently a{' '}
              <span>second-year</span> Bachelor of Computer Applications (BCA) student, specializing in
              Artificial Intelligence and Deep Learning at Arka Jain University, Jamshedpur, Jharkhand.
              Driven by curiosity, creativity, and <span>problem-solving</span>, I strive to build
              innovative solutions that are both visually compelling and genuinely useful.
            </>
          )}
        </p>
        <figure className="public-note">
          <blockquote>{tr("“What we know is a drop, and what we don't know is an Ocean!”")}</blockquote>
          <figcaption>~ Sir Isaac Newton</figcaption>
        </figure>
      </div>
    </section>
  )
}

export function Home({ dark, toggleTheme }: { dark: boolean; toggleTheme: () => void }) {
  const [explore, open] = useState(false)
  const services = [
    [
      tr('Websites & web apps'),
      tr(
        'I build responsive websites and web apps for businesses, from a first landing page to a booking or enquiry flow.',
      ),
    ],
    [
      tr('Mobile apps'),
      tr(
        'I turn an idea into a mobile prototype and use React Native to connect the screens with your data and services.',
      ),
    ],
    [
      tr('Redesigns & repairs'),
      tr(
        'I track down broken forms, slow pages and awkward mobile layouts, then rebuild the parts that get in your customers’ way.',
      ),
    ],
    [
      tr('Website security'),
      tr(
        'I review sign-in flows, access permissions and form validation on your website and help you address the gaps.',
      ),
    ],
  ]
  return (
    <>
      <About />
      <Work />
      <Achievement />
      <section id="services" className="container section split">
        <div>
          <div className="eyebrow">{tr('Services')}</div>
          <h2>
            {localized('How I can help') ?? (
              <>
                How I can
                <br />
                <em>help</em>
              </>
            )}
            <span className="period">.</span>
          </h2>
          <a
            href="#contact"
            onClick={(e) => goToContact(e, 'Project enquiry')}
            className="pill primary project-action"
          >
            {tr('Start a project')} <ArrowUpRight />
          </a>
        </div>
        <div className="services">
          {services.map(([label, text], i) => (
            <details key={i} name="service" open={i === 0}>
              <summary>
                <small>0{i + 1}</small>
                {label}
                <Plus />
              </summary>
              <p>{text}</p>
            </details>
          ))}
        </div>
      </section>
      <section id="beyond" className="beyond">
        <div className="land night-land" />
        <div className="land day-land" />
        <div className="container">
          <div className="eyebrow">{tr('Beyond Code')}</div>
          <h2>{tr('Away from the screen.')}</h2>
          <p>
            {tr(
              'Give me a trail through the mountains, a quiet spot by a river or a free afternoon for football and cricket.',
            )}
          </p>
          <button className="pill" aria-haspopup="dialog" onClick={() => open(true)}>
            <Mountain size={19} />
            {tr('Explore the valley')}
            <ArrowUpRight size={17} />
          </button>
          <div className="trail-invite">
            {tr('A playable 3D journey on foot, by boat and by rover.')}
          </div>
        </div>
      </section>
      {explore && <Valley dark={dark} toggleTheme={toggleTheme} close={() => open(false)} />}
    </>
  )
}
