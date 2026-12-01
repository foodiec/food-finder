import Link from 'next/link';
import { notFound } from 'next/navigation';
import { posts } from '../../../lib/posts';

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }) {
  const post = posts.find((p) => p.slug === params.slug);
  return { title: post ? `${post.title} — Food Finder` : 'Blog — Food Finder' };
}

export default function Post({ params }) {
  const post = posts.find((p) => p.slug === params.slug);
  if (!post) notFound();

  return (
    <article className="max-w-[720px] mx-auto my-10 px-4">
      <Link href="/blog" className="text-orange-400 no-underline text-[0.9rem] hover:underline">← All blogs</Link>
      <div className="text-[2.6rem] mt-4 mb-2">{post.emoji}</div>
      <h1 className="text-[1.8rem] leading-tight font-bold">{post.title}</h1>
      <div className="text-dim text-[0.85rem] mt-2.5 mb-6">{post.date}</div>
      {post.content.map((block, i) =>
        block.type === 'h2'
          ? <h2 key={i} className="text-orange-400 text-[1.2rem] mt-7 mb-2.5 font-semibold">{block.text}</h2>
          : <p key={i} className="text-[#cfd2df] leading-[1.85] text-[0.97rem] my-3.5">{block.text}</p>
      )}
    </article>
  );
}
