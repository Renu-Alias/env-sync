import { useRef, useState, type KeyboardEvent } from "react";
import { CodeBlock } from "./CodeBlock";

type TabId = "node" | "python" | "lefthook";

const TABS: Array<{ id: TabId; label: string; meta: string }> = [
  { id: "node", label: "Node.js", meta: "Husky" },
  { id: "python", label: "Python", meta: "pre-commit" },
  { id: "lefthook", label: "Lefthook", meta: "any project" },
];

export function InstallTabs() {
  const [active, setActive] = useState<TabId>("node");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      return;
    }

    event.preventDefault();
    let nextIndex = index;

    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = TABS.length - 1;
    }

    setActive(TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="install-tabs">
      <div className="tab-list" role="tablist" aria-label="Installation method">
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`install-tab-${tab.id}`}
            aria-selected={active === tab.id}
            aria-controls={`install-panel-${tab.id}`}
            tabIndex={active === tab.id ? 0 : -1}
            className={`tab${active === tab.id ? " is-active" : ""}`}
            onClick={() => setActive(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            <span>{tab.label}</span>
            <small>{tab.meta}</small>
          </button>
        ))}
      </div>

      {active === "node" ? (
        <div
          className="tab-panel"
          role="tabpanel"
          id="install-panel-node"
          aria-labelledby="install-tab-node"
        >
          <CodeBlock
            title="1 · Install and initialize Husky"
            code={`npm install --save-dev husky env-sync-cli
npx husky init`}
          />
          <CodeBlock title="2 · .husky/pre-commit" code="npx env-sync" />
          <p className="tab-note">
            The npm package is <code>env-sync-cli</code>; the command it
            installs is <code>env-sync</code>. Commit once and the hook takes
            over.
          </p>
        </div>
      ) : null}

      {active === "python" ? (
        <div
          className="tab-panel"
          role="tabpanel"
          id="install-panel-python"
          aria-labelledby="install-tab-python"
        >
          <CodeBlock
            title="1 · .pre-commit-config.yaml"
            code={`repos:
  - repo: https://github.com/Renu-Alias/env-sync
    rev: v1.2.1
    hooks:
      - id: env-sync`}
          />
          <CodeBlock title="2 · Activate the hook" code="pre-commit install" />
          <p className="tab-note">
            The hook installs env-sync from the pinned GitHub revision. Run{" "}
            <code>pip install env-sync-cli</code> only if you also want the CLI
            available directly.
          </p>
        </div>
      ) : null}

      {active === "lefthook" ? (
        <div
          className="tab-panel"
          role="tabpanel"
          id="install-panel-lefthook"
          aria-labelledby="install-tab-lefthook"
        >
          <CodeBlock
            title="1 · Install Lefthook and env-sync"
            code={`npm install --save-dev lefthook env-sync-cli
npx lefthook install`}
          />
          <CodeBlock
            title="2 · lefthook.yml"
            code={`pre-commit:
  commands:
    env-sync:
      run: npx env-sync --yes`}
          />
          <p className="tab-note">
            Hook runners execute without a terminal, so pass <code>--yes</code>{" "}
            to apply the fix non-interactively.
          </p>
        </div>
      ) : null}
    </div>
  );
}
