import { notFound } from 'next/navigation';

export const metadata = { title: 'Design gallery' };

/**
 * Development only: the visual contract for every primitive and pattern. NODE_ENV is replaced
 * at build time, so in a production build the branch below is removed and the gallery's code is
 * not shipped at all; the route answers 404.
 */
export default async function GalleryPage() {
  if (process.env.NODE_ENV !== 'production') {
    const { Gallery } = await import('./gallery');
    return <Gallery />;
  }
  notFound();
}
