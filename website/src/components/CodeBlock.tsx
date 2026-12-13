import { CopyButton } from "./CopyButton";

type CodeBlockProps = {
  title?: string;
  code: string;
  hint?: string;
};

export function CodeBlock({ title, code, hint }: CodeBlockProps) {
  return (
    <div className="code-block">
      <div className="code-block-head">
        <span className="code-block-title">{title ?? "Terminal"}</span>
        <CopyButton text={code} />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
      {hint ? <p className="code-hint">{hint}</p> : null}
    </div>
  );
}
