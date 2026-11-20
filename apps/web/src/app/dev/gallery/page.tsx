import { notFound } from 'next/navigation';
import { Gallery } from './gallery';

export const metadata = { title: 'Design gallery' };

/** Development only: the visual contract for every primitive and pattern. 404s in production. */
export default function GalleryPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <Gallery />;
}
