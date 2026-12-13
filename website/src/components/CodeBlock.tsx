import { CopyButton } from "./CopyButton";

type CodeBlockProps = {
  title: string;
  code: string;
};

export function CodeBlock({ title, code }: CodeBlockProps) {
  return (
    <div className="code-block">
      <div className="code-header">
        <span className="code-title">{title}</span>
        <CopyButton text={code} />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}
