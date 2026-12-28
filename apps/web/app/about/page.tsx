import { Metadata } from 'next';
import Link from 'next/link';
import { InventoryStats } from '@/components/about/InventoryStats';

export const metadata: Metadata = {
  title: 'About us',
  description:
    'Learn about PrimeDrive4U — a car marketplace built around transparency, thoughtful guidance and a calmer buying experience.',
};

const values = [
  {
    title: 'Transparency first',
    description:
      'Every vehicle comes with clear, upfront pricing and detailed information. No hidden fees, no pressure tactics — just honest information to help you decide.',
  },
  {
    title: 'Curated quality',
    description:
      'We carefully select every vehicle in our collection. Our team reviews each listing so you can spend less time filtering and more time choosing.',
  },
  {
    title: 'Expert guidance',
    description:
      'Our automotive specialists bring real industry knowledge to help you understand the trade-offs and find the vehicle that fits your needs.',
  },
  {
    title: 'Customer-centred',
    description:
      'From your first search to long after your purchase, every process and every interaction is designed around your experience.',
  },
];

const expectations = [
  'Real listings from our live inventory',
  'Prices and variants shown clearly',
  'Side-by-side comparison without the guesswork',
  'Straight answers from a real team',
];

export default function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-forest pt-[var(--header-height)] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 15%, rgba(200,255,25,0.16), transparent 45%), radial-gradient(circle at 5% 95%, rgba(76,175,80,0.2), transparent 45%)',
          }}
        />
        <div className="container-main relative py-14 md:py-20">
          <nav aria-label="Breadcrumb" className="text-xs text-white/60">
            <Link href="/" className="hover:text-lime">Home</Link>
            <span aria-hidden="true" className="mx-2">/</span>
            <span className="text-white/90">About</span>
          </nav>
          <p className="eyebrow-light mt-6">Our story</p>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            A better way to find your next car
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-white/70 md:text-base">
            We believe buying a car should feel exciting, not stressful.
            PrimeDrive4U brings transparency, expertise and genuine care
            to every step of the journey.
          </p>
          <div className="mt-10">
            <InventoryStats />
          </div>
        </div>
      </section>

      <section className="container-main py-16 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <p className="eyebrow">Why we exist</p>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-primary-text md:text-4xl">
              Car buying, made human.
            </h2>
          </div>
          <div className="space-y-5 text-sm leading-7 text-primary-muted md:text-base">
            <p>
              Too much of the car-buying experience is built around pressure
              and guesswork. We started PrimeDrive4U to change that:
              a place where the information comes first and the decision stays
              yours.
            </p>
            <p>
              Our collection is hand-picked, our listings are detailed, and
              our team is available to answer questions plainly. Whether you
              are upgrading, buying your first car, or simply exploring, you
              can move at your own pace here.
            </p>
            <Link
              href="/vehicles"
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary-accent transition-colors hover:text-forest"
            >
              Explore the collection <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-white py-16 md:py-20">
        <div className="container-main">
          <div className="mb-9 max-w-2xl">
            <p className="eyebrow">What we stand for</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-primary-text md:text-4xl">
              The values behind every listing
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {values.map((value, index) => (
              <div
                key={value.title}
                className="rounded-2xl border border-primary-border bg-primary-sand p-7 transition-all duration-200 hover:-translate-y-1 hover:border-moss/60 hover:shadow-lg"
              >
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-moss">
                  0{index + 1}
                </span>
                <h3 className="mt-3 text-lg font-bold text-primary-text">{value.title}</h3>
                <p className="mt-2 text-sm leading-7 text-primary-muted">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-main py-16 md:py-20">
        <div className="grid items-center gap-8 rounded-3xl border border-primary-border bg-white p-7 md:p-10 lg:grid-cols-2 lg:p-12">
          <div>
            <p className="eyebrow">What you can expect</p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-primary-text md:text-3xl">
              Clear answers, at every step
            </h2>
            <p className="mt-3 text-sm leading-7 text-primary-muted">
              If something is unclear about a listing, ask us. We would
              rather answer a question than have you guess.
            </p>
            <Link href="/contact" className="btn-primary mt-6">Get in touch</Link>
          </div>
          <ul className="space-y-3">
            {expectations.map((item) => (
              <li
                key={item}
                className="flex items-start gap-3 rounded-xl bg-primary-surface px-4 py-3.5 text-sm font-medium text-primary-text"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime text-primary-dark">
                  <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-main pb-16 md:pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-forest px-6 py-12 text-center text-white md:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 20%, rgba(200,255,25,0.16), transparent 40%), radial-gradient(circle at 80% 85%, rgba(76,175,80,0.22), transparent 45%)',
            }}
          />
          <div className="relative mx-auto max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
              Ready to find your next car?
            </h2>
            <p className="mt-3 text-sm leading-7 text-white/70">
              Browse the live collection and compare the details that matter.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/vehicles" className="btn-lime px-7">Browse cars</Link>
              <Link href="/contact" className="btn-outline-light px-7">Contact us</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
