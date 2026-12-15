import type { ReactNode } from "react";
import { CodeBlock } from "./components/CodeBlock";
import { InstallTabs } from "./components/InstallTabs";
import { ArrowUpRightIcon, GitHubIcon, TerminalIcon } from "./components/Icons";
import { useLatestVersion } from "./hooks/useLatestVersion";

type LinkMap = {
  github: string;
  npm: string;
  pypi: string;
  docs: string;
  changelog: string;
  examples: string;
  issues: string;
  license: string;
};

type Problem = {
  number: string;
  title: string;
  body: string;
};

type Capability = {
  term: string;
  detail: string;
};

type Resource = {
  label: string;
  href: string;
  description: string;
};

type Faq = {
  question: string;
  answer: string;
};

const links: LinkMap = {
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

const problems: Problem[] = [
  {
    number: "01",
    title: "Works locally",
    body: "A developer adds a key to .env but forgets to update the example template.",
  },
  {
    number: "02",
    title: "Breaks onboarding",
    body: "A teammate clones the repository and encounters an undefined environment variable.",
  },
  {
    number: "03",
    title: "Fails late",
    body: "The missing configuration causes an error during runtime or CI, after the commit.",
  },
];

const capabilities: Capability[] = [
  {
    term: "Names only",
    detail:
      "Compares environment variable names without reading their actual values.",
  },
  {
    term: "Zero configuration",
    detail: "Works without requiring a complicated configuration file.",
  },
  {
    term: "Multiple files",
    detail: "Supports checking multiple environment files.",
  },
  {
    term: "Reverse mode",
    detail: "Supports reverse synchronization behavior.",
  },
  {
    term: "Ignore rules",
    detail: "Allows selected environment variables to be ignored.",
  },
  {
    term: "Any runner",
    detail: "Works with different pre-commit hook runners.",
  },
];

const resources: Resource[] = [
  {
    label: "GitHub",
    href: links.github,
    description: "Source code and project repository.",
  },
  {
    label: "npm",
    href: links.npm,
    description: "Node.js package.",
  },
  {
    label: "PyPI",
    href: links.pypi,
    description: "Python package.",
  },
  {
    label: "Documentation",
    href: links.docs,
    description: "README and usage instructions.",
  },
  {
    label: "Changelog",
    href: links.changelog,
    description: "Version history and changes.",
  },
  {
    label: "Examples",
    href: links.examples,
    description: "Practical configuration examples.",
  },
];

const faqs: Faq[] = [
  {
    question: "Does env-sync require configuration?",
    answer:
      "No. The default run checks .env against .env.example. An optional env-sync.config.json adds custom file pairs and ignore patterns.",
  },
  {
    question: "Does it read secret values?",
    answer:
      "No. env-sync extracts variable names only — the text before the first = — and compares those. Values are never parsed, printed, stored, or sent anywhere.",
  },
  {
    question: "How does non-interactive/CI behavior work?",
    answer:
      "Without a terminal, env-sync reports the drift, declines the fix, and exits 1. Pass --yes to apply the fix without a prompt; the bundled pre-commit hook and the Lefthook example do this.",
  },
  {
    question: "Can it handle multiple environment files?",
    answer:
      "Yes. --files .env,.env.local checks each file against <file>.example, or set a files list in env-sync.config.json.",
  },
  {
    question: "What are its exit codes?",
    answer:
      "0 means no missing variables or nothing to check, 1 means the fix was declined and the commit is blocked, 2 means the fix was applied or a dry run was previewed, 3 is a git error, and 4 is an invalid config file.",
  },
  {
    question: "Why is the npm package called env-sync-cli?",
    answer:
      "An unrelated package owns the name env-sync on npm. The published package is env-sync-cli on npm and PyPI, but the installed command remains env-sync.",
  },
  {
    question: "What happens when using git commit --no-verify?",
    answer:
      "The hook is skipped for that commit. This is standard git behavior and is intentionally allowed: env-sync is a local safeguard, not a server-side check. For a read-only audit, run env-sync --dry-run.",
  },
];

function SectionHead({
  eyebrow,
  title,
  lead,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: string;
}) {
  return (
    <div className="section-head">
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      {lead ? <p className="section-lead">{lead}</p> : null}
    </div>
  );
}

function App() {
  const version = useLatestVersion();

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <div className="brand">
            <a className="brand-link" href="#top" aria-label="env-sync home">
              <span className="brand-mark">
                <TerminalIcon />
              </span>
              <span className="brand-name">env-sync</span>
            </a>
            <a
              className="brand-version"
              href={links.npm}
              target="_blank"
              rel="noreferrer noopener"
              title="Latest version on npm"
            >
              v{version}
            </a>
          </div>

          <nav className="nav" aria-label="Primary">
            <a href="#how">How it works</a>
            <a href="#capabilities">Capabilities</a>
            <a href="#install">Install</a>
            <a href="#resources">Links</a>
            <a href="#faq">FAQ</a>
          </nav>

          <div className="header-actions">
            <a className="btn btn-primary btn-small" href="#install">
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
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow">Git pre-commit hook</p>
              <h1>
                Keep <code>.env</code> and <code>.env.example</code> in sync.
              </h1>
              <p className="lede">
                env-sync compares environment variable names in your local env
                file with the committed template. When a key is missing, it
                blocks the commit and can add and stage the placeholder for you.
                Actual environment variable values are never read.
              </p>

              <div className="hero-actions">
                <a className="btn btn-primary" href="#install">
                  Install env-sync
                </a>
                <a
                  className="btn btn-secondary"
                  href={links.github}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  View source
                  <ArrowUpRightIcon />
                </a>
              </div>

              <p className="hero-meta">
                MIT licensed <span aria-hidden="true">·</span> No runtime
                dependencies <span aria-hidden="true">·</span> Node 22+{" "}
                <span aria-hidden="true">·</span> Python 3.10+
              </p>
            </div>

            <figure className="demo">
              <div className="demo-header">
                <span className="demo-title">pre-commit hook</span>
                <span className="demo-lang">terminal</span>
              </div>
              <pre className="demo-output">
                <span className="demo-line">
                  <span className="prompt">$</span> git commit -m{" "}
                  <span className="string">"feat: add billing"</span>
                </span>
                <span className="demo-line"> </span>
                <span className="demo-line warn">
                  ⚠️ 2 variables found in .env but missing from .env.example:
                </span>
                <span className="demo-line muted">
                  {"   STRIPE_SECRET_KEY"}
                </span>
                <span className="demo-line muted">
                  {"   STRIPE_WEBHOOK_SECRET"}
                </span>
                <span className="demo-line"> </span>
                <span className="demo-line">
                  Continue? [Y/n] <span className="input">y</span>
                </span>
                <span className="demo-line"> </span>
                <span className="demo-line ok">
                  ✅ .env.example updated and staged.
                </span>
                <span className="demo-line ok">Commit proceeding...</span>
              </pre>
              <figcaption className="demo-caption">
                Only variable names are compared. Values stay on your machine.
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="section" id="why">
          <div className="container">
            <SectionHead
              eyebrow="Background"
              title="Drift is found at the worst possible time."
              lead="An .env.example file is only useful if it stays current. When it does not, the failure appears in a teammate's checkout or in CI, far from the commit that caused it."
            />

            <div className="column-list three">
              {problems.map((problem) => (
                <div className="column" key={problem.title}>
                  <p className="column-index">{problem.number}</p>
                  <h3>{problem.title}</h3>
                  <p>{problem.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section section-bordered" id="how">
          <div className="container">
            <SectionHead
              eyebrow="How it works"
              title="One check, every commit."
              lead="Install it once in the hook runner you already use. env-sync performs the comparison and nothing else."
            />

            <div className="column-list three steps">
              <div className="column">
                <p className="column-index">01</p>
                <h3>Install</h3>
                <p>
                  Add env-sync to Husky, pre-commit, Lefthook, or any runner
                  that can execute a command. It runs as a Git pre-commit hook.
                </p>
                <code className="inline-code">npx env-sync</code>
              </div>

              <div className="column">
                <p className="column-index">02</p>
                <h3>Commit</h3>
                <p>
                  Before the commit lands, the hook checks environment variable
                  names against the template.
                </p>
                <code className="inline-code">git commit -m "..."</code>
              </div>

              <div className="column">
                <p className="column-index">03</p>
                <h3>Fix</h3>
                <p>
                  Approve the prompt, or pass --yes in non-interactive hooks.
                  Missing placeholders are added and staged automatically.
                </p>
                <code className="inline-code">env-sync --yes</code>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="capabilities">
          <div className="container">
            <SectionHead
              eyebrow="Capabilities"
              title="Small by design."
              lead="No server, no database, and no runtime dependencies. The Node.js and Python implementations behave consistently for the same file pair."
            />

            <dl className="spec-list">
              {capabilities.map((capability) => (
                <div className="spec-row" key={capability.term}>
                  <dt>{capability.term}</dt>
                  <dd>{capability.detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="section section-bordered" id="install">
          <div className="container">
            <SectionHead
              eyebrow="Installation"
              title="Install for your stack."
              lead="The package is env-sync-cli on npm and PyPI. The installed command is env-sync."
            />

            <InstallTabs repoUrl={links.github} />

            <div className="install-manual">
              <div>
                <h3>Manual and CI usage</h3>
                <p>
                  Any runner or CI job can execute the same command. Without a
                  local install, use <code>npx env-sync-cli --yes</code>. After
                  an npm global install or <code>pip install</code>, use{" "}
                  <code>env-sync --yes</code>.
                </p>
              </div>
              <CodeBlock
                title="Non-interactive"
                code={`npx env-sync-cli --yes
# or, after npm install -g / pip install
env-sync --yes`}
              />
            </div>

            <p className="note">
              <strong>Note</strong> A bare <code>npx env-sync</code> may resolve
              an unrelated npm package. Before the local package is installed,
              use <code>npx env-sync-cli</code>.
            </p>
          </div>
        </section>

        <section className="section" id="resources">
          <div className="container">
            <SectionHead
              eyebrow="Links"
              title="Source, packages, and documentation."
              lead="Everything is distributed through npm, PyPI, and GitHub. No other endpoints are required."
            />

            <div className="link-list">
              {resources.map((resource) => (
                <a
                  className="link-row"
                  key={resource.label}
                  href={resource.href}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <span className="link-copy">
                    <span className="link-title">{resource.label}</span>
                    <span className="link-description">
                      {resource.description}
                    </span>
                  </span>
                  <ArrowUpRightIcon />
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="section section-bordered" id="faq">
          <div className="container faq-layout">
            <SectionHead
              eyebrow="FAQ"
              title="Questions."
              lead="Open an issue on GitHub if something is still unclear."
            />

            <div className="faq-list">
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
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-inner">
            <div className="footer-brand">
              <a className="brand" href="#top" aria-label="env-sync home">
                <span className="brand-mark">
                  <TerminalIcon />
                </span>
                <span className="brand-name">env-sync</span>
              </a>
              <p>
                A pre-commit hook for .env and .env.example. Names only, never
                values.
              </p>
            </div>

            <div className="footer-links">
              <div>
                <span>Project</span>
                <a
                  href={links.github}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  GitHub
                </a>
                <a
                  href={links.issues}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Issues
                </a>
                <a
                  href={links.license}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  License
                </a>
              </div>
              <div>
                <span>Packages</span>
                <a href={links.npm} target="_blank" rel="noreferrer noopener">
                  npm
                </a>
                <a href={links.pypi} target="_blank" rel="noreferrer noopener">
                  PyPI
                </a>
              </div>
              <div>
                <span>Documentation</span>
                <a href={links.docs} target="_blank" rel="noreferrer noopener">
                  README
                </a>
                <a
                  href={links.changelog}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Changelog
                </a>
                <a
                  href={links.examples}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Examples
                </a>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} env-sync contributors</span>
            <span>MIT License · Package env-sync-cli · Command env-sync</span>
          </div>
        </div>
      </footer>
    </>
  );
}

export default App;
