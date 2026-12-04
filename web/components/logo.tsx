import Link from 'next/link';

export function Logo() {
  return (
    <Link className="logo" href="/" aria-label="The Mongolz home">
      <span className="logo-mark">M</span>
      <span>THE MONGOLZ</span>
    </Link>
  );
}
