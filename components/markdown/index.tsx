import "./markdown.css";

// 轻量的Markdown渲染组件 - 不依赖重型库
export default function Markdown({ content }: { content: string }) {
  return (
    <div 
      className="markdown prose prose-slate max-w-none dark:prose-invert prose-headings:font-bold prose-a:text-blue-600"
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
}

