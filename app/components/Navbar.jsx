'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const path = usePathname();
  const linkCls = (active) =>
    `px-3.5 py-1.5 rounded-[10px] text-[0.92rem] transition-colors ${
      active ? 'bg-[#262a3a] text-white' : 'text-mut hover:text-white'
    }`;
  return (
    <nav className="sticky top-0 z-20 flex justify-between items-center px-6 py-3 bg-base/85 backdrop-blur border-b border-line">
      <Link href="/" className="text-white font-bold text-[1.05rem] no-underline">🍽️ Food Finder</Link>
      <div className="flex gap-2.5">
        <Link href="/" className={linkCls(path === '/')}>Search</Link>
        <Link href="/blog" className={linkCls(path.startsWith('/blog'))}>Blogs</Link>
      </div>
    </nav>
  );
}
