import React, { useState } from 'react';

export default function FormattedMessage({ text }) {
  if (!text) return null;

  // Split text by code blocks (```)
  const parts = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className="message-content-wrapper">
      {parts.map((part, index) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          // Parse language and content
          const codeBlock = part.slice(3, -3);
          const firstNewLine = codeBlock.indexOf('\n');
          let language = 'text';
          let code = codeBlock;

          if (firstNewLine !== -1) {
            language = codeBlock.substring(0, firstNewLine).trim() || 'text';
            code = codeBlock.substring(firstNewLine + 1);
          }

          // Clean up final newline if present in code
          if (code.endsWith('\n')) {
            code = code.slice(0, -1);
          }

          return <CodeBlock key={index} language={language} code={code} />;
        } else {
          return <TextBlock key={index} text={part} />;
        }
      })}
    </div>
  );
}

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block-container">
      <div className="code-block-header">
        <span className="code-block-lang">{language}</span>
        <button className="code-block-copy-btn" onClick={handleCopy}>
          {copied ? 'Copied!' : 'Copy code'}
        </button>
      </div>
      <pre className="code-block-pre">
        <code className="code-block-code">{code}</code>
      </pre>
    </div>
  );
}

function TextBlock({ text }) {
  const lines = text.split('\n');
  const renderedElements = [];
  let currentList = [];
  let currentListType = null; // 'ul' or 'ol'

  const commitList = () => {
    if (currentList.length > 0) {
      const listKey = `list-${renderedElements.length}`;
      renderedElements.push(
        currentListType === 'ul' ? (
          <ul key={listKey} className="message-list-ul">{currentList}</ul>
        ) : (
          <ol key={listKey} className="message-list-ol">{currentList}</ol>
        )
      );
      currentList = [];
      currentListType = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for bullet lists
    const bulletMatch = line.match(/^\s*[-*+]\s+(.*)/);
    // Check for numbered lists
    const numberMatch = line.match(/^\s*\d+\.\s+(.*)/);

    if (bulletMatch) {
      if (currentListType !== 'ul' && currentList.length > 0) {
        commitList();
      }
      currentListType = 'ul';
      currentList.push(
        <li key={`li-${i}`} className="message-list-item">{parseInlineStyles(bulletMatch[1])}</li>
      );
    } else if (numberMatch) {
      if (currentListType !== 'ol' && currentList.length > 0) {
        commitList();
      }
      currentListType = 'ol';
      currentList.push(
        <li key={`li-${i}`} className="message-list-item">{parseInlineStyles(numberMatch[1])}</li>
      );
    } else {
      commitList();
      if (line.trim() === '') {
        renderedElements.push(<div key={`br-${i}`} className="paragraph-spacer" />);
      } else {
        renderedElements.push(
          <p key={`p-${i}`} className="message-paragraph">
            {parseInlineStyles(line)}
          </p>
        );
      }
    }
  }
  commitList();

  return <>{renderedElements}</>;
}

function parseInlineStyles(text) {
  if (!text) return '';
  // Parses inline code `code` and bold **bold**
  const parts = text.split(/(`[^`\n]+`)/g);

  return parts.map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={index} className="inline-code">
          {part.slice(1, -1)}
        </code>
      );
    } else {
      const subParts = part.split(/(\*\*[^*\n]+\*\*)/g);
      return subParts.map((subPart, subIndex) => {
        if (subPart.startsWith('**') && subPart.endsWith('**')) {
          return (
            <strong key={`${index}-${subIndex}`} className="bold-text">
              {subPart.slice(2, -2)}
            </strong>
          );
        }
        return subPart;
      });
    }
  });
}
