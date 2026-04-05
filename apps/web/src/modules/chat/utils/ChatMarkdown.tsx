import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';

const remarkPlugins = [remarkGfm, remarkBreaks];

interface ChatMarkdownProps {
  content: string;
}

function splitByEmployeeCards(text: string): string[] {
  const cleaned = text.replace(/\*{1,2}\s*(👤)/g, '👤').replace(/(👤[^*\n]+)\*{1,2}/g, '$1');

  const bolded = cleaned.replace(
    /👤\s*([^\n—]+)(—[^\n]*)?/g,
    (_, name, rest) => `**👤 ${name.trim()}**${rest ?? ''}`
  );

  const parts = bolded.split(/\n*(?=\*\*👤)/);
  return parts.map(s => s.trim()).filter(Boolean);
}

export function ChatMarkdown({ content }: ChatMarkdownProps) {
  const blocks = splitByEmployeeCards(content);

  return (
    <div className="prose prose-sm max-w-none prose-p:my-4 prose-headings:my-3 prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5">
      {blocks.map((block, i) => (
        <div
          key={i}
          className={block.startsWith('👤') && i > 0 ? 'mt-4 pt-3 border-t border-gray-200' : ''}
        >
          <Markdown remarkPlugins={remarkPlugins}>{block}</Markdown>
        </div>
      ))}
    </div>
  );
}
