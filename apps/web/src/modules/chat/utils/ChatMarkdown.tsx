import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';

const remarkPlugins = [remarkGfm, remarkBreaks];

interface ChatMarkdownProps {
  content: string;
}

export function ChatMarkdown({ content }: ChatMarkdownProps) {
  return (
    <div className="prose prose-sm max-w-none prose-p:my-4 prose-headings:my-3 prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5">
      <Markdown remarkPlugins={remarkPlugins}>{content}</Markdown>
    </div>
  );
}
