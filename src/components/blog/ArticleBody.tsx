interface ArticleBodyProps {
  html: string;
}

export function ArticleBody({ html }: ArticleBodyProps) {
  return (
    <div
      className="prose-paper"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
