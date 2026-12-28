'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';

type Story = {
  id: string;
  name: string;
  role?: string;
  quote: string;
  rating: number;
  avatarUrl?: string | null;
};

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex gap-0.5 text-primary-accent" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <svg
          key={index}
          viewBox="0 0 20 20"
          className={index < rating ? 'h-4 w-4' : 'h-4 w-4 text-primary-border'}
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="m10 1.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L1.6 7.7l5.8-.8L10 1.6z" />
        </svg>
      ))}
    </span>
  );
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function Testimonials() {
  const [stories, setStories] = useState<Story[]>([]);

  useEffect(() => {
    let active = true;
    api.get<Story[]>('/content/testimonials').then((rows) => {
      if (active) setStories(rows.slice(0, 3));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  if (!stories.length) return null;

  return (
    <section className="container-main pb-14 pt-2">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-2xl font-bold tracking-tight text-primary-text md:text-[2rem]">
          What Our Customers Say
        </h2>
        <Link
          href="/stories"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary-accent transition-colors hover:text-forest"
        >
          View All Reviews <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {stories.map((story) => (
          <figure
            key={story.id}
            className="flex flex-col rounded-2xl border border-primary-border bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
          >
            <Stars rating={Math.max(0, Math.min(5, story.rating))} />
            <blockquote className="mt-3 flex-1 text-sm leading-6 text-primary-text/85">
              “{story.quote}”
            </blockquote>
            <figcaption className="mt-5 flex items-center gap-3">
              {story.avatarUrl ? (
                <img
                  src={story.avatarUrl}
                  alt=""
                  className="h-11 w-11 rounded-full object-cover"
                  loading="lazy"
                />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-surface text-sm font-bold text-primary-accent">
                  {initials(story.name)}
                </span>
              )}
              <span>
                <span className="block text-sm font-bold text-primary-text">{story.name}</span>
                {story.role && (
                  <span className="mt-0.5 block text-xs text-primary-muted">{story.role}</span>
                )}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
