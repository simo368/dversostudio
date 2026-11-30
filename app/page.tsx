import { Fragment } from "react";
import Experience from "@/components/Experience";
import Preloader from "@/components/Preloader";
import Cursor from "@/components/Cursor";
import SiteHeader from "@/components/SiteHeader";
import Testimonials from "@/components/Testimonials";
import { DEFAULT_SOCIAL_IMAGES } from "@/lib/defaults";
import { getPublicSiteData } from "@/lib/content";

function Arrow() {
  return <span className="arrow-circle" aria-hidden="true">↗</span>;
}

function SectionLabel({ children, number }: { children: React.ReactNode; number: string }) {
  return <div className="section-label"><span>{number} /</span><span>{children}</span><i className="label-line" aria-hidden="true" /></div>;
}

function renderEmphasis(segment: string, trailingPeriod: boolean): React.ReactNode {
  const parts = segment.split(/(\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    const isLast = idx === parts.length - 1;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    if (isLast && trailingPeriod && part.endsWith(".")) {
      return <Fragment key={idx}>{part.slice(0, -1)}<span>.</span></Fragment>;
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function renderEditorialCopy(text: string, trailingPeriod = false): React.ReactNode {
  const lines = text.split("\n");
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {renderEmphasis(line, trailingPeriod && i === lines.length - 1)}
    </Fragment>
  ));
}

function splitHeroTitle(title: string): { line1: string; line2: string; hasPeriod: boolean } {
  const trimmed = title.trim();
  let line1 = "Creative";
  let line2 = "Agency.";

  if (trimmed.includes("\n")) {
    const [first, ...rest] = trimmed.split("\n");
    line1 = first.trim() || "Creative";
    line2 = rest.join(" ").trim() || "Agency.";
  } else {
    const words = trimmed.split(/\s+/);
    if (words.length > 1) {
      line2 = words.pop() ?? "";
      line1 = words.join(" ");
    } else if (words[0]) {
      line1 = words[0];
      line2 = "";
    }
  }

  const hasPeriod = line2.endsWith(".");
  return {
    line1,
    line2: hasPeriod ? line2.slice(0, -1) : line2,
    hasPeriod,
  };
}

export default async function Home() {
  const { projects, services, content } = await getPublicSiteData();
  const hero = splitHeroTitle(content.heroTitle);
  const indexParts = content.heroIndex.split("·");

  return (
    <main>
      <Preloader />
      <Cursor />
      <Experience />
      <SiteHeader />

      <section className="hero" id="top">
        <div className="hero-image" style={{ backgroundImage: `url(${content.heroImageUrl})` }} />
        <div className="hero-shade" />
        <div className="hero-content">
          <p className="hero-kicker serif-italic">{content.heroKicker}</p>
          <h1 className="hero-title">
            <span className="hero-title-line">{hero.line1}</span>
            {hero.line2 && (
              <span className="hero-title-line title-second">
                {hero.line2}
                {hero.hasPeriod && <span className="title-period">.</span>}
              </span>
            )}
          </h1>
          <div className="hero-meta"><span>{content.heroMetaLeft}</span><span>{content.heroMetaRight}</span></div>
        </div>
        <div className="hero-index">
          {indexParts.length > 1 ? (
            <>
              {indexParts[0].trim()} <span>·</span> {indexParts.slice(1).join("·").trim()}
            </>
          ) : (
            content.heroIndex
          )}
        </div>
        <div className="scroll-cue" aria-hidden="true"><span /></div>
      </section>

      <section className="statement section-pad" id="about">
        <SectionLabel number="01">A DIFFERENT PERSPECTIVE</SectionLabel>
        <div className="statement-inner">
          <p className="eyebrow serif-italic" data-reveal-lines>{content.aboutEyebrow}</p>
          <h2 className="statement-title" data-reveal-words>{renderEditorialCopy(content.aboutTitle, true)}</h2>
          <p className="statement-copy" data-scrub-words>{content.aboutText}</p>
          <a className="text-link" href="#contact" data-reveal-wipe>{content.aboutCtaLabel} <Arrow /></a>
        </div>
        <div className="statement-foot"><span>01 — 08</span><span>CLARITY IS A CREATIVE ADVANTAGE</span></div>
      </section>

      <section className="social-section section-pad">
        <SectionLabel number="02">A WORLD IN MOTION</SectionLabel>
        <div className="social-heading">
          <h2 data-reveal-lines>{renderEditorialCopy(content.socialTitle)}</h2>
          <p data-reveal-lines>{content.socialText}</p>
        </div>
        <div className="social-stage">
          <div className="social-note note-left">SOCIAL<br />DIRECTION <span>↘</span></div>
          <article className="phone phone-left" data-cursor="view" data-cursor-label="VIEW">
            <div className="phone-top"><span>9:41</span><span>●●●</span></div>
            <div className="insta-top"><b>atelier.forme</b><span>•••</span></div>
            <div className="phone-media"><img src={DEFAULT_SOCIAL_IMAGES.socialOne} alt="Fashion editorial campaign for Atelier Forme" loading="lazy" decoding="async" /></div>
            <div className="insta-icons"><i>♡</i>　◎　↗ <span>♧</span></div>
            <p className="insta-caption"><b>atelier.forme</b> The art of the everyday.</p>
            <small>VIEW ALL 28 COMMENTS</small>
          </article>
          <article className="phone phone-center" data-cursor="view" data-cursor-label="VIEW">
            <div className="phone-top"><span>9:41</span><span>●●●</span></div>
            <div className="insta-top"><b>maison.noire</b><span>•••</span></div>
            <div className="phone-media"><img src={DEFAULT_SOCIAL_IMAGES.socialTwo} alt="Portrait for Maison Noire beauty brand social feed" loading="lazy" decoding="async" /></div>
            <div className="insta-icons"><i>♡</i>　◎　↗ <span>♧</span></div>
            <p className="insta-caption"><b>maison.noire</b> Form, feeling, freedom.</p>
            <small>VIEW ALL 42 COMMENTS</small>
          </article>
          <article className="phone phone-right" data-cursor="view" data-cursor-label="VIEW">
            <div className="phone-top"><span>9:41</span><span>●●●</span></div>
            <div className="insta-top"><b>aurelia.objects</b><span>•••</span></div>
            <div className="phone-media"><img src={DEFAULT_SOCIAL_IMAGES.socialThree} alt="Editorial portrait for Aurelia Objects" loading="lazy" decoding="async" /></div>
            <div className="insta-icons"><i>♡</i>　◎　↗ <span>♧</span></div>
            <p className="insta-caption"><b>aurelia.objects</b> Objects with a story.</p>
            <small>VIEW ALL 16 COMMENTS</small>
          </article>
          <div className="social-note note-right">CURATED<br />WITH PURPOSE <span>↙</span></div>
        </div>
        <div className="social-bottom"><span>ART DIRECTION / CONTENT / COMMUNITY</span><span>SCROLL TO DISCOVER</span></div>
      </section>

      <section className="portfolio-section" id="work">
        <div className="section-pad portfolio-intro">
          <SectionLabel number="03">SELECTED WORLDS</SectionLabel>
          <div className="portfolio-heading">
            <h2 data-reveal-lines>{renderEditorialCopy(content.portfolioTitle)}</h2>
            <p data-reveal-lines>{content.portfolioText}</p>
          </div>
        </div>
        <div className="project-viewport">
          <div className="project-grid">
            {projects.map((project, index) => {
              const num = String(index + 1).padStart(2, "0");
              const hasLiveUrl = Boolean(project.liveUrl.trim());
              return (
                <article className={`project project-${index + 1}`} key={project.id} data-cursor="view" data-cursor-label="VIEW PROJECT">
                  <div className="project-image">
                    <img src={project.imageUrl} alt={project.alt || project.name} loading="lazy" decoding="async" />
                    <span className="project-overlay" aria-hidden="true"><span>VIEW PROJECT</span></span>
                    <span className="project-number">{num}</span>
                  </div>
                  <div className="project-info">
                    <div>
                      <h3>{project.name}</h3>
                      <p>{project.category}</p>
                    </div>
                    <a
                      href={hasLiveUrl ? project.liveUrl : "#contact"}
                      target={hasLiveUrl ? "_blank" : undefined}
                      rel={hasLiveUrl ? "noreferrer" : undefined}
                      aria-label={hasLiveUrl ? `Open ${project.name}` : `Discuss a project like ${project.name}`}
                    >
                      <Arrow />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="project-progress" aria-hidden="true">
            <span className="project-count">01 / {String(projects.length).padStart(2, "0")}</span>
            <span className="project-progress-track"><span className="project-progress-bar" /></span>
            <span className="project-hint"><span>KEEP SCROLLING →</span></span>
          </div>
        </div>
        <div className="portfolio-foot section-pad"><span>MORE STORIES IN THE MAKING</span><span>DVERSO STUDIO ©</span></div>
      </section>

      <section className="services-section section-pad" id="services">
        <SectionLabel number="04">OUR EXPERTISE</SectionLabel>
        <div className="services-heading">
          <h2 data-reveal-lines>{renderEditorialCopy(content.servicesTitle)}</h2>
          <p data-reveal-lines>{content.servicesText}</p>
        </div>
        <div className="service-list">
          {services.map((service, index) => {
            const num = String(index + 1).padStart(2, "0");
            return (
              <a className="service-row" href="#contact" key={service.id}>
                <span className="service-line" aria-hidden="true" />
                <span className="service-number">{num}</span>
                <span className="service-name">{service.title}</span>
                <span className="service-description">{service.description}</span>
                <span className="service-arrow">↗</span>
              </a>
            );
          })}
        </div>
      </section>

      <section className="testimonial-section section-pad">
        <SectionLabel number="05">WORDS THAT MATTER</SectionLabel>
        <h2 data-reveal-lines>{renderEditorialCopy(content.testimonialsTitle)}</h2>
        <Testimonials />
      </section>

      <section className="cta-section section-pad">
        <div className="cta-image image-reveal" data-cursor="view" data-cursor-label="VIEW"><img src={content.ctaImageUrl} alt="Minimal still life in a warm creative studio" loading="lazy" decoding="async" /></div>
        <div className="cta-copy">
          <p className="eyebrow serif-italic" data-reveal-lines>{content.ctaEyebrow}</p>
          <h2 data-cta-heading>{renderEditorialCopy(content.ctaTitle)}</h2>
          <p data-reveal-lines>{content.ctaText}</p>
          <a className="cta-button" href="#contact" data-magnetic>
            <span className="cta-button-fill" aria-hidden="true" />
            <span className="cta-button-inner" data-magnetic-inner>
              <span className="roll" data-text={content.ctaButtonLabel}><span>{content.ctaButtonLabel}</span></span>
              <Arrow />
            </span>
          </a>
        </div>
      </section>

      <section className="contact-section section-pad" id="contact">
        <SectionLabel number="06">LET’S MAKE IT MATTER</SectionLabel>
        <div className="contact-heading">
          <h2 data-reveal-lines>{renderEditorialCopy(content.contactTitle)}</h2>
          <p data-reveal-lines>{content.contactText}</p>
        </div>
        <form className="contact-form" action={`mailto:${content.contactEmail}`} method="post" encType="text/plain">
          <label><span>01 / FIRST NAME</span><input name="firstName" type="text" autoComplete="given-name" enterKeyHint="next" placeholder="Your first name" required /></label>
          <label><span>02 / LAST NAME</span><input name="lastName" type="text" autoComplete="family-name" enterKeyHint="next" placeholder="Your last name" required /></label>
          <label><span>03 / EMAIL ADDRESS</span><input name="email" type="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" enterKeyHint="next" placeholder="name@email.com" required /></label>
          <label><span>04 / COMPANY</span><input name="company" type="text" autoComplete="organization" enterKeyHint="next" placeholder="Your company" /></label>
          <label className="full-field"><span>05 / PROJECT TYPE</span><select name="projectType" defaultValue=""><option value="" disabled>Select a service</option><option>Brand strategy &amp; identity</option><option>Website design &amp; development</option><option>Social media &amp; content</option><option>Creative direction</option><option>Something else</option></select></label>
          <label className="full-field"><span>06 / TELL US ABOUT IT</span><textarea name="message" rows={3} enterKeyHint="send" placeholder="A little about your project, your goals and your timeline..." required /></label>
          <div className="form-bottom"><p>By sending this form, you agree to be contacted about your enquiry.</p><button type="submit" data-magnetic data-magnetic-strength="0.25"><span className="btn-fill" aria-hidden="true" /><span className="btn-inner" data-magnetic-inner>SEND ENQUIRY <Arrow /></span></button></div>
        </form>
      </section>

      <footer className="site-footer">
        <div className="footer-top">
          <a className="footer-logo" href="#top">DVERSO<span>STUDIO</span></a>
          <p data-reveal-lines>{renderEditorialCopy(content.footerTagline)}</p>
          <a className="back-top roll-link" href="#top"><span className="roll" data-text="BACK TO TOP ↑"><span>BACK TO TOP ↑</span></span></a>
        </div>
        <div className="footer-bottom">
          <span>© 2026 DVERSO STUDIO. ALL RIGHTS RESERVED.</span>
          <div>
            <a href={content.instagramUrl} target="_blank" rel="noreferrer" className="u-link">INSTAGRAM ↗</a>
            <a href={`mailto:${content.contactEmail}`} className="u-link">{content.contactEmail.toUpperCase()} ↗</a>
          </div>
          <span>{content.footerLocation}</span>
        </div>
      </footer>
    </main>
  );
}
