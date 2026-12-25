import type { MouseEvent, ReactNode } from 'react';
import { routeToSearch } from '../lib/routing';

interface ArticleLinkProps {
  slug: string;
  onOpenArticle: (slug: string) => void;
  className?: string;
  children: ReactNode;
}

/**
 * Article card link that keeps normal browser link behavior (new tab, copy URL)
 * while using history.pushState for unmodified clicks.
 */
export function ArticleLink({
  slug,
  onOpenArticle,
  className,
  children,
}: ArticleLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    onOpenArticle(slug);
  };

  return (
    <a
      href={routeToSearch({ view: 'article', slug })}
      onClick={handleClick}
      className={className}
    >
      {children}
    </a>
  );
}
