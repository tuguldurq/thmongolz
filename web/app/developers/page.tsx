import { ArrowRight, Blocks, Braces, CloudUpload, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import '../home.css';
import './developers.css';

export default function DevelopersPage() {
  return (
    <>
      <section className="developer-hero section">
        <div className="container developer-hero-grid">
          <div>
            <span className="eyebrow">Build. Publish. Operate.</span>
            <h1>Your game deserves a world-class launch.</h1>
            <p>
              Take a tested package from your local build to a regional multiplayer audience with
              one controlled publishing workflow.
            </p>
            <div className="hero-actions">
              <Link className="button" href="/register">
                Create developer account <ArrowRight size={17} />
              </Link>
              <Link className="button secondary" href="/login">
                Open dashboard
              </Link>
            </div>
          </div>
          <div className="code-window panel">
            <div className="code-title">
              <span>package/manifest.json</span>
              <i />
            </div>
            <pre>{`{\n  "schemaVersion": 1,\n  "kind": "browser",\n  "engine": "your-engine",\n  "multiplayer": {\n    "mode": "real-time",\n    "serverAuthority": true\n  },\n  "regions": ["east-asia-1"]\n}`}</pre>
            <div className="code-pass">
              <ShieldCheck size={15} /> Ready for validation
            </div>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">A production path</span>
              <h2>From package to player</h2>
            </div>
          </div>
          <div className="developer-steps">
            <article className="panel">
              <span>01</span>
              <Braces />
              <h3>Register the game</h3>
              <p>Define metadata, execution mode, platforms, and studio ownership.</p>
            </article>
            <article className="panel">
              <span>02</span>
              <CloudUpload />
              <h3>Upload a version</h3>
              <p>Immutable artifacts receive hashes, manifest validation, and scanner verdicts.</p>
            </article>
            <article className="panel">
              <span>03</span>
              <Blocks />
              <h3>Review and publish</h3>
              <p>Move through explicit approval states with replay-safe transitions and audits.</p>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
