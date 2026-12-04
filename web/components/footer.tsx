import { Logo } from './logo';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Logo />
        <p className="muted">Built for independent worlds and the people who play them.</p>
        <span className="muted">© 2026 The Mongolz</span>
      </div>
    </footer>
  );
}
