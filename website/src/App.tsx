import type { ReactNode } from "react";
import { CodeBlock } from "./components/CodeBlock";
import { InstallTabs } from "./components/InstallTabs";
import {
  ArrowUpRightIcon,
  CheckIcon,
  GitHubIcon,
  ShieldIcon,
  TerminalIcon,
} from "./components/Icons";
import { useLatestVersion } from "./hooks/useLatestVersion";
import { useReveal } from "./hooks/useReveal";
import { useScrollProgress } from "./hooks/useScrollProgress";

const links = {
  github: "https://github.com/Renu-Alias/env-sync",
  npm: "https://www.npmjs.com/package/env-sync-cli",
  pypi: "https://pypi.org/project/env-sync-cli/",
  docs: "https://github.com/Renu-Alias/env-sync#readme",
  changelog:
    "https://github.com/Renu-Alias/env-sync/blob/main/Docs/CHANGELOG.md",
  examples: "https://github.com/Renu-Alias/env-sync/tree/main/examples",
  issues: "https://github.com/Renu-Alias/env-sync/issues",
  license: "https://github.com/Renu-Alias/env-sync/blob/main/LICENSE",
};

const problems = [
  {
    number: "01",
    title: "Works on my machine",
    body: "You add a key to .env, ship the feature, and forget the placeholder. The app runs locally — and only locally.",
  },
  {
    number: "02",
    title: "Onboarding roulette",
    body: "A teammate clones the repo, runs the app, and hits an undefined environment variable with no clue which one is missing.",
  },
  {
    number: "03",
    title: "Failures far from the cause",
    body: "The breakage surfaces at runtime or in CI, long after the commit that caused it. Debugging starts from the wrong end.",
  },
];

const features = [
  {
    token: "#",
    title: "Names, never values",
    body: "Only the text before = is read. Secrets are never parsed, stored, logged, or transmitted.",
  },
  {
    token: "{}",
    title: "Zero config by default",
    body: "Works out of the box. Add an optional env-sync.config.json only when you need custom files or ignore patterns.",
  },
  {
    token: "⋮",
    title: "Multi-file aware",
    body: "Check .env, .env.local, .env.production, or your own list — each file paired with its own template.",
  },
  {
    token: "↔",
    title: "Reverse drift",
    body: "Find placeholders in .env.example that no longer exist in .env and offer to remove them.",
  },
  {
    token: "*",
    title: "Ignore rules",
    body: "Use .env-syncignore, --ignore, or config patterns for variables that are intentionally machine-local.",
  },
  {
    token: ">_",
    title: "Any hook runner",
    body: "Husky, pre-commit, Lefthook, plain git hooks, or CI. One CLI with identical behavior everywhere.",
  },
];

const resources = [
  {
    label: "GitHub",
    href: links.github,
    badge: "GH",
    icon: true,
    description: "Source code, issues, and tagged releases.",
  },
  {
    label: "npm",
    href: links.npm,
    badge: "npm",
    description: "Install the Node.js package with npm.",
  },
  {
    label: "PyPI",
    href: links.pypi,
    badge: "Py",
    description: "Install the Python package with pip.",
  },
  {
    label: "Docs",
    href: links.docs,
    badge: "Docs",
    description: "Flags, config, exit codes, and troubleshooting.",
  },
  {
    label: "Changelog",
    href: links.changelog,
    badge: "Log",
    description: "Every feature and fix, release by release.",
  },
  {
    label: "Examples",
    href: links.examples,
    badge: "Ex",
    description: "Complete Husky, pre-commit, and Lefthook projects.",
  },
];

const faqs = [
  {
    question: "Is it really zero-config?",
    answer:
      "Yes. The default behavior checks .env against .env.example with no setup beyond installing the hook. An optional env-sync.config.json can add custom file pairs and ignore patterns when a team needs them.",
  },
  {
    question: "Does env-sync read my secret values?",
    answer:
      "No. It extracts only variable names — the text before the first = — and compares those. Values are never parsed, printed, stored, or sent anywhere.",
  },
  {
    question: "What happens in CI or another non-interactive shell?",
    answer:
      "Without a terminal, env-sync reports the drift, declines the fix cleanly, and exits 1. Pass --yes to apply the fix without prompting, which is why the bundled pre-commit hook and the Lefthook example use it.",
  },
  {
    question: "Can it check more than one env file?",
    answer:
      "Yes. --files .env,.env.local,.env.production checks several pairs in one run, or set a files list in env-sync.config.json. Each file is compared with <file>.example.",
  },
  {
    question: "Why is the npm package called env-sync-cli?",
    answer:
      "An unrelated package already owns the name env-sync on npm. The published package is env-sync-cli on npm and PyPI, but the installed command is still env-sync.",
  },
  {
    question: "How do I skip the hook for one commit?",
    answer:
      "Use git commit --no-verify. env-sync is a local safeguard, not a server-side guarantee, so it can always be bypassed deliberately.",
  },
];

function SectionHeading({
  eyebrow,
  title,
  lead,
  centered = false,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: string;
  centered?: boolean;
}) {
  return (
    <div
      className={`section-head${centered ? " is-centered" : ""}`}
      data-reveal
    >
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      {lead ? <p className="section-lead">{lead}</p> : null}
    </div>
  );
}

function App() {
  const version = useLatestVersion();
  const progress = useScrollProgress();
  useReveal();

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div
        className="progress-bar"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />

      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" aria-label="env-sync home">
            <span className="brand-mark">
              <TerminalIcon />
            </span>
            <span className="brand-name">env-sync</span>
          </a>

          <nav className="nav" aria-label="Primary">
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
            <a href="#install">Install</a>
            <a href="#resources">Resources</a>
            <a href="#faq">FAQ</a>
          </nav>

          <div className="header-actions">
            <a
              className="version-chip"
              href={links.npm}
              target="_blank"
              rel="noreferrer noopener"
              title="Latest version on npm"
            >
              <span className="pulse" aria-hidden="true" />v
              <span>{version}</span>
            </a>
            <a
              className="button header-install"
              href="#install"
              aria-label="Jump to installation"
            >
              Install
            </a>
            <a
              className="icon-link"
              href={links.github}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="env-sync on GitHub"
            >
              <GitHubIcon />
            </a>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="hero" id="top">
          <div className="hero-glow" aria-hidden="true" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <a
                className="release-pill"
                href={links.npm}
                target="_blank"
                rel="noreferrer noopener"
              >
                <span className="pulse" aria-hidden="true" />
                <span>Latest release</span>
                <strong>v{version}</strong>
                <ArrowUpRightIcon />
              </a>

              <h1>
                Keep <code>.env</code> and <code>.env.example</code>{" "}
                <span className="accent">in sync</span> before every commit.
              </h1>

              <p className="lede">
                env-sync is a zero-config pre-commit hook that catches
                environment variables missing from your template, then offers to
                fix and stage them. It compares names only — never secrets.
              </p>

              <div className="hero-actions">
                <a className="button primary" href="#install">
                  Install in 60 seconds
                </a>
                <a
                  className="button ghost"
                  href={links.github}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  View on GitHub
                  <ArrowUpRightIcon />
                </a>
              </div>

              <ul className="hero-points">
                <li>
                  <CheckIcon /> Node.js + Python
                </li>
                <li>
                  <CheckIcon /> Husky, pre-commit, Lefthook
                </li>
                <li>
                  <CheckIcon /> MIT licensed
                </li>
              </ul>
            </div>

            <div className="hero-demo" data-reveal>
              <div className="terminal" aria-label="Example env-sync session">
                <div className="terminal-bar">
                  <span className="dot dot-red" aria-hidden="true" />
                  <span className="dot dot-amber" aria-hidden="true" />
                  <span className="dot dot-green" aria-hidden="true" />
                  <span className="terminal-title">~/your-project</span>
                </div>

                <div className="terminal-body">
                  <div className="t-line">
                    <span className="t-prompt">$</span> git commit -m{" "}
                    <span className="t-string">"feat: add billing"</span>
                  </div>
                  <div className="t-gap" />
                  <div className="t-line t-warn">
                    ⚠ 2 variables in .env are missing from .env.example
                  </div>
                  <div className="t-line t-indent">
                    <span className="t-dim">STRIPE_SECRET_KEY</span>
                  </div>
                  <div className="t-line t-indent">
                    <span className="t-dim">STRIPE_WEBHOOK_SECRET</span>
                  </div>
                  <div className="t-gap" />
                  <div className="t-line">
                    Add them to .env.example now?{" "}
                    <span className="t-dim">(Y/n)</span>{" "}
                    <span className="t-green">y</span>
                  </div>
                  <div className="t-gap" />
                  <div className="t-line t-green">
                    ✓ .env.example updated and staged
                  </div>
                  <div className="t-line t-green">Commit proceeding…</div>
                </div>
              </div>

              <div className="terminal-caption">
                <ShieldIcon />
                <span>Names only. Values never leave your machine.</span>
              </div>
            </div>
          </div>
        </section>

        <section className="stats" aria-label="Project facts">
          <div className="container stats-grid">
            <div data-reveal>
              <strong>0</strong>
              <span>runtime dependencies</span>
            </div>
            <div data-reveal>
              <strong>2</strong>
              <span>language ecosystems</span>
            </div>
            <div data-reveal>
              <strong>1</strong>
              <span>hook, every commit</span>
            </div>
            <div data-reveal>
              <strong>MIT</strong>
              <span>free and open source</span>
            </div>
          </div>
        </section>

        <section className="section" id="problem">
          <div className="container">
            <SectionHeading
              eyebrow="The problem"
              title="The quiet bug that breaks every new checkout."
              lead="Environment drift is invisible until someone else tries to run the project. env-sync moves that failure to commit time, where it is cheap to fix."
            />

            <div className="card-grid three">
              {problems.map((problem) => (
                <article
                  className="problem-card"
                  key={problem.number}
                  data-reveal
                >
                  <span className="card-number">{problem.number}</span>
                  <h3>{problem.title}</h3>
                  <p>{problem.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section section-alt" id="how">
          <div className="container">
            <SectionHeading
              eyebrow="How it works"
              title="One hook. Three steps. Nothing to remember."
              lead="env-sync slots into the hook runner you already use and does one job: keep the template honest."
              centered
            />

            <div className="steps">
              <article className="step" data-reveal>
                <span className="step-number">01</span>
                <h3>Install once</h3>
                <p>
                  Add env-sync to Husky, pre-commit, Lefthook, or any runner
                  that can execute a command. The default setup needs no config
                  file.
                </p>
                <code className="inline-code">npx env-sync</code>
              </article>

              <article className="step" data-reveal>
                <span className="step-number">02</span>
                <h3>Commit normally</h3>
                <p>
                  On every commit, env-sync compares variable names in your
                  local env file against the template and blocks the commit when
                  something is missing.
                </p>
                <code className="inline-code">git commit -m "ship it"</code>
              </article>

              <article className="step" data-reveal>
                <span className="step-number">03</span>
                <h3>Fix and move on</h3>
                <p>
                  Approve the prompt — or pass --yes — and env-sync appends the
                  placeholder, stages the template, and lets the commit proceed.
                </p>
                <code className="inline-code">env-sync --yes</code>
              </article>
            </div>
          </div>
        </section>

        <section className="section" id="features">
          <div className="container">
            <SectionHeading
              eyebrow="Features"
              title="Small tool. Sharp edges handled."
              lead="Everything you need to keep .env and .env.example aligned, without a runtime dependency or a required config file."
            />

            <div className="card-grid three">
              {features.map((feature) => (
                <article
                  className="feature-card"
                  key={feature.title}
                  data-reveal
                >
                  <span className="feature-token">{feature.token}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section section-alt" id="install">
          <div className="container">
            <SectionHeading
              eyebrow="Install"
              title="Pick your ecosystem. Copy the commands."
              lead="The package is env-sync-cli on npm and PyPI. The command it installs is env-sync."
            />

            <div data-reveal>
              <InstallTabs />
            </div>

            <div className="install-foot" data-reveal>
              <div>
                <h3>Plain git hooks, CI, or something else?</h3>
                <p>
                  Any runner can call the same CLI. Without a local install, use{" "}
                  <code>npx env-sync-cli --yes</code>; after installing, use{" "}
                  <code>env-sync --yes</code>.
                </p>
              </div>
              <CodeBlock
                title="Manual / CI"
                code={`npx env-sync-cli --yes
# or, after npm install -g / pip install
env-sync --yes`}
              />
            </div>
          </div>
        </section>

        <section className="section" id="resources">
          <div className="container">
            <SectionHeading
              eyebrow="Resources"
              title="Everything else is one click away."
              lead="Source, packages, documentation, release notes, and working example projects."
            />

            <div className="resource-grid">
              {resources.map((resource) => (
                <a
                  className="resource-card"
                  key={resource.label}
                  href={resource.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  data-reveal
                >
                  <span className="resource-badge" aria-hidden="true">
                    {resource.icon ? <GitHubIcon /> : resource.badge}
                  </span>
                  <span className="resource-copy">
                    <span className="resource-title">
                      {resource.label}
                      <ArrowUpRightIcon />
                    </span>
                    <span className="resource-description">
                      {resource.description}
                    </span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="section section-alt" id="faq">
          <div className="container faq-layout">
            <SectionHeading
              eyebrow="FAQ"
              title="Questions developers actually ask."
              lead="If something is still unclear, open an issue on GitHub."
            />

            <div className="faq-list" data-reveal>
              {faqs.map((faq) => (
                <details className="faq-item" key={faq.question}>
                  <summary>
                    <span>{faq.question}</span>
                    <span className="faq-mark" aria-hidden="true" />
                  </summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="section cta-section">
          <div className="container">
            <div className="cta-card" data-reveal>
              <div>
                <p className="eyebrow">Ready when you are</p>
                <h2>Stop shipping environment drift.</h2>
                <p>
                  One install, one hook, and every new environment variable gets
                  a placeholder before it reaches your teammates.
                </p>
              </div>
              <div className="cta-actions">
                <a className="button primary" href="#install">
                  Install env-sync
                </a>
                <a
                  className="button ghost"
                  href={links.github}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Browse the source
                  <ArrowUpRightIcon />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <a className="brand" href="#top" aria-label="env-sync home">
              <span className="brand-mark">
                <TerminalIcon />
              </span>
              <span className="brand-name">env-sync</span>
            </a>
            <p>Keep .env and .env.example in sync. Names only, never values.</p>
          </div>

          <div className="footer-links">
            <div>
              <span>Project</span>
              <a href={links.github} target="_blank" rel="noreferrer noopener">
                GitHub
              </a>
              <a href={links.issues} target="_blank" rel="noreferrer noopener">
                Issues
              </a>
              <a href={links.license} target="_blank" rel="noreferrer noopener">
                MIT License
              </a>
            </div>
            <div>
              <span>Install</span>
              <a href={links.npm} target="_blank" rel="noreferrer noopener">
                npm
              </a>
              <a href={links.pypi} target="_blank" rel="noreferrer noopener">
                PyPI
              </a>
              <a
                href={links.examples}
                target="_blank"
                rel="noreferrer noopener"
              >
                Examples
              </a>
            </div>
            <div>
              <span>Read</span>
              <a href={links.docs} target="_blank" rel="noreferrer noopener">
                Documentation
              </a>
              <a
                href={links.changelog}
                target="_blank"
                rel="noreferrer noopener"
              >
                Changelog
              </a>
              <a href="#faq">FAQ</a>
            </div>
          </div>
        </div>

        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} env-sync contributors</span>
          <span>
            Command: <code>env-sync</code> · Package: <code>env-sync-cli</code>
          </span>
        </div>
      </footer>
    </>
  );
}

export default App;
