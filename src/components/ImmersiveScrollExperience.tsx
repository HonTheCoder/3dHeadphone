import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import HeadphoneScene, { type HeadphoneFinish } from './HeadphoneScene'
import { Form01Audio } from '../utils/form01Audio'
import './form01-cinematic.css'

// FORM01_PHASE7_SMOOTH: GSAP-synced scroll easing and compositor-friendly text reveals.
// Accessible headings remain intact; each full word animates as one unit.
function Word({ children, styleName = '' }: { children: string; styleName?: string }) {
  return (
    <span className={`nova-word ${styleName}`} aria-hidden="true">
      <span className="nova-glyph-mask">
        <span className="nova-glyph">{children}</span>
      </span>
    </span>
  )
}

export default function ImmersiveScrollExperience() {
  const rootRef = useRef<HTMLElement>(null)
  const [finish, setFinish] = useState<HeadphoneFinish>('graphite')
  const [soundEnabled, setSoundEnabled] = useState(false)
  const audioRef = useRef<Form01Audio | null>(null)
  const soundRef = useRef(false)
  const [inspecting, setInspecting] = useState(false)
  const [inspectZoom, setInspectZoom] = useState(1)
  const [inspectResetKey, setInspectResetKey] = useState(0)
  const inspectOpenerRef = useRef<HTMLButtonElement>(null)
  const inspectCloseRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    return () => { void audioRef.current?.dispose() }
  }, [])

  const toggleSound = async () => {
    if (soundRef.current) {
      soundRef.current = false
      setSoundEnabled(false)
      await audioRef.current?.disable()
      return
    }
    const engine = audioRef.current ?? new Form01Audio()
    audioRef.current = engine
    const ready = await engine.enable()
    soundRef.current = ready
    setSoundEnabled(ready)
    if (ready) engine.cue('hero')
  }

  useEffect(() => {
    if (!inspecting) return
    const opener = inspectOpenerRef.current
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.dispatchEvent(new CustomEvent('form01:inspect', { detail: true }))
    inspectCloseRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setInspecting(false)
      if (event.key !== 'Tab') return
      const dialog = document.querySelector<HTMLElement>('.form-inspect-overlay')
      const controls = Array.from(dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])') ?? [])
      if (!controls.length) return
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
      window.dispatchEvent(new CustomEvent('form01:inspect', { detail: false }))
      opener?.focus()
      ScrollTrigger.refresh()
    }
  }, [inspecting])

  // Desktop-only eased wheel scrolling, synchronized to the existing GSAP ticker.
  // Native touch scrolling and reduced-motion preferences remain unchanged.
  useEffect(() => {
    // Native scrolling must win on phones, tablets, and touch laptops.
    const hasTouch = navigator.maxTouchPoints > 0 ||
      window.matchMedia('(any-pointer: coarse)').matches ||
      window.matchMedia('(hover: none)').matches
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || hasTouch) return

    gsap.registerPlugin(ScrollTrigger)
    const lenis = new Lenis({
      autoRaf: false,
      smoothWheel: true,
      syncTouch: false,
      anchors: true,
      lerp: 0.12,
      wheelMultiplier: 0.9,
    })
    const update = () => ScrollTrigger.update()
    const tick = (time: number) => lenis.raf(time * 1000)
    lenis.on('scroll', update)
    gsap.ticker.add(tick)
    const onInspection = (event: Event) => {
      const active = (event as CustomEvent<boolean>).detail
      if (active) lenis.stop()
      else lenis.start()
    }
    window.addEventListener('form01:inspect', onInspection)

    // Remove both callbacks on hot reload/unmount to avoid double scroll drivers.
    return () => {
      window.removeEventListener('form01:inspect', onInspection)
      gsap.ticker.remove(tick)
      lenis.off('scroll', update)
      lenis.destroy()
    }
  }, [])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    gsap.registerPlugin(ScrollTrigger)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const chapters = Array.from(root.querySelectorAll<HTMLElement>('[data-film-chapter]'))
    const sweep = root.querySelector<HTMLElement>('.nova-sweep')
    const flash = root.querySelector<HTMLElement>('.nova-transition-flash')
    const focus = root.querySelector<HTMLElement>('.nova-focus-bloom')
    const filmStage = root.querySelector<HTMLElement>('.film-stage-ambient')
    const scope = gsap.context(() => {
      root.dataset.activeChapter = '1'

      chapters.forEach((chapter, chapterIndex) => {
        const setChapter = () => {
          const next = chapterIndex + 1
          const previous = Number(root.dataset.activeChapter || '1')
          root.dataset.activeChapter = String(next)
          if (next !== previous && soundRef.current && !reduceMotion) {
            audioRef.current?.cue(
              next === 6 ? 'explode' : previous === 6 ? 'assemble'
              : next === 1 ? 'hero' : next === 2 ? 'precision'
              : next === 3 ? 'comfort' : next === 4 ? 'finish'
              : next === 5 ? 'specs' : 'finale',
            )
          }
          if (reduceMotion || next === previous) return

          if (sweep) {
            gsap.killTweensOf(sweep)
            gsap.fromTo(sweep,
              { xPercent: -135, autoAlpha: 0, scaleX: 0.65 },
              { xPercent: 135, autoAlpha: 0.62, scaleX: 1.2, duration: 1.28, ease: 'power3.out',
                onComplete: () => gsap.set(sweep, { autoAlpha: 0 }) },
            )
          }
          if (focus) {
            gsap.killTweensOf(focus)
            gsap.fromTo(focus,
              { autoAlpha: 0, scale: 0.7 },
              { keyframes: [
                { autoAlpha: 0.68, scale: 1, duration: 0.22 },
                { autoAlpha: 0, scale: 1.5, duration: 0.95 },
              ], ease: 'power2.out' },
            )
          }
          if (flash) {
            gsap.killTweensOf(flash)
            gsap.fromTo(flash, { opacity: 0.20 },
              { opacity: 0, duration: 0.72, ease: 'power2.out' })
          }
        }

        ScrollTrigger.create({
          trigger: chapter,
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: setChapter,
          onEnterBack: setChapter,
        })
        // A secondary, quieter texture cue when the camera reaches a detail shot.
        // ScrollTrigger handles crossings; the audio engine debounces fast scrolling.
        if (!reduceMotion && (chapterIndex === 1 || chapterIndex === 3 || chapterIndex === 5)) {
          ScrollTrigger.create({
            trigger: chapter,
            start: 'top 18%',
            end: 'bottom 18%',
            onEnter: () => {
              if (soundRef.current && Number(root.dataset.activeChapter) === chapterIndex + 1) {
                audioRef.current?.cue('detail')
              }
            },
            onEnterBack: () => {
              if (soundRef.current && Number(root.dataset.activeChapter) === chapterIndex + 1) {
                audioRef.current?.cue('detail')
              }
            },
          })
        }
        if (reduceMotion) return

        // One mask per word remains essential: no per-letter gradients or ghosted glyphs.
        // Give each scene its own motion language rather than repeating one transition.
        const glyphs = Array.from(chapter.querySelectorAll<HTMLElement>('.nova-glyph'))
        const desktop = window.innerWidth >= 768
        if (glyphs.length) {
          const directions = [
            { x: 0, y: 104, scale: 1, order: 'start' },       // Opening: towering upward reveal
            { x: -25, y: 5, scale: 1.04, order: 'start' },   // Precision: lateral cut
            { x: 0, y: 52, scale: 1.15, order: 'end' },     // Comfort: intimate expansion
            { x: 22, y: 10, scale: 0.94, order: 'start' },  // Detail: precision slide
            { x: 0, y: -62, scale: 1.06, order: 'start' },  // Specifications: upward reverse
            { x: 0, y: 83, scale: 0.82, order: 'center' },  // Explosion: center-out impact
            { x: 0, y: 112, scale: 0.94, order: 'start' },  // Finale: dramatic lift
          ] as const
          const shot = directions[chapterIndex]
          const entrance = gsap.timeline({ paused: true })
          entrance.fromTo(glyphs,
            { autoAlpha: 0, xPercent: desktop ? shot.x : 0,
              yPercent: desktop ? shot.y : Math.min(shot.y, 68),
              scale: desktop ? shot.scale : 1 },
            { autoAlpha: 1, xPercent: 0, yPercent: 0, scale: 1,
              duration: desktop ? 0.96 : 0.74,
              stagger: { each: desktop ? 0.15 : 0.10, from: shot.order },
              ease: 'power3.out', clearProps: 'willChange' },
          )
          if (chapterIndex !== 0) {
            ScrollTrigger.create({
              trigger: chapter,
              start: 'top 81%',
              onEnter: () => entrance.restart(),
              onEnterBack: () => entrance.restart(),
              onLeaveBack: () => entrance.pause(0),
            })
          } else {
            // Deep links/reduced motion must never leave the hero words invisible.
            gsap.set(glyphs, { autoAlpha: 1, xPercent: 0, yPercent: 0, scale: 1 })
          }
        }

        const secondary = Array.from(chapter.querySelectorAll<HTMLElement>('[data-reveal]'))
        if (secondary.length) {
          gsap.fromTo(secondary,
            { autoAlpha: 0, y: desktop ? 40 : 22 },
            { autoAlpha: 1, y: 0, duration: 1.02,
              stagger: 0.12, ease: 'power3.out',
              scrollTrigger: { trigger: chapter, start: 'top 73%',
                toggleActions: 'play none none reverse' } },
          )
        }

        const title = chapter.querySelector<HTMLElement>('.nova-title')
        if (title) {
          gsap.fromTo(title, { y: 30, scale: 0.99 },
            { y: -18, scale: 1.015, ease: 'none',
              scrollTrigger: { trigger: chapter, start: 'top bottom',
                end: 'bottom top', scrub: 0.36 } },
          )
        }
      })

      if (!reduceMotion && filmStage) {
        gsap.fromTo(filmStage, { scale: 1 }, { scale: 1.07, ease: 'none',
          scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.65 } })
      }
    }, root)

    ScrollTrigger.refresh()
    return () => {
      scope.revert()
      // Transition tweens are started inside ScrollTrigger callbacks;
      // clean them up explicitly when React unmounts or HMR reloads.
      if (sweep) gsap.killTweensOf(sweep)
      if (focus) gsap.killTweensOf(focus)
      if (flash) gsap.killTweensOf(flash)
    }
  }, [])

  // The opener is a short visual reveal, not a scroll lock or a blocking overlay.
  // Scroll input always wins; skipping ahead immediately completes the sequence.
  useEffect(() => {
    const root = rootRef.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (window.scrollY > Math.max(120, window.innerHeight * 0.25)) return
    const curtain = root.querySelector<HTMLElement>('.form-intro-curtain')
    const light = root.querySelector<HTMLElement>('.form-intro-light')
    const heroWords = Array.from(root.querySelectorAll<HTMLElement>('.nova-hero .nova-glyph'))
    if (!curtain || !light || heroWords.length === 0) return

    const scope = gsap.context(() => {
      gsap.set(curtain, { opacity: 0.97 })
      gsap.set(light, { opacity: 0, xPercent: -135 })
      gsap.set(heroWords, { autoAlpha: 0, yPercent: 78, scale: 0.97 })
    }, root)
    const film = gsap.timeline({ delay: 0.12, onComplete: () => {
      gsap.set([curtain, light], { clearProps: 'all' })
    } })
    film.to(curtain, { opacity: 0.14, duration: 2.2, ease: 'power2.inOut' }, 0)
      .fromTo(light, { opacity: 0, xPercent: -135 }, { opacity: 0.82, xPercent: 135, duration: 1.85, ease: 'power2.inOut' }, 0.25)
      .to(light, { opacity: 0, duration: 0.35 }, 1.8)
      .to(curtain, { opacity: 0, duration: 0.68 }, 2.15)
      .to(heroWords, { autoAlpha: 1, yPercent: 0, scale: 1, duration: 0.92,
        stagger: 0.16, ease: 'power3.out' }, 0.84)

    const skip = () => {
      if (window.scrollY > Math.max(120, window.innerHeight * 0.25)) {
        film.progress(1)
        film.kill()
        gsap.set(heroWords, { autoAlpha: 1, yPercent: 0, scale: 1 })
        gsap.set([curtain, light], { clearProps: 'all' })
        window.removeEventListener('scroll', skip)
      }
    }
    window.addEventListener('scroll', skip, { passive: true })
    return () => {
      window.removeEventListener('scroll', skip)
      film.kill()
      scope.revert()
    }
  }, [])

  return (
    <>
    <section
      id="scroll-experience"
      ref={rootRef}
      className="film-experience nova-experience"
      aria-label="FORM/01 Director's Cut immersive 3D product journey"
      data-active-chapter="1"
    >
      <button type="button" className="form01-sound-toggle" aria-pressed={soundEnabled}
        title={soundEnabled ? 'Mute the original cinematic score and sound effects' : 'Enable the original cinematic score and sound effects'}
        aria-label={soundEnabled ? 'Turn off original music and cinematic sound effects' : 'Enable original music and cinematic sound effects'}
        onClick={() => { void toggleSound() }}>
        SOUND {soundEnabled ? 'ON' : 'OFF'} <span aria-hidden="true">{soundEnabled ? '◖))' : '◖)'}</span>
      </button>
      <div className="film-stage">
        <div className="film-stage-ambient" />
        <div className="nova-colorwash" aria-hidden="true" />
        <div className="nova-sweep" aria-hidden="true" />
        <div className="film-product"><HeadphoneScene finish={finish} /></div>
        <div className="film-stage-vignette" />
        <div className="nova-focus-bloom" aria-hidden="true" />
        <div className="nova-transition-flash" aria-hidden="true" />
        <div className="form-intro-curtain" aria-hidden="true" />
        <div className="form-intro-light" aria-hidden="true" />
      </div>

      <div className="film-chapters nova-chapters">
        <section id="experience" data-film-chapter className="film-chapter nova-chapter nova-hero">
          <div className="nova-copy nova-copy-hero">

            <h1 className="nova-title nova-title-hero" aria-label="Sound made personal">
              <Word>SOUND.</Word>
              <Word styleName="nova-outline">MADE</Word>
              <Word styleName="nova-metallic">PERSONAL.</Word>
            </h1>
            <div className="nova-footer-copy" data-reveal>
              <p>Meet FORM/01. A modern over-ear silhouette defined by sculpted lines, considered details, and finishes that change the mood.</p>
              <a href="#precision" className="nova-cta">EXPLORE THE DESIGN <span aria-hidden="true">↘</span></a>
            </div>
          </div>
        </section>

        <section id="precision" data-film-chapter className="film-chapter nova-chapter nova-precision">
          <div className="nova-copy nova-copy-left">

            <h2 className="nova-title nova-title-stacked" aria-label="Design with purpose">
              <Word>DESIGN</Word>
              <Word styleName="nova-outline">WITH</Word>
              <Word styleName="nova-metallic">PURPOSE.</Word>
            </h2>
            <p className="nova-description" data-reveal>A continuous headband arc meets clean, confident earcups. Subtle metallic accents bring character without excess.</p>
          </div>

        </section>

        <section id="comfort" data-film-chapter className="film-chapter nova-chapter nova-comfort">
          <div className="nova-copy nova-copy-right">

            <h2 className="nova-title nova-title-comfort" aria-label="Find your moment">
              <Word styleName="nova-outline">FIND</Word>
              <Word>YOUR</Word>
              <Word styleName="nova-cold">MOMENT.</Word>
            </h2>
            <p className="nova-description" data-reveal>Generous ear cushions. A contoured headband. An inviting over-ear form. Every curve is part of the experience.</p>
          </div>

        </section>

        <section id="finishing" data-film-chapter className="film-chapter nova-chapter nova-finishing">
          <div className="nova-copy nova-copy-left">

            <h2 className="nova-title nova-title-finishing" aria-label="The finish matters">
              <Word>THE</Word>
              <Word>FINISH</Word>
              <Word styleName="nova-outline">MATTERS.</Word>
            </h2>
            <div className="nova-material-key" data-reveal>
              <span className="nova-swatch" />
              <p>GRAPHITE BLACK <b>/</b> TITANIUM SILVER <b>/</b> CHAMPAGNE BRONZE</p>
            </div>
          </div>

        </section>

        <section id="specifications" data-film-chapter className="film-chapter nova-chapter nova-specs">
          <div className="nova-copy nova-copy-wide">

            <h2 className="nova-title nova-title-specs" aria-label="Explore every angle">
              <Word>EXPLORE</Word>
              <Word styleName="nova-outline">EVERY</Word>
              <Word styleName="nova-metallic">ANGLE.</Word>
            </h2>
            <div className="nova-spec-grid" data-reveal>
              <div><small>INTERACTIVE VIEW</small><strong>360<span>°</span></strong></div>
              <div><small>SIGNATURE FINISHES</small><strong>03</strong></div>
              <div><small>ORIGINAL DESIGN</small><strong>01</strong></div>
            </div>
            <p className="nova-legal" data-reveal>FORM/01 is an original digital product concept. Colors and design details are illustrative; acoustic performance, battery life, and availability have not been verified.</p>
          </div>
        </section>

        <section id="architecture" data-film-chapter className="film-chapter nova-chapter nova-explosion">
          <div className="nova-copy nova-copy-left">

            <h2 className="nova-title nova-title-explosion" aria-label="Every part revealed">
              <Word>EVERY</Word>
              <Word styleName="nova-outline">PART</Word>
              <Word styleName="nova-metallic">REVEALED.</Word>
            </h2>
            <p className="nova-description" data-reveal>Look beyond the silhouette. The headband, earcup housings, and cushions separate in a choreographed view of the design.</p>
          </div>
          <ul className="nova-accessible-parts"><li>Headband and frame</li><li>Acoustic housing</li><li>Cushion system</li></ul>

        </section>

        <section id="finale" data-film-chapter className="film-chapter nova-chapter nova-finale">
          <div className="nova-copy nova-copy-finale">

            <h2 className="nova-title nova-title-finale" aria-label="Make it yours">
              <Word>MAKE</Word>
              <Word styleName="nova-outline">IT</Word>
              <Word styleName="nova-metallic">YOURS.</Word>
            </h2>
            <div className="nova-footer-copy" data-reveal>
              <p>Find the finish that feels like yours. Rotate the model, explore the details, and give FORM/01 your own point of view.</p>
              <a href="#experience" className="nova-cta">REPLAY THE EXPERIENCE <span aria-hidden="true">↑</span></a>
            </div>
            <fieldset className="form-finish-selector" aria-label="Choose headphone finish">
              <legend className="form-finish-caption">SELECT YOUR FINISH</legend>
              <div className="form-finish-options" role="group" aria-label="Headphone finish">
                {([
                  { id: 'graphite', name: 'Graphite', color: '#41454a' },
                  { id: 'titanium', name: 'Titanium', color: '#a6b0b8' },
                  { id: 'champagne', name: 'Champagne', color: '#b49376' },
                ] as const).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className="form-finish-option"
                    aria-pressed={finish === option.id}
                    onClick={() => setFinish(option.id)}
                  >
                    <span className="form-finish-chip" style={{ backgroundColor: option.color }} aria-hidden="true" />
                    <span>{option.name}</span>
                  </button>
                ))}
              </div>
              <p className="form-finish-note" aria-live="polite">
                {finish === 'graphite' ? 'Graphite Black' : finish === 'titanium' ? 'Titanium Silver' : 'Champagne Bronze'} finish preview
              </p>
            </fieldset>
            <button type="button" ref={inspectOpenerRef} className="form-inspect-open" onClick={() => setInspecting(true)}>
              EXPLORE IN 360° <span aria-hidden="true">↗</span>
            </button>

          </div>
        </section>
      </div>
    </section>
    {inspecting && createPortal((
      <div className="form-inspect-overlay" role="dialog" aria-modal="true" aria-label="Explore FORM/01 headphones in 360 degrees">
        <header className="form-inspect-header">
          <div><strong>FORM/01</strong><p>EXPLORE EVERY ANGLE</p></div>
          <button ref={inspectCloseRef} type="button" className="form-inspect-close" onClick={() => setInspecting(false)}>CLOSE <span aria-hidden="true">×</span></button>
        </header>
        <div className="form-inspect-model">
          <HeadphoneScene key={inspectResetKey} finish={finish} inspectionMode zoom={inspectZoom} />
        </div>
        <div className="form-inspect-controls">
          <p className="form-inspect-help">DRAG TO ROTATE <span>·</span> PINCH OR SCROLL TO ZOOM</p>
          <div className="form-inspect-control-row">
            <fieldset className="form-inspect-finishes" aria-label="Choose product finish">
              <legend>FINISH</legend>
              {(['graphite', 'titanium', 'champagne'] as const).map((option) => (
                <button key={option} type="button" className="form-inspect-finish" aria-pressed={finish === option}
                  onClick={() => setFinish(option)}>{option.toUpperCase()}</button>
              ))}
            </fieldset>
            <label className="form-inspect-zoom">ZOOM
              <input type="range" min="0" max="4" step="0.1" value={inspectZoom}
                onChange={(event) => setInspectZoom(Number(event.target.value))} aria-label="Product zoom" />
            </label>
            <button type="button" className="form-inspect-reset" onClick={() => { setInspectZoom(1); setInspectResetKey((value) => value + 1) }}>RESET VIEW</button>
          </div>
        </div>
      </div>
    ), document.body)}
    </>
  )
}
