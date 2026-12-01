import Link from 'next/link';
import { posts } from '../../lib/posts';

export const metadata = { title: 'Blogs — Food Finder' };

export default function Blog() {
  return (
    <div className="max-w-[1000px] mx-auto my-9 px-4">
      <h1 className="text-[1.7rem] font-bold">📝 Food &amp; Nutrition Blog</h1>
      <p className="text-mut mt-2 text-[0.95rem]">Short, practical reads on eating well — no fads, no fluff.</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-4 mt-6">
        {posts.map((p) => (
          <Link
            href={`/blog/${p.slug}`}
            key={p.slug}
            className="block bg-panel border border-line rounded-2xl p-5 no-underline text-[#e8e9f0] transition-all duration-150 hover:-translate-y-[3px] hover:border-orange-400 hover:shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
          >
            <div className="text-[1.8rem]">{p.emoji}</div>
            <h3 className="mt-2.5 text-[1.05rem] leading-snug font-semibold">{p.title}</h3>
            <p className="text-mut text-[0.88rem] mt-2 leading-normal">{p.excerpt}</p>
            <span className="block text-dim text-[0.75rem] mt-3">{p.date}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
