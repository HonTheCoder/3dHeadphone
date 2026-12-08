import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const chapters = [
  {
    number: '01',
    eyebrow: 'FORM & FUNCTION',
    title: 'DESIGNED IN EVERY DIRECTION.',
    description:
      'A clean silhouette, considered proportions, and details that reveal themselves from every angle.',
    material: 'SCULPTED GRAPHITE',
  },
  {
    number: '02',
    eyebrow: 'MATERIAL LANGUAGE',
    title: 'THE BEAUTY IS IN THE DETAILS.',
    description:
      'Soft-touch surfaces meet warm metallic accents. Every finish is part of a single visual language.',
    material: 'SATIN METAL / COPPER',
  },
  {
    number: '03',
    eyebrow: 'COMFORT CONCEPT',
    title: 'MADE TO FEEL EFFORTLESS.',
    description:
      'A generously padded headband and contoured ear cushions define the comfort-led design concept.',
    material: 'CUSHIONED CONTACT POINTS',
  },
]

export default function CinematicStory() {
  const sectionRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return

    // Reduced-motion users receive the complete content without motion.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    gsap.registerPlugin(ScrollTrigger)
    const context = gsap.context(() => {
      const reveals = gsap.utils.toArray<HTMLElement>('[data-form01-reveal]')

      reveals.forEach((element) => {
        gsap.fromTo(
          element,
          { autoAlpha: 0, y: 44 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.95,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: element,
              start: 'top 88%',
              once: true,
            },
          },
        )
      })
    }, section)

    return () => context.revert()
  }, [])

  return (
    <section
      id="design-story"
      ref={sectionRef}
      aria-labelledby="design-story-title"
      className="border-t border-white/10 pb-28 pt-24 md:pb-36 md:pt-32"
    >
      <div data-form01-reveal className="mb-16 flex items-center gap-4">
        <span className="h-[1px] w-9 bg-[#d5a071]" />
        <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#d5a071]">
          The Design Story / 001
        </span>
      </div>

      <div className="grid gap-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
        <div className="self-start lg:sticky lg:top-28">
          <div data-form01-reveal>
            <p className="mb-7 text-[11px] uppercase tracking-[0.25em] text-white/40">
              More than a silhouette
            </p>
            <h2
              id="design-story-title"
              className="max-w-xl text-5xl font-semibold leading-[0.97] tracking-[-0.07em] sm:text-6xl xl:text-7xl"
            >
              EVERY LINE.
              <br />
              <span className="text-[#d5a071]">INTENTIONAL.</span>
            </h2>
            <p className="mt-8 max-w-sm text-sm leading-8 text-white/45">
              Explore the philosophy behind FORM/01. Scroll to discover how
              form, finishes, and comfort shape our concept product.
            </p>
          </div>
          <div className="mt-10 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.2em] text-white/30">
            <span className="inline-block h-2 w-2 rounded-full bg-[#d5a071]" />
            Scroll to explore
          </div>
        </div>

        <div className="border-t border-white/10">
          {chapters.map((chapter) => (
            <article
              key={chapter.number}
              data-form01-reveal
              className="group border-b border-white/10 py-14 md:py-20"
            >
              <div className="mb-12 flex items-start justify-between gap-6">
                <span className="text-6xl font-light tracking-[-0.06em] text-[#d5a071]/35 md:text-8xl">
                  {chapter.number}
                </span>
                <span className="pt-3 text-right text-[10px] font-medium uppercase tracking-[0.22em] text-white/35">
                  {chapter.eyebrow}
                </span>
              </div>
              <h3 className="max-w-lg text-3xl font-semibold leading-tight tracking-[-0.045em] md:text-5xl">
                {chapter.title}
              </h3>
              <p className="mt-6 max-w-lg text-sm leading-7 text-white/50 md:text-base">
                {chapter.description}
              </p>
              <div className="mt-12 flex items-center justify-between border-t border-white/10 pt-6">
                <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#d5a071]">
                  {chapter.material}
                </span>
                <span aria-hidden="true" className="text-xl text-white/35 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#d5a071]">
                  ↗
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      <p className="mt-12 text-[10px] uppercase tracking-[0.16em] text-white/30">
        FORM/01 is a fictional concept product. Design descriptions are illustrative.
      </p>
    </section>
  )
}
