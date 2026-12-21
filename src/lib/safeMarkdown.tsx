import React from 'react';

function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*\n]+?\*\*|\*[^*\n]+?\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      nodes.push(
        <em key={`${keyPrefix}-i-${idx}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      nodes.push(token);
    }
    idx += 1;
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function renderLinesWithBreaks(lines: string[], keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  lines.forEach((line, i) => {
    if (i > 0) {
      out.push(<br key={`${keyPrefix}-br-${i}`} />);
    }
    out.push(...renderInlineMarkdown(line, `${keyPrefix}-l-${i}`));
  });
  return out;
}

const BULLET_LINE_RE = /^\s*(?:[-*]|\u2022)\s+(.*)$/;

/**
 * Safely renders limited Markdown (bold, italics, bullet lists, paragraphs, line breaks)
 * strictly as React JSX text nodes without dangerouslySetInnerHTML, preventing XSS.
 */
export function renderSafeMarkdown(content: string): React.ReactNode {
  const normalized = String(content || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return null;

  const blocks = normalized.split(/\n{2,}/);

  return (
    <div className="space-y-2">
      {blocks.map((block, bIdx) => {
        const lines = block.split('\n');
        const allBullets = lines.every((l) => BULLET_LINE_RE.test(l));

        if (allBullets) {
          return (
            <ul key={`blk-${bIdx}`} className="list-disc pl-4 space-y-1">
              {lines.map((line, lIdx) => {
                const m = line.match(BULLET_LINE_RE);
                return (
                  <li key={`blk-${bIdx}-li-${lIdx}`}>
                    {renderInlineMarkdown(m ? m[1] : line, `blk-${bIdx}-li-${lIdx}`)}
                  </li>
                );
              })}
            </ul>
          );
        }

        // Mixed paragraph + bullet lines inside one block
        const elements: React.ReactNode[] = [];
        let paraBuffer: string[] = [];
        let listBuffer: string[] = [];
        let segIdx = 0;

        const flushPara = () => {
          if (paraBuffer.length === 0) return;
          elements.push(
            <p key={`blk-${bIdx}-p-${segIdx++}`}>
              {renderLinesWithBreaks(paraBuffer, `blk-${bIdx}-p-${segIdx}`)}
            </p>
          );
          paraBuffer = [];
        };

        const flushList = () => {
          if (listBuffer.length === 0) return;
          elements.push(
            <ul key={`blk-${bIdx}-ul-${segIdx++}`} className="list-disc pl-4 space-y-1">
              {listBuffer.map((item, iIdx) => (
                <li key={`blk-${bIdx}-ul-${segIdx}-li-${iIdx}`}>
                  {renderInlineMarkdown(item, `blk-${bIdx}-ul-${segIdx}-li-${iIdx}`)}
                </li>
              ))}
            </ul>
          );
          listBuffer = [];
        };

        for (const line of lines) {
          const bulletMatch = line.match(BULLET_LINE_RE);
          if (bulletMatch) {
            flushPara();
            listBuffer.push(bulletMatch[1]);
          } else {
            flushList();
            paraBuffer.push(line);
          }
        }
        flushPara();
        flushList();

        return (
          <React.Fragment key={`blk-${bIdx}`}>
            {elements}
          </React.Fragment>
        );
      })}
    </div>
  );
}
