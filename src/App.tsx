import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Facebook,
  Heart,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Menu,
  Phone,
  Youtube,
  X,
} from 'lucide-react'
import { trustConfig as trust } from './config/trustConfig'
import galleryData from './data/gallery.json'
import { homeServiceCards } from './data/home'
import { donationPurposes } from './data/donations'
import { galleryCategories, galleryItemsPerPage } from './data/gallery'
import { trustValues } from './data/about'
import Admin from './Admin'

const nav = [
  ['Home', '/'],
  ['About', '/about'],
  ['Annadan Seva', '/annadanam'],
  ['Go Seva', '/go-seva'],
  ['Donations', '/donations'],
  ['Gallery', '/gallery'],
  ['Pitru Tarpanam', '/pitru-tarpanam'],
  ['Our Projects', '/projects/ghee-donations'],
  ['Contact Us', '/contact'],
] as const
const projectNav = [
  ['Project-1', '/projects/ghee-donations'],
  ['Project-2', '/projects/thiruparankundram-deepam'],
] as const
const devoteeCounterKey = 'arunachala-trust-devotees-visited'
const devoteeCounterSessionKey = 'arunachala-trust-devotee-visit-counted'
const countApiBaseUrl = 'https://countapi.mileshilliard.com/api/v1'
const upiPaymentUrl = () => {
  const transactionReference = `AT${Date.now()}${Math.random().toString(36).slice(2, 8)}`
  const params = new URLSearchParams({
    pa: trust.upiId,
    pn: trust.name,
    tr: transactionReference,
    tn: 'Donation to Arunachala Trust',
    cu: 'INR',
  })
  return `upi://pay?${params.toString()}`
}
const arunachalaShivaQuote =
  '“O Arunachala Shiva, in the stillness of your sacred hill, may our hearts find peace, our hands be moved to serve, and every act of kindness become an offering at your feet.”'
type Photo = {
  id: number | string
  title: string
  category: string
  image: string
  thumbnail?: string
  alt: string
  width?: number
  height?: number
}
const defaultPhotos: Photo[] = galleryData as Photo[]
const photos: Photo[] = defaultPhotos
const normalizeGalleryCategory = (value: string) => {
  const clean = value.trim().toLowerCase()
  const aliases: Record<string, string> = {
    annadanam: 'Annadan Seva',
    'annadan seva': 'Annadan Seva',
    'go seva': 'Go Seva',
    temple: 'Temple',
    'temple development': 'Temple Development',
    'environment protection': 'Environment Protection',
    'pitru tarpanam': 'Pitru Tarpanam',
  }
  const mapped = aliases[clean]
  return mapped || value.trim()
}
const unsplash = (id: string, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=78`

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}
function Seo({ title, description }: { title: string; description: string }) {
  useEffect(() => {
    document.title = `${title} | ${trust.name}`
    const desc =
      document.querySelector('meta[name="description"]') || document.createElement('meta')
    desc.setAttribute('name', 'description')
    desc.setAttribute('content', description)
    document.head.appendChild(desc)
    const canonical =
      document.querySelector('link[rel="canonical"]') || document.createElement('link')
    canonical.setAttribute('rel', 'canonical')
    canonical.setAttribute('href', `${trust.siteUrl}${window.location.pathname}`)
    document.head.appendChild(canonical)
    const og = document.querySelector('meta[property="og:title"]') || document.createElement('meta')
    og.setAttribute('property', 'og:title')
    og.setAttribute('content', `${title} | ${trust.name}`)
    document.head.appendChild(og)
    const ogDesc =
      document.querySelector('meta[property="og:description"]') || document.createElement('meta')
    ogDesc.setAttribute('property', 'og:description')
    ogDesc.setAttribute('content', description)
    document.head.appendChild(ogDesc)
    const twitter =
      document.querySelector('meta[name="twitter:card"]') || document.createElement('meta')
    twitter.setAttribute('name', 'twitter:card')
    twitter.setAttribute('content', 'summary_large_image')
    document.head.appendChild(twitter)
    const twitterTitle =
      document.querySelector('meta[name="twitter:title"]') || document.createElement('meta')
    twitterTitle.setAttribute('name', 'twitter:title')
    twitterTitle.setAttribute('content', `${title} | ${trust.name}`)
    document.head.appendChild(twitterTitle)
    const twitterDesc =
      document.querySelector('meta[name="twitter:description"]') || document.createElement('meta')
    twitterDesc.setAttribute('name', 'twitter:description')
    twitterDesc.setAttribute('content', description)
    document.head.appendChild(twitterDesc)
    const keywords =
      document.querySelector('meta[name="keywords"]') || document.createElement('meta')
    keywords.setAttribute('name', 'keywords')
    keywords.setAttribute(
      'content',
      'Arunachala Trust, Temple Development, Annadan Seva, Go Seva, Education Support, Healthcare Assistance, Environment Protection',
    )
    document.head.appendChild(keywords)
  }, [title, description])
  return null
}
function NoticeBar() {
  return (
    <div className="notice">
      <span className="notice-dot" /> With folded hands, we welcome you to serve with us{' '}
      <span className="notice-divider">·</span>{' '}
      <a href={`tel:${trust.phoneInternational}`}>
        <Phone size={12} aria-hidden="true" /> Call {trust.phone}
      </a>
      {/* <span className="notice-divider">·</span>
      <a href="mailto:Arunachalatrust3333@gmail.com">
        <Mail size={12} aria-hidden="true" /> Arunachalatrust3333@gmail.com
      </a> */}
    </div>
  )
}
function Header() {
  const [open, setOpen] = useState(false)
  const [projectsOpen, setProjectsOpen] = useState(false)
  const location = useLocation()
  useEffect(() => {
    setOpen(false)
    setProjectsOpen(false)
  }, [location.pathname])
  return (
    <>
      <NoticeBar />
      <header className="header">
        <div className="header-inner">
          <Link className="brand" to="/" aria-label="Arunachala Trust home">
            <span className="brand-mark">
              <img src="/assets/logo.png" alt="" />
            </span>
            <span className="brand-title">
              <strong>ARUNACHALA TRUST</strong>
              <span className="brand-tagline">Serving Humanity • Upholding Dharma</span>
            </span>
            {/* <img className="brand-logo" src="/assets/trustlogo.png" alt="" /> */}
          </Link>
          <button
            className="menu-toggle"
            onClick={() => {
              setOpen(!open)
              setProjectsOpen(false)
            }}
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            aria-expanded={open}
          >
            {open ? <X /> : <Menu />}
          </button>
          <nav className={open ? 'nav open' : 'nav'} aria-label="Main navigation">
            {nav.map(([label, href]) =>
              label === 'Our Projects' ? (
                <div
                  className={`nav-projects${projectsOpen ? ' open' : ''}`}
                  key={href}
                  onMouseEnter={() => {
                    if (window.matchMedia('(min-width: 1201px)').matches) setProjectsOpen(true)
                  }}
                  onMouseLeave={() => {
                    if (window.matchMedia('(min-width: 1201px)').matches) setProjectsOpen(false)
                  }}
                  onFocus={() => {
                    if (window.matchMedia('(min-width: 1201px)').matches) setProjectsOpen(true)
                  }}
                  onBlur={(event) => {
                    if (
                      window.matchMedia('(min-width: 1201px)').matches &&
                      !event.currentTarget.contains(event.relatedTarget as Node | null)
                    ) {
                      setProjectsOpen(false)
                    }
                  }}
                >
                  <button
                    className={`nav-project-trigger${location.pathname.startsWith('/projects/') ? ' active' : ''}`}
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={projectsOpen}
                    onClick={() => {
                      if (window.matchMedia('(max-width: 1200px)').matches) {
                        setProjectsOpen(!projectsOpen)
                      } else {
                        setProjectsOpen(true)
                      }
                    }}
                  >
                    Our Projects <ChevronDown size={12} aria-hidden="true" />
                  </button>
                  <div className="nav-project-menu">
                    {projectNav.map(([project, path]) => (
                      <NavLink key={path} to={path}>
                        {project}
                      </NavLink>
                    ))}
                  </div>
                </div>
              ) : (
                <NavLink
                  key={href}
                  to={href}
                  end={href === '/'}
                  className={({ isActive }) => (isActive ? 'active' : '')}
                >
                  {label}
                </NavLink>
              ),
            )}
            <Link
              className="nav-donate"
              to="/donations"
              onClick={(event) => {
                if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
                  event.preventDefault()
                  window.location.assign(upiPaymentUrl())
                }
              }}
            >
              <Heart size={14} /> Donate
            </Link>
          </nav>
        </div>
      </header>
    </>
  )
}
function Footer() {
  const [devoteeVisitCount, setDevoteeVisitCount] = useState<number | null>(null)

  useEffect(() => {
    let isMounted = true

    const countVisit = async () => {
      try {
        if (window.sessionStorage.getItem(devoteeCounterSessionKey)) {
          const response = await fetch(`${countApiBaseUrl}/get/${devoteeCounterKey}`)
          if (!response.ok) throw new Error('Unable to read visit count')
          const data = await response.json()
          if (isMounted && Number.isFinite(Number(data.value))) setDevoteeVisitCount(Number(data.value))
          return
        }

        let response = await fetch(`${countApiBaseUrl}/get/${devoteeCounterKey}`)
        let data = await response.json()

        if (response.status === 404) {
          const initializeUrl = new URL(`${countApiBaseUrl}/set/${devoteeCounterKey}`)
          initializeUrl.searchParams.set('value', '1000')
          response = await fetch(initializeUrl)
          data = await response.json()
          if (!response.ok) throw new Error('Unable to initialize visit count')
        } else {
          if (!response.ok) throw new Error('Unable to read visit count')
          response = await fetch(`${countApiBaseUrl}/hit/${devoteeCounterKey}`)
          data = await response.json()
          if (!response.ok) throw new Error('Unable to update visit count')
        }

        if (!Number.isFinite(Number(data.value))) throw new Error('Invalid visit count')
        window.sessionStorage.setItem(devoteeCounterSessionKey, 'counted')
        if (isMounted) setDevoteeVisitCount(Number(data.value))
      } catch {
        // Keep the footer usable when the external counter service is unavailable.
      }
    }

    void countVisit()
    return () => {
      isMounted = false
    }
  }, [])

  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-about">
          <Link className="brand brand-light" to="/">
            <span className="brand-mark">
              <img src="/assets/logo.png" alt="" />
            </span>
            <span>
              <b>Arunachala Trust</b>
              <small>Reg:{trust.registrationNumber}</small>
            </span>
          </Link>
          <p>
            Rooted in devotion. Dedicated to selfless service. Join us in nurturing a more
            compassionate community.
          </p>
          <span className="reg">Registration No. {trust.registrationNumber}</span>
        </div>
        <div>
          <h4>Explore</h4>
          <div className="footer-links">
            {nav
              .filter(([label]) => label !== 'Our Projects')
              .map(([label, href]) => (
                <Link key={href} to={href}>
                  {label}
                </Link>
              ))}
            {projectNav.map(([label, href]) => (
              <Link key={href} to={href}>
                {label}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <h4>Reach us</h4>
          <p className="footer-contact">
            <MapPin size={16} />
            {trust.address}
          </p>
          <a className="footer-contact" href={`tel:${trust.phoneInternational}`}>
            <Phone size={16} />
            {trust.phone}
          </a>
          <a className="footer-contact" href="mailto:Arunachalatrust3333@gmail.com">
            <Mail size={16} />
            Arunachalatrust3333@gmail.com
          </a>
          <Link className="footer-contact" to="/contact">
            Send us a message <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 {trust.name}. All rights reserved.</span>
        <span className="footer-visit-count" aria-live="polite">
          Devotees Visited: {devoteeVisitCount === null ? '—' : devoteeVisitCount.toLocaleString('en-IN')}
        </span>
        <a
          className="developer-credit"
          href="https://www.vrcoders.in/"
          target="_blank"
          rel="noreferrer"
        >
          Developed By: VR Coders
        </a>
        <span>
          <Link to="/privacy-policy">Privacy Policy</Link>
          <Link to="/terms-and-conditions">Terms & Conditions</Link>
        </span>
      </div>
    </footer>
  )
}
function FloatActions() {
  return (
    <>
      <a
        className="whatsapp"
        href={`https://wa.me/91${trust.phone}?text=${encodeURIComponent(
           `ॐ 🔱 Arunachala Shiva 🔱 ॐ

🙏 Om Namah Shivaya 🙏

“Where there is faith, Arunachala Shiva is always with us.
May His divine grace guide our hearts and fill our lives with peace.” 🕉️

🔱 Arunachala Shiva Saranam 🔱`,
        )}`}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with us on WhatsApp"
      >
        <span className="whatsapp-mark" aria-hidden="true">
          <MessageCircle className="whatsapp-bubble" size={26} strokeWidth={2.2} />
          <Phone className="whatsapp-phone" size={11} strokeWidth={2.5} />
        </span>
      </a>
       <Link className="donate-float" to="/donations" aria-label="Donate to Arunachala Trust">
        <Heart size={17} aria-hidden="true" />
        <span>Donate</span>
      </Link>
    </>
  )
}
function Button({
  to,
  children,
  light = false,
}: {
  to: string
  children: ReactNode
  light?: boolean
}) {
  return (
    <Link className={light ? 'button button-light' : 'button'} to={to}>
      {children}
      <ArrowRight size={15} />
    </Link>
  )
}
function SectionTitle({
  eyebrow,
  title,
  text,
  light = false,
}: {
  eyebrow: string
  title: string
  text?: string
  light?: boolean
}) {
  return (
    <div className={`section-title ${light ? 'light' : ''}`}>
      <span className="eyebrow">
        <i />
        {eyebrow}
      </span>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  )
}
function PageHero({
  eyebrow,
  title,
  text,
  image,
}: {
  eyebrow: string
  title: string
  text: string
  image?: string
}) {
  return (
    <section
      className="page-hero"
      style={
        image
          ? {
              backgroundImage: `linear-gradient(90deg,rgba(40,29,21,.8),rgba(40,29,21,.24)),url(${image})`,
            }
          : undefined
      }
    >
      <div className="page-hero-inner">
        <span className="eyebrow eyebrow-light">
          <i />
          {eyebrow}
        </span>
        <h1>{title}</h1>
        <p>{text}</p>
        <div className="crumb">
          <Link to="/">Home</Link>
          <ChevronRight size={13} />
          {title}
        </div>
      </div>
      <span className="page-hero-ornament">ॐ</span>
    </section>
  )
}
function Home() {
  return (
    <>
      <Seo
        title="Serving with devotion"
        description="Explore Temple Development, Annadan Seva, Go Seva, Education Support, Healthcare Assistance and Environment Protection at Arunachala Trust."
      />
      <main>
        <section className="hero">
          <img
            className="hero-image"
            src="/assets/arunachalam-dawn-1400.jpg"
            srcSet="/assets/arunachalam-dawn-760.jpg 760w, /assets/arunachalam-dawn-1400.jpg 1400w"
            sizes="100vw"
            alt="Sunrise over Arunachala and a traditional temple courtyard"
            fetchPriority="high"
          />
          <div className="hero-shade" />
          <div className="hero-inner">
            <span className="hero-kicker">
              <span /> ॐ SEVA IS THE PATH TO THE DIVINE ॐ <span />
            </span>
            <h1>
              Where devotion
              <br />
              becomes <em>service.</em>
            </h1>
            <p>
              At the sacred heart of Arunachalam, we come together to serve with compassion, nourish
              our community and keep ancient traditions alive.
            </p>
            <div className="hero-actions">
              <Button to="/donations">Make an offering</Button>
              <Link className="text-button" to="/about">
                Discover our trust <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
          <div className="hero-caption">
            <span>ARUNACHALAM · TAMIL NADU</span>
            {/* <span>01 / 09</span> */}
          </div>
          <a className="scroll-cue" href="#welcome">
            <ArrowDown size={15} /> SCROLL TO EXPLORE
          </a>
        </section>
        <section id="welcome" className="intro section-wrap">
          <div className="intro-image">
            <img
              src="/assets/meditation.png"
              alt="Arunachala temple and sacred hill with the message Seva Paramo Dharmah"
              loading="lazy"
            />
          </div>
          <div className="intro-copy">
            <span className="eyebrow">
              <i />A LIFE OF SERVICE
            </span>
            <h2 className="intro-title">
              Small acts of kindness.
              <br />
              <em>A devotion without end.</em>
            </h2>
            <p>
              Arunachala Trust is a community rooted in the belief that service is a sacred
              offering. Through food, care and spiritual practice, we hope to bring people closer to
              one another and to the divine.
            </p>
            <p>
              From a shared meal to a moment of remembrance, every act of seva begins with an open
              heart.
            </p>
            <Button to="/about">Get to know us</Button>
          </div>
        </section>
        <section className="services section-wrap">
          <SectionTitle
            eyebrow="HOW WE SERVE"
            title="Seva, in many forms"
            text="Each offering is a way to care for our community and honor the traditions that bring us together."
          />
          <div className="service-grid">
            {homeServiceCards.map((c) => (
              <Link className="service-card" key={c.number} to={c.href}>
                <div className="service-photo">
                  <img
                    src={c.image.startsWith('/') ? c.image : unsplash(c.image, 720)}
                    alt={
                      c.title === 'Temple Development'
                        ? 'Proposed temple construction for Lord Murugan at Thiruparankundram'
                        : c.title === 'Annadan Seva'
                          ? 'A nourishing meal offered through Annadan Seva'
                          : c.title === 'Go Seva'
                            ? 'Gomatha receiving green fodder during Go Seva'
                            : ''
                    }
                    loading="lazy"
                  />
                  <span className="service-number">{c.number}</span>
                  <span className="service-arrow">
                    <ArrowUpRight size={18} />
                  </span>
                </div>
                <div className="service-content">
                  <h3>{c.title}</h3>
                  <p>{c.desc}</p>
                  <span className="learn">
                    EXPLORE SEVA <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
        <section className="hill-band">
          <img
            src="/assets/ourjourney.png"
            alt="A vehicle carrying the Arunachala name with the sacred hill in the background"
            loading="lazy"
          />
          <div className="hill-overlay" />
          <div className="hill-content">
            <span className="eyebrow eyebrow-light">
              <i />
              THE SACRED HILL
            </span>
            <h2 className="hill-title">
              The Sacred Presence Of
              <br />
              <em>Arunachala Shiva</em>
            </h2>
            <Button to="/gallery" light>
              Our Journey
            </Button>
          </div>
        </section>
        <section className="annadanam-strip section-wrap">
          <div className="annadanam-copy">
            <span className="eyebrow">
              <i />
              THE GIFT OF FOOD
            </span>
            <h2>
              A meal shared
              <br />
              is a blessing <em>multiplied.</em>
            </h2>
            <p>
              Annadan Seva has long been held as one of the most meaningful forms of giving. Learn
              how your support can help the Trust bring people together around a nourishing meal.
            </p>
            <Button to="/annadanam">Support Annadan Seva</Button>
          </div>
          <div className="annadanam-image">
            <img
              src="/assets/annadanam.png"
              alt="Volunteers serving a community meal"
              loading="lazy"
            />
            <span className="photo-note">
              A PLACE AT THE TABLE
              <br />
              <b>FOR EVERYONE.</b>
            </span>
          </div>
        </section>
        <section className="donate-band">
          <div className="donate-inner">
            <div>
              <span className="eyebrow eyebrow-light">
                <i />
                BE PART OF SOMETHING GOOD
              </span>
              <h2>
                Your kindness keeps
                <br />
                the circle of seva <em>alive.</em>
              </h2>
            </div>
            <div className="donate-cta">
              <p>
                Every contribution helps nurture charitable and devotional activities. Reach out to
                learn how to make an offering.
              </p>
              <Button to="/donations" light>
                Ways to contribute
              </Button>
            </div>
          </div>
          <span className="donate-flower">✳</span>
        </section>
        <section className="gallery-preview section-wrap">
          <SectionTitle
            eyebrow="MOMENTS OF DEVOTION"
            title="Service brings us together"
            text="A glimpse of the people, places and moments that shape our journey."
          />
          <div className="preview-grid">
            {photos.slice(0, 6).map((p, i) => (
              <Link to="/gallery" key={p.id} className={`preview-photo p${i + 1}`}>
                <img
                  src={p.thumbnail || p.image}
                  alt={p.alt}
                  loading="lazy"
                  width={p.width || 640}
                  height={p.height || 480}
                />
                <span>
                  {p.title}
                  <ArrowUpRight size={14} />
                </span>
              </Link>
            ))}
            {photos.length === 0 && (
              <div className="gallery-empty">
                <span>ॐ</span>
                <h3>Moments of seva will be shared here</h3>
                <p>The Trust’s gallery is being prepared. Please visit again soon.</p>
              </div>
            )}
          </div>
          <div className="center">
            <Button to="/gallery">Visit the gallery</Button>
          </div>
        </section>
        <ContactBanner />
      </main>
    </>
  )
}

function ContactBanner() {
  return (
    <section className="contact-banner">
      <div className="contact-banner-icon">✳</div>
      <div>
        <span className="eyebrow eyebrow-light">
          <i />
          WE’D LOVE TO HEAR FROM YOU
        </span>
        <h2>
          Let’s make a little
          <br />
          good happen.
        </h2>
      </div>
      <div className="contact-banner-action">
        <a href={`tel:${trust.phoneInternational}`} className="phone-link">
          <Phone size={17} />
          {trust.phone}
        </a>
        <Button to="/contact" light>
          Get in touch
        </Button>
      </div>
    </section>
  )
}
function InlineGallery({ category }: { category: string }) {
  const items = photos.filter((photo) => photo.category === category).slice(0, 4)
  return (
    <section className="inline-gallery section-wrap">
      <div className="gallery-heading">
        <div>
          <span className="eyebrow">
            <i />
            FROM THE GALLERY
          </span>
          <h2>
            {category} <em>moments.</em>
          </h2>
        </div>
        <Button to="/gallery">View all photos</Button>
      </div>
      {items.length ? (
        <div className="inline-gallery-grid">
          {items.map((photo) => (
            <Link to="/gallery" key={photo.id}>
              <img
                src={photo.thumbnail || photo.image}
                alt={photo.alt}
                loading="lazy"
                width={photo.width || 640}
                height={photo.height || 480}
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
              <span>
                {photo.title}
                <ArrowUpRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="inline-gallery-empty">
          Approved {category.toLowerCase()} photographs will appear here as the Trust’s gallery
          grows.
        </p>
      )}
    </section>
  )
}
function About() {
  return (
    <>
      <Seo
        title="About the Trust"
        description="Learn about Arunachala Trust, its vision, mission and community service."
      />
      <PageHero
        eyebrow="OUR STORY"
        title="A heart for service."
        text="Rooted in the spirit of Arunachalam, guided by compassion and a shared devotion to serve."
        image="/assets/arunachalam-dawn-1400.jpg"
      />
      <main>
        <section className="split section-wrap">
          <div>
            <span className="eyebrow">
              <i />
              ARUNACHALA TRUST
            </span>
            <h2>
              Service is a sacred
              <br />
              <em>way of belonging.</em>
            </h2>
          </div>
          <div className="prose">
            <p>
              Arunachala Trust brings people together through charitable and devotional service.
              Inspired by the sacred traditions associated with Arunachalam, the Trust is committed
              to acts of care that strengthen community and encourage a life of generosity.
            </p>
            <p>
              Our work is guided by respect for every person and a belief that even the simplest
              offering, given with sincerity, can make a meaningful difference.
            </p>
            <div className="info-pill">
              Registered trust <b>No. {trust.registrationNumber}</b>
            </div>
          </div>
        </section>
        <section className="values">
          <div className="values-grid">
            {trustValues.map((value) => (
              <article key={value.number}>
                <span>{value.number}</span>
                <h3>{value.title}</h3>
                <p>{value.description}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="about-list section-wrap">
          <SectionTitle
            eyebrow="OUR COMMITMENTS"
            title="Many paths. One intention."
            text="We bring service and spiritual practice together in ways that are welcoming, thoughtful and rooted in care."
          />
          <div className="commitment-list">
            {[
              [
                '01',
                'Temple Development',
                'Support the vision to build and renovate sacred temples.',
                '/projects/thiruparankundram-deepam',
              ],
              ['02', 'Annadan Seva', 'Offer nourishing meals with care and dignity.', '/annadanam'],
              ['03', 'Go Seva', 'Support compassionate care for Gomatha.', '/go-seva'],
              [
                '04',
                'Education Support',
                'Help make learning opportunities more accessible.',
                '/education-support',
              ],
              [
                '05',
                'Healthcare Assistance',
                'Support compassionate healthcare assistance.',
                '/healthcare-assistance',
              ],
              [
                '06',
                'Environment Protection',
                'Care for nature and protect the environment.',
                '/environment-protection',
              ],
            ].map(([n, t, d, h]) => (
              <Link to={h} className="commitment" key={n}>
                <span>{n}</span>
                <h3>{t}</h3>
                <p>{d}</p>
                <ArrowUpRight />
              </Link>
            ))}
          </div>
        </section>
        <ContactBanner />
      </main>
    </>
  )
}
function Annadanam() {
  return (
    <>
      <Seo
        title="Annadan Seva"
        description="Learn about the Trust’s Annadan Seva service and how you can support a shared meal."
      />
      <PageHero
        eyebrow="THE GIFT OF FOOD"
        title="A meal for all."
        text="In the act of feeding another, we find one of the simplest expressions of compassion."
        image="/assets/annadanam.png"
      />
      <main>
        <section className="split section-wrap">
          <div>
            <span className="eyebrow">
              <i />
              ANNADAN SEVA
            </span>
            <h2>
              Food offered with
              <br />
              <em>love nourishes more.</em>
            </h2>
          </div>
          <div className="prose">
            <p>
              Annadanam is the offering of food, a tradition that carries the spirit of hospitality,
              generosity and care. A shared meal brings people together and reminds us that every
              person deserves to be welcomed with dignity.
            </p>
            <p>
              The Trust supports annadanam as part of its commitment to community service. Devotees
              and well-wishers are invited to enquire about supporting this work.
            </p>
          </div>
        </section>
        <section className="feature-row section-wrap">
          <img
            src="/assets/annadanam.png"
            alt="A nourishing meal prepared for sharing"
            loading="lazy"
          />
          <div>
            <span className="eyebrow">
              <i />A SHARED OFFERING
            </span>
            <h2>
              There is always
              <br />
              room at the table.
            </h2>
            <p>
              Support can help make a meal possible, contribute ingredients or encourage others to
              take part. Please contact the Trust to learn about current activities and suitable
              ways to contribute.
            </p>
            <Button to="/donations">Support Annadan Seva</Button>
          </div>
        </section>
        <div className="simple-cta">
          <h2>Offer a meal. Share a blessing.</h2>
          <Button to="/contact">Speak with the Trust</Button>
        </div>
        <InlineGallery category="Annadan Seva" />
        <ContactBanner />
      </main>
    </>
  )
}
function CowSeva() {
  return (
    <>
      <Seo
        title="Go Seva (Gomatha Seva)"
        description="Learn about Go Seva, the devotional care of Gomatha, and enquire about supporting compassionate service through the Trust."
      />
      <PageHero
        eyebrow="GO SEVA · GOMATHA SEVA"
        title="Care with kindness."
        text="A quiet reminder that service extends to every living being."
        image="/assets/gomatha-seva-1400.jpg"
      />
      <main>
        <section className="split section-wrap">
          <div>
            <span className="eyebrow">
              <i />
              GOMATHA SEVA
            </span>
            <h2>
              Compassion in
              <br />
              <em>every living form.</em>
            </h2>
          </div>
          <div className="prose">
            <p>
              Go Seva, also known as Gomatha Seva, is a devotional practice of care and respect. The
              Trust welcomes enquiries from devotees who wish to learn about and support its Gomatha
              seva activities.
            </p>
            <p>
              Details of available services and ways to participate may change. Please contact the
              Trust directly for current information.
            </p>
          </div>
        </section>
        <section className="cow-image section-wrap">
          <img
            src="/assets/gomatha-seva-1400.jpg"
            alt="Gomatha receiving green fodder during Go Seva"
            loading="lazy"
          />
          <div className="cow-note">
            <span className="eyebrow">
              <i />
              GOMATHA SEVA · A GENTLE OFFERING
            </span>
            <h2>
              Care is a prayer
              <br />
              made visible.
            </h2>
            <Button to="/contact">Ask about Go Seva</Button>
          </div>
        </section>
        <section className="section-wrap inquiry-note">
          <SectionTitle
            eyebrow="ENQUIRE WITH US"
            title="Find a way to take part"
            text="The forms of seva offered by the Trust are managed with care. Contact us to learn about current activities, arrangements and support options."
          />
          <Button to="/donations">Ways to contribute</Button>
        </section>
        <InlineGallery category="Go Seva" />
        <ContactBanner />
      </main>
    </>
  )
}
function Donations() {
  return (
    <>
      <Seo
        title="Donations"
        description="Learn how to contribute to Arunachala Trust. Payment details are shared directly by the Trust."
      />
      <PageHero
        eyebrow="GIVE WITH AN OPEN HEART"
        title="Every offering matters."
        text="Your generosity helps sustain charitable service and devotional activities."
        image="/assets/arunachalam-dawn-1400.jpg"
      />
      <main>
        <section className="donate-intro section-wrap">
          <div className="donate-intro-copy">
            <span className="eyebrow">
              <i />
              SUPPORT THE TRUST
            </span>
            <h2>Donate to Arunachala Trust</h2>
            <p>
              We are grateful for the kindness of our devotees and well-wishers. Scan the QR code
              to make a UPI offering, or transfer directly to the Trust’s bank account below.
            </p>
          </div>
          <aside className="donate-qr-card">
            <img
              src={trust.qrCodeUrl}
              alt={`Scan to pay Arunachala Trust by UPI. UPI ID: ${trust.upiId}`}
              loading="lazy"
            />
            <span className="payment-kicker">UPI PAYMENT</span>
            <b>Scan to make an offering</b>
            <small>{trust.upiId}</small>
          </aside>
        </section>
        <section className="purpose-grid section-wrap">
          {donationPurposes.map((p, i) => (
            <article key={p}>
              <span>0{i + 1}</span>
              <h3>{p}</h3>
              <p>Support this area of service through a contribution of your choice.</p>
              <Link to="/contact">
                Ask how to contribute <ArrowRight size={14} />
              </Link>
            </article>
          ))}
        </section>
        <section className="payment-panel section-wrap">
          <div>
            <span className="eyebrow eyebrow-light">
              <i />
              GIVE WITH CARE
            </span>
            <h2>
              Choose how
              <br />
              to contribute.
            </h2>
            <p>
              Scan the QR code with PhonePe or another UPI app and enter your chosen amount. You can
              also use the bank account details for a direct transfer.
            </p>
            <Button to="/contact" light>
              Ask the Trust
            </Button>
          </div>
          <div className="donation-payment-details">
            <div className="donation-upi">
              <img
                className="donation-qr"
                src={trust.qrCodeUrl}
                alt={`Scan to pay Arunachala Trust by UPI. UPI ID: ${trust.upiId}`}
                loading="lazy"
              />
              <div className="donation-upi-info">
                <span className="payment-kicker">UPI PAYMENT</span>
                <h3>Scan with your UPI app</h3>
                <p>
                  Scan this QR using PhonePe or another UPI app. Enter your amount before
                  confirming.
                </p>
                <div className="donation-vpa">
                  <span>UPI ID</span>
                  <b>{trust.upiId}</b>
                </div>
                {/* <a className="button upi-class" href={upiPaymentUrl()}>
                  Open a UPI app <ArrowUpRight size={15} />
                </a> */}
              </div>
            </div>
            <div className="donation-bank">
              <h3>Bank transfer</h3>
              <dl>
                <div>
                  <dt>Account name</dt>
                  <dd>{trust.bankDetails.accountName}</dd>
                </div>
                <div>
                  <dt>Bank name</dt>
                  <dd>{trust.bankDetails.bankName}</dd>
                </div>
                <div>
                  <dt>Branch</dt>
                  <dd>{trust.bankDetails.branch}</dd>
                </div>
                <div>
                  <dt>Account number</dt>
                  <dd>{trust.bankDetails.accountNumber}</dd>
                </div>
                <div>
                  <dt>IFSC</dt>
                  <dd>{trust.bankDetails.ifsc}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
        <ContactBanner />
      </main>
    </>
  )
}

function InterestForm({ pitru = false }: { pitru?: boolean }) {
  const [selectedAmount, setSelectedAmount] = useState('')
  const [amount, setAmount] = useState('')
  const suggestedAmounts = ['500', '1000', '2500', '5000']

  return (
    <form
      className={`contact-form${pitru ? ' pitru-register-form' : ''}`}
      onSubmit={(e) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        const labels: Record<string, string> = {
          name: 'Name',
          phone: 'Phone',
          email: 'Email',
          gotram: 'Gotram',
          nakshatra: 'Nakshatra',
          date: 'Preferred date',
          address: 'Address',
          message: 'Message',
          amount: 'Registration amount (₹)',
        }
        const details: string[] = []

        formData.forEach((value, key) => {
          if (key !== 'amount-choice' && typeof value === 'string' && value.trim()) {
            details.push(`${labels[key] || key}: ${value.trim()}`)
          }
        })

        const message = [
          'I would like to know more about Arunachala Trust.',
          `I would like to ${pitru ? 'register my interest in Pitru Tarpanam' : 'make an enquiry'}.`,
          '',
          ...details,
          '',
          'A thought from Arunachala Shiva:',
          arunachalaShivaQuote,
        ].join('\n')
        const whatsappNumber = trust.phoneInternational.replace(/\D/g, '')
        window.location.assign(
          `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`,
        )
      }}
    >
      <h3>{pitru ? 'Register for Pitru Tarpanam' : 'Send us a message'}</h3>
      <p>
        {pitru
          ? 'Choose an offering amount and share your details. The Trust will follow up with you.'
          : 'We will be glad to hear from you.'}
      </p>
      {pitru && (
        <fieldset className="pitru-amount-options">
          <legend>Choose an offering amount</legend>
          {suggestedAmounts.map((value) => (
            <label key={value}>
              <input
                type="radio"
                name="amount-choice"
                value={value}
                checked={selectedAmount === value}
                onChange={() => {
                  setSelectedAmount(value)
                  setAmount(value)
                }}
              />
              ₹{Number(value).toLocaleString('en-IN')}
            </label>
          ))}
          <label>
            <input
              type="radio"
              name="amount-choice"
              value="custom"
              checked={selectedAmount === 'custom'}
              onChange={() => {
                setSelectedAmount('custom')
                setAmount('')
              }}
            />
            Any amount
          </label>
        </fieldset>
      )}
      <div className="form-grid">
        <label>
          Name
          <input required name="name" autoComplete="name" />
        </label>
        <label>
          Phone
          <input required name="phone" type="tel" pattern="[+0-9() -]{8,16}" autoComplete="tel" />
        </label>
        {pitru && (
          <>
            <label>
              Email
              <input name="email" type="email" autoComplete="email" />
            </label>
            <label>
              Gotram
              <input name="gotram" />
            </label>
            <label>
              Nakshatra
              <input name="nakshatra" />
            </label>
            <label>
              Preferred date
              <input name="date" type="date" />
            </label>
            <label className="full">
              Registration amount (₹)
              <input
                name="amount"
                type="number"
                min="1"
                step="1"
                placeholder="Select an amount above or enter one"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />
            </label>
          </>
        )}
        <label className="full">
          {pitru ? 'Address' : 'Email'}
          {pitru ? (
            <input name="address" autoComplete="street-address" />
          ) : (
            <input name="email" type="email" placeholder="Email address (optional)" />
          )}
        </label>
        <label className="full">
          Message
          <textarea required name="message" rows={4} />
        </label>
      </div>
      <button className="button" type="submit">
        {pitru ? 'Submit interest' : 'Send message'}
        <ArrowRight size={15} />
      </button>
      <small>
        Submitting opens WhatsApp with the details you entered. This website does not store your
        information.
      </small>
    </form>
  )
}
function Pitru() {
  return (
    <>
      <Seo
        title="Pitru Tarpanam"
        description="Learn about Pitru Tarpanam and register your interest with Arunachala Trust."
      />
      <PageHero
        eyebrow="REMEMBRANCE & GRATITUDE"
        title="Honouring our roots."
        text="An invitation to learn about the sacred practice of Pitru Tarpanam."
        image="/assets/pitruTarpanam.png"
      />
      <main>
        <section className="pitru-payment-section">
          <div className="pitru-payment-layout">
            <div className="pitru-payment-intro">
              <span className="eyebrow eyebrow-light">
                <i />
                OFFERING WITH DEVOTION
              </span>
              <h2>
                Support the
                <br />
                <em>sacred observance.</em>
              </h2>
              <p>
                Select an offering amount, then scan the Trust’s QR code with any UPI app. Enter
                the same amount in your payment app before confirming.
              </p>
              <a className="phone-link" href={`tel:${trust.phoneInternational}`}>
                <Phone size={17} />
                {trust.phone}
              </a>
            </div>
            <InterestForm pitru />
            <aside className="pitru-qr-card">
              <span className="payment-kicker">UPI PAYMENT</span>
              <h3>Scan to offer</h3>
              <p>Use any UPI app and enter your chosen amount before confirming.</p>
              <img src={trust.qrCodeUrl} alt="Arunachala Trust UPI payment QR code" />
              <div className="pitru-upi-id">
                <span>UPI ID</span>
                <b>{trust.upiId}</b>
              </div>
            </aside>
          </div>
        </section>
        <section className="split section-wrap">
          <div>
            <span className="eyebrow">
              <i />
              PITRU TARPANAM
            </span>
            <h2>
              Gratitude connects
              <br />
              <em>generations.</em>
            </h2>
          </div>
          <div className="prose">
            <p>
              Pitru Tarpanam is a Hindu ritual of remembrance and gratitude toward one’s ancestors.
              It is a meaningful way to honor family lineage and reflect on the care passed from one
              generation to another.
            </p>
            <p>
              People observe this tradition in different ways according to family customs. The Trust
              welcomes enquiries from those who wish to learn about the practice or register their
              interest in future activities.
            </p>
          </div>
        </section>
        <section className="pitru-info section-wrap">
          <div className="step">
            <span>01</span>
            <div>
              <h3>Share your details</h3>
              <p>Let us know how to contact you and any information relevant to your enquiry.</p>
            </div>
          </div>
          <div className="step">
            <span>02</span>
            <div>
              <h3>We’ll be in touch</h3>
              <p>The Trust can share current details and explain any arrangements directly.</p>
            </div>
          </div>
          <div className="step">
            <span>03</span>
            <div>
              <h3>Take part with care</h3>
              <p>Follow the guidance shared by the Trust and your family traditions.</p>
            </div>
          </div>
        </section>
        <InlineGallery category="Pitru Tarpanam" />
        <ContactBanner />
      </main>
    </>
  )
}

function ServiceStory({
  title,
  description,
  image,
  imageAlt,
  heading,
  paragraphs,
}: {
  title: string
  description: string
  image: string
  imageAlt: string
  heading: string
  paragraphs: string[]
}) {
  return (
    <>
      <Seo title={title} description={description} />
      <PageHero eyebrow="HOW WE SERVE" title={title} text={description} image={image} />
      <main>
        <section className="feature-row section-wrap">
          <img src={image} alt={imageAlt} loading="lazy" />
          <div>
            <span className="eyebrow">
              <i />ARUNACHALA TRUST
            </span>
            <h2>{heading}</h2>
            <div className="prose">
              {paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <Button to="/contact">Enquire with the Trust</Button>
          </div>
        </section>
        <ContactBanner />
      </main>
    </>
  )
}

function EducationSupport() {
  return (
    <ServiceStory
      title="Education Support"
      description="Learn about the Trust’s commitment to encouraging learning and brighter opportunities for children and families."
      image="/assets/education.png"
      imageAlt="Books and learning materials representing education support"
      heading="Nurturing hope through learning."
      paragraphs={[
        'Education can open doors for individuals, families, and future generations. The Trust’s education support initiative is rooted in the belief that every learner deserves encouragement and the chance to grow.',
        'If you would like to learn about current support or ways to contribute, please contact the Trust for the latest information.',
      ]}
    />
  )
}

function HealthcareAssistance() {
  return (
    <ServiceStory
      title="Healthcare Assistance"
      description="Discover how the Trust seeks to support compassionate healthcare assistance for people in need."
      image="/assets/health.png"
      imageAlt="Healthcare assistance materials representing compassionate care"
      heading="Care offered with compassion."
      paragraphs={[
        'Access to care can make a meaningful difference during difficult moments. This initiative reflects the Trust’s wish to extend practical support with dignity and compassion.',
        'Please contact the Trust to ask about current arrangements, eligibility, or ways to support this work.',
      ]}
    />
  )
}

function EnvironmentProtection() {
  return (
    <ServiceStory
      title="Environment Protection"
      description="Explore the Trust’s commitment to caring for nature and protecting the environment for future generations."
      image="/assets/greenary.png"
      imageAlt="Green plants representing care for the natural environment"
      heading="A mindful care for the earth."
      paragraphs={[
        'Care for the natural world is part of caring for the lives and communities around us. The Trust encourages thoughtful action that helps preserve a healthy environment for generations to come.',
        'Contact the Trust for details about current initiatives and opportunities to take part.',
      ]}
    />
  )
}

function ProjectStory({
  title,
  description,
  heroImage,
  image,
  imageAlt,
  eyebrow,
  heading,
  paragraphs,
  quote,
}: {
  title: string
  description: string
  heroImage?: string
  image: string
  imageAlt: string
  eyebrow: string
  heading: string
  paragraphs: string[]
  quote: string
}) {
  return (
    <>
      <Seo title={title} description={description} />
      <PageHero
        eyebrow="OUR PROJECTS"
        title={title}
        text={description}
        image={heroImage || '/assets/arunachalam-dawn-1400.jpg'}
      />
      <main>
        <section className="feature-row section-wrap project-story">
          <img src={image} alt={imageAlt} loading="lazy" />
          <div>
            <span className="eyebrow">
              <i />
              {eyebrow}
            </span>
            <h2>{heading}</h2>
            {paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <blockquote className="project-reflection">{quote}</blockquote>
            <p className="project-enquiry">
              For current details about this offering and ways to take part, please contact the
              Trust.
            </p>
            <Button to="/contact">Enquire with the Trust</Button>
          </div>
        </section>
        <ContactBanner />
      </main>
    </>
  )
}

function GheeDonations() {
  return (
    <ProjectStory
      title="Ghee Donations_2026"
      description="Support the Arunachala Trust ghee donation project and help devotees offer ghee for sacred lamps, prayer, and worship."
      heroImage="/assets/gheeoffering.png"
      image="/assets/gheedonation.png"
      imageAlt="Arunachala Trust Ghee Donation project poster, framed by lamps and Arunachala hill"
      eyebrow="GHEE DONATION PROJECT"
      heading="Offer ghee. Keep devotion shining."
      paragraphs={[
        'In Hindu worship, a ghee lamp is a beloved offering: its gentle flame stands for purity, wisdom, and the light of divine grace. Offering ghee is a heartfelt way to place one’s prayers before Arunachala Shiva.',
        'The Trust’s Ghee Donation project brings devotees together to support this sacred offering. Each contribution helps provide ghee for devotional lamps and carries the giver’s love, gratitude, and prayers.',
      ]}
      quote="May every drop offered in devotion become a light of grace, and may the sacred flame carry our prayers to Arunachala Shiva."
    />
  )
}

function ThiruparankundramDeepam() {
  return (
    <ProjectStory
      title="Temple Development_Dubbaka"
      description="A devotional vision to build a temple dedicated to Lord Murugan at Thiruparankundram, creating a place for prayer and community."
      image="/assets/mahadeepam.png"
      imageAlt="Arunachala Trust project image for the proposed Lord Murugan temple at Thiruparankundram"
      eyebrow="MURUGAN TEMPLE PROJECT"
      heading="A sacred home for Lord Murugan."
      paragraphs={[
        'With reverence for Lord Murugan, this project envisions building a temple at Thiruparankundram—a place where devotees can gather in prayer, express their faith, and find a lasting sense of peace and belonging.',
        'The construction is a shared act of devotion. Through their prayers and contributions, devotees can help bring this vision forward and create a place of worship for generations to come. Please contact the Trust for current project details and ways to participate.',
      ]}
      quote="May Lord Murugan’s grace guide this sacred undertaking, and may every stone laid in devotion become a place of prayer, hope, and belonging."
    />
  )
}
function Lightbox({
  list,
  index,
  setIndex,
  close,
}: {
  list: Photo[]
  index: number
  setIndex: (n: number) => void
  close: () => void
}) {
  const photo = list[index]
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowLeft') setIndex((index - 1 + list.length) % list.length)
      if (e.key === 'ArrowRight') setIndex((index + 1) % list.length)
    }
    window.addEventListener('keydown', key)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', key)
      document.body.style.overflow = ''
    }
  }, [index, list.length, close, setIndex])
  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={photo.title}
      onClick={close}
    >
      <button aria-label="Close image" className="light-close" onClick={close}>
        <X />
      </button>
      <button
        aria-label="Previous image"
        className="light-prev"
        onClick={(e) => {
          e.stopPropagation()
          setIndex((index - 1 + list.length) % list.length)
        }}
      >
        <ChevronLeft />
      </button>
      <figure onClick={(e) => e.stopPropagation()}>
        <img
          src={photo.image}
          alt={photo.alt}
          onError={(e) => {
            e.currentTarget.style.display = 'none'
          }}
        />
        <figcaption>
          <span>{photo.category}</span>
          <b>{photo.title}</b>
        </figcaption>
      </figure>
      <button
        aria-label="Next image"
        className="light-next"
        onClick={(e) => {
          e.stopPropagation()
          setIndex((index + 1) % list.length)
        }}
      >
        <ChevronRight />
      </button>
    </div>
  )
}
function Gallery() {
  const blobGalleryMode = (import.meta.env.VITE_GALLERY_UPLOAD_MODE || 'blob') === 'blob'
  const [category, setCategory] = useState('All')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<number | null>(null)
  const [photos, setPhotos] = useState<Photo[]>(defaultPhotos)
  useEffect(() => {
    if (!blobGalleryMode) return
    let active = true
    fetch('/api/gallery-list')
      .then(async (response) => {
        if (!response.ok) return null
        const body = (await response.json()) as { items?: Photo[] }
        return Array.isArray(body.items) ? body.items : null
      })
      .then((items) => {
        if (!active || !items) return
        setPhotos(items)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [blobGalleryMode])
  const categories = useMemo(() => galleryCategories, [])
  const filtered =
    category === 'All'
      ? photos
      : photos.filter((p) => normalizeGalleryCategory(p.category) === normalizeGalleryCategory(category))
  const total = Math.ceil(filtered.length / galleryItemsPerPage)
  const pageItems = filtered.slice((page - 1) * galleryItemsPerPage, page * galleryItemsPerPage)
  return (
    <>
      <Seo
        title="Gallery"
        description="Explore moments of devotion and service from Arunachala Trust."
      />
      <PageHero
        eyebrow="A SHARED JOURNEY"
        title="Moments of seva."
        text="A growing collection of the moments, people and places that bring our work to life."
        image="/assets/arunachalam-dawn-1400.jpg"
      />
      <main>
        <section className="gallery-page section-wrap">
          <div className="gallery-heading">
            <div>
              <span className="eyebrow">
                <i />
                THE TRUST IN PICTURES
              </span>
              <h2>
                Stories, shared <em>together.</em>
              </h2>
            </div>
            <span className="gallery-count">
              {filtered.length} {filtered.length === 1 ? 'PHOTOGRAPH' : 'PHOTOGRAPHS'}
            </span>
          </div>
          {photos.length > 0 ? (
            <>
              <div className="filters" aria-label="Filter gallery">
                {categories.map((c) => (
                  <button
                    className={category === c ? 'selected' : ''}
                    key={c}
                    onClick={() => {
                      setCategory(c)
                      setPage(1)
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="gallery-grid">
                {pageItems.map((p) => (
                  <button
                    className="gallery-tile"
                    key={p.id}
                    onClick={() => setSelected(filtered.indexOf(p))}
                  >
                    <img
                      src={p.thumbnail || p.image}
                      alt={p.alt}
                      loading="lazy"
                      decoding="async"
                      width={p.width || 640}
                      height={p.height || 480}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                    <span className="tile-caption">
                      <small>{p.category}</small>
                      <b>{p.title}</b>
                      <ArrowUpRight size={16} />
                    </span>
                  </button>
                ))}
              </div>
              <div className="pagination">
                <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                  <ChevronLeft /> <span>Previous</span>
                </button>
                <div className="page-numbers">
                  {Array.from({ length: total }, (_, i) => i + 1)
                    .slice(Math.max(0, page - 3), Math.min(total, page + 2))
                    .map((n) => (
                      <button
                        className={page === n ? 'current' : ''}
                        key={n}
                        onClick={() => setPage(n)}
                      >
                        {n}
                      </button>
                    ))}
                </div>
                <span className="mobile-page">
                  Page {page} of {total}
                </span>
                <button disabled={page === total} onClick={() => setPage(page + 1)}>
                  <span>Next</span>
                  <ChevronRight />
                </button>
              </div>
              {selected !== null && (
                <Lightbox
                  list={filtered}
                  index={selected}
                  setIndex={setSelected}
                  close={() => setSelected(null)}
                />
              )}
            </>
          ) : (
            <div className="gallery-empty large">
              <span>ॐ</span>
              <h3>Our gallery is taking shape</h3>
              <p>
                As the Trust’s work grows, we’ll share photographs here. The gallery uses a static
                manifest: add approved, optimized photos to <code>public/gallery/</code> and update{' '}
                <code>src/data/gallery.json</code>.
              </p>
              <Button to="/contact">Ask us about the Trust</Button>
            </div>
          )}
        </section>
        <ContactBanner />
      </main>
    </>
  )
}
function Contact() {
  return (
    <>
      <Seo
        title="Contact us"
        description="Contact Arunachala Trust at VG Homes, Kompally, Hyderabad, Telangana, 500100."
      />
      <PageHero
        eyebrow="WE’RE HERE TO HELP"
        title="Come say hello."
        text="Whether you have a question or wish to take part, we would be glad to hear from you."
      />
      <main>
        <section className="contact-layout section-wrap">
          <div className="contact-details">
            <span className="eyebrow">
              <i />
              ARUNACHALA TRUST
            </span>
            <h2>
              Let’s begin
              <br />
              <em>a conversation.</em>
            </h2>
            <p className="reg-large">Registration No. {trust.registrationNumber}</p>
            <div className="detail">
              <MapPin />
              <div>
                <b>Visit or write to us</b>
                <p>
                  {trust.addressLines.map((line) => (
                    <span key={line}>
                      {line}
                      <br />
                    </span>
                  ))}
                </p>
                <a
                  href="https://maps.google.com/?q=VG+Homes+Kompally+Hyderabad+Telangana+500100"
                  target="_blank"
                  rel="noreferrer"
                >
                  Get directions <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
            <div className="detail">
              <Phone />
              <div>
                <b>Call the Trust</b>
                <p>{trust.phone}</p>
                <a href={`tel:${trust.phoneInternational}`}>
                  Call now <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
            <a
              className="whatsapp-wide"
              href={`https://wa.me/91${trust.phone}`}
              target="_blank"
              rel="noreferrer"
            >
              Chat with us on WhatsApp <ArrowUpRight size={14} />
            </a>
            <div className="contact-social">
              <b>Follow Arunachala Trust</b>
              <div className="contact-social-links">
                <a
                  href="https://www.instagram.com/arunachalatrust?avpt=N3kwanZzN2VpbGNx"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Follow Arunachala Trust on Instagram"
                >
                  <Instagram aria-hidden="true" />
                  <span>Instagram</span>
                </a>
                <a
                  href="https://www.facebook.com/share/1Kc2KntkBp/"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Follow Arunachala Trust on Facebook"
                >
                  <Facebook aria-hidden="true" />
                  <span>Facebook</span>
                </a>
                <a
                  href="https://youtube.com/@arunachalatrust?si=0XmHD9xP9MYN3u5M"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Follow Arunachala Trust on YouTube"
                >
                  <Youtube aria-hidden="true" />
                  <span>YouTube</span>
                </a>
              </div>
            </div>
            <aside className="contact-qr-card">
              <img
                src={trust.qrCodeUrl}
                alt={`Scan to make a UPI payment to Arunachala Trust. UPI ID: ${trust.upiId}`}
                loading="lazy"
              />
              <div>
                <span className="payment-kicker">SUPPORT THE TRUST</span>
                <h3>Make a UPI offering</h3>
                <p>Scan this code with your UPI app. Choose the amount before confirming.</p>
                <b>{trust.upiId}</b>
              </div>
            </aside>
          </div>
          <InterestForm />
        </section>
        <ContactBanner />
      </main>
    </>
  )
}
function Legal({ privacy = false }: { privacy?: boolean }) {
  return (
    <>
      <Seo
        title={privacy ? 'Privacy Policy' : 'Terms & Conditions'}
        description={`${privacy ? 'Privacy policy' : 'Terms and conditions'} for Arunachala Trust.`}
      />
      <PageHero
        eyebrow="IMPORTANT INFORMATION"
        title={privacy ? 'Privacy policy' : 'Terms & conditions'}
        text={trust.name}
      />
      <main className="legal section-wrap">
        <h2>{privacy ? 'Your privacy' : 'Using this website'}</h2>
        <p>
          {privacy
            ? 'This website does not store enquiry form submissions. When you submit an enquiry, the details you enter are placed in a WhatsApp message so you can send them to the Trust. Please review the message before sending. We do not knowingly collect personal information through this website.'
            : 'This website shares general information about Arunachala Trust and its activities. Content may be updated as Trust information changes. Please contact the Trust to confirm current activities, arrangements or donation details before acting on information presented here.'}
        </p>
        <p>
          For questions, contact {trust.name} at{' '}
          <a href={`tel:${trust.phoneInternational}`}>{trust.phone}</a> or visit us at{' '}
          {trust.address}.
        </p>
      </main>
      <ContactBanner />
    </>
  )
}
function NotFound() {
  return (
    <main className="not-found">
      <span className="eyebrow">
        <i />
        PAGE NOT FOUND
      </span>
      <h1>
        Looks like this path
        <br />
        <em>has wandered.</em>
      </h1>
      <p>The page you’re looking for isn’t here.</p>
      <Button to="/">Return home</Button>
    </main>
  )
}
export default function App() {
  const location = useLocation()
  const admin = location.pathname === '/admin'
  return (
    <>
      <ScrollTop />
      {!admin && <Header />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/annadanam" element={<Annadanam />} />
        <Route path="/go-seva" element={<CowSeva />} />
        <Route path="/cow-seva" element={<CowSeva />} />
        <Route path="/donations" element={<Donations />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/pitru-tarpanam" element={<Pitru />} />
        <Route path="/projects/ghee-donations" element={<GheeDonations />} />
        <Route
          path="/projects/thiruparankundram-deepam"
          element={<ThiruparankundramDeepam />}
        />
        <Route path="/education-support" element={<EducationSupport />} />
        <Route path="/healthcare-assistance" element={<HealthcareAssistance />} />
        <Route path="/environment-protection" element={<EnvironmentProtection />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/privacy-policy" element={<Legal privacy />} />
        <Route path="/terms-and-conditions" element={<Legal />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!admin && <Footer />}
      {!admin && <FloatActions />}
    </>
  )
}
