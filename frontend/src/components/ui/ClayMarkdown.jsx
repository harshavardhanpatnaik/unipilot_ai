import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy, Check, Terminal } from 'lucide-react';

function CodeBlock({ language, children }) {
  const [copied, setCopied] = useState(false);
  const codeText = String(children).replace(/\n$/, '');

  const handleCopyCode = () => {
    navigator.clipboard.writeText(codeText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="clay-recessed-forest my-3 overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10 bg-white/5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-clay-sage uppercase tracking-wider">
          <Terminal className="w-3.5 h-3.5 text-clay-terracotta" />
          <span>{language || 'code'}</span>
        </span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-bold text-clay-ivory transition-colors"
          title="Copy Code"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-clay-sage" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy Code</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs font-mono text-clay-ivory leading-relaxed m-0">
        <code>{codeText}</code>
      </pre>
    </div>
  );
}

const markdownComponents = {
  h1: ({ children }) => (
    <h1 className="font-display text-lg sm:text-xl font-bold text-clay-forest mt-4 mb-2 first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="font-display text-base sm:text-lg font-bold text-clay-forest mt-4 mb-2 first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="font-display text-sm sm:text-base font-bold text-clay-forest mt-3.5 mb-1.5 first:mt-0">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="font-display text-sm font-bold text-clay-forest mt-3 mb-1 first:mt-0">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="text-clay-forest/90 leading-relaxed mb-2.5 last:mb-0">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-bold text-clay-forest">{children}</strong>
  ),
  em: ({ children }) => (
    <em className="italic text-clay-forest/85">{children}</em>
  ),
  ul: ({ children }) => (
    <ul className="list-disc pl-5 space-y-1.5 mb-3 text-clay-forest/90">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 space-y-1.5 mb-3 text-clay-forest/90">
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li className="leading-relaxed">{children}</li>
  ),
  hr: () => <hr className="border-clay-forest/15 my-3" />,
  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-clay-terracotta pl-3 italic text-clay-olive my-2.5">
      {children}
    </blockquote>
  ),
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto clay-recessed-ivory p-2 rounded-2xl">
      <table className="w-full text-left text-xs border-collapse">{children}</table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="border-b border-clay-forest/15 text-clay-forest font-bold">
      {children}
    </thead>
  ),
  th: ({ children }) => (
    <th className="px-3 py-2 font-bold text-clay-forest">{children}</th>
  ),
  td: ({ children }) => (
    <td className="px-3 py-2 border-t border-clay-forest/10 text-clay-forest/90">
      {children}
    </td>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="font-bold text-clay-terracotta hover:text-clay-terracottaDeep underline"
    >
      {children}
    </a>
  ),
  pre: ({ children }) => <>{children}</>,
  code: ({ inline, className, children, ...props }) => {
    const match = /language-(\w+)/.exec(className || '');
    const isBlock = !inline && (match || String(children).includes('\n'));
    if (isBlock) {
      return <CodeBlock language={match?.[1]}>{children}</CodeBlock>;
    }
    return (
      <code
        className="bg-clay-sage/30 text-clay-forest px-1.5 py-0.5 rounded-md font-mono text-xs sm:text-[13px]"
        {...props}
      >
        {children}
      </code>
    );
  },
};

/**
 * Rich Claymorphism Markdown & Code Block Renderer for AI Assistant responses.
 */
export function ClayMarkdown({ content }) {
  return (
    <div className="clay-markdown text-xs sm:text-sm">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {content || ''}
      </ReactMarkdown>
    </div>
  );
}

export default ClayMarkdown;
