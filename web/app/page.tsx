import { ArrowRight, Blocks, Globe2, Radio, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { GameCard } from '@/components/game-card';
import { fetchCatalog } from '@/lib/server-api';
import './home.css';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { items } = await fetchCatalog();
  return (
    <>
      <section className="hero">
        <div className="hero-orbit orbit-one" />
        <div className="hero-orbit orbit-two" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">The independent multiplayer network</span>
            <h1>
              YOUR WORLD.
              <br />
              <span>EVERY PLAYER.</span>
            </h1>
            <p>
              Discover original games, bring friends into the same world, and build without choosing
              between browser and downloadable play.
            </p>
            <div className="hero-actions">
              <a className="button" href="#discover">
                Explore games <ArrowRight size={17} />
              </a>
              <Link className="button secondary" href="/developers">
                Build with us
              </Link>
            </div>
            <div className="hero-proof">
              <span>
                <strong>99.9%</strong> platform target
              </span>
              <span>
                <strong>&lt; 500 ms</strong> discovery target
              </span>
              <span>
                <strong>Asia</strong> network focus
              </span>
            </div>
          </div>
          <div className="hero-console panel">
            <div className="console-head">
              <span>LIVE NETWORK</span>
              <span className="status live">Operational</span>
            </div>
            <div className="network-map" aria-hidden="true">
              <span className="map-ring r1" />
              <span className="map-ring r2" />
              <span className="map-ring r3" />
              <span className="node n1" />
              <span className="node n2" />
              <span className="node n3" />
              <div className="core">
                <Radio size={28} />
              </div>
            </div>
            <div className="console-stats">
              <div>
                <span>REGION</span>
                <strong>ULAN-1</strong>
              </div>
              <div>
                <span>ROUTE</span>
                <strong>OPTIMAL</strong>
              </div>
              <div>
                <span>MODE</span>
                <strong>MULTIPLAYER</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="discover">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Fresh from the network</span>
              <h2>Discover your next world</h2>
            </div>
            <Link className="button secondary" href="/catalog">
              View full catalog <ArrowRight size={16} />
            </Link>
          </div>
          {items.length ? (
            <div className="catalog-grid">
              {items.slice(0, 3).map((game, index) => (
                <GameCard key={game.id} game={game} index={index} />
              ))}
            </div>
          ) : (
            <div className="empty-launch panel">
              <Blocks size={34} />
              <div>
                <h3>The next world is loading</h3>
                <p>
                  Approved games appear here automatically. Developers can publish from their
                  dashboard today.
                </p>
              </div>
              <Link className="button" href="/developers">
                Publish a game
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="network-section section" id="network">
        <div className="container">
          <div className="network-intro">
            <span className="eyebrow">One platform. Every surface.</span>
            <h2>Built for games that outgrow a single screen.</h2>
          </div>
          <div className="feature-grid">
            <article className="panel feature">
              <Globe2 />
              <h3>Asia-first network</h3>
              <p>
                Regional routing, explicit region policy, and a control plane designed for
                low-latency growth.
              </p>
            </article>
            <article className="panel feature">
              <ShieldCheck />
              <h3>Trust by default</h3>
              <p>
                Tenant isolation, scanned packages, append-only audit history, and scoped player
                capabilities.
              </p>
            </article>
            <article className="panel feature">
              <Blocks />
              <h3>Engine-agnostic</h3>
              <p>Browser, Unity, and custom engines use stable manifest and session contracts.</p>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
