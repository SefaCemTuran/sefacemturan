import type { MDXComponents } from 'mdx/types';
import Link from 'next/link';
import React from 'react';

// Helper to generate IDs from heading text
const generateId = (children: React.ReactNode): string => {
  if (typeof children === 'string') {
    return children
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  return '';
};

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    ...components,
    // Add anchor links to headings
    h2: ({ children, ...props }) => {
      const id = generateId(children);
      return (
        <h2 id={id} className="group relative" {...props}>
          {children}
          <a
            href={`#${id}`}
            className="absolute -left-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-amber-500 no-underline text-lg"
            aria-hidden="true"
          >
            #
          </a>
        </h2>
      );
    },
    h3: ({ children, ...props }) => {
      const id = generateId(children);
      return (
        <h3 id={id} className="group relative" {...props}>
          {children}
          <a
            href={`#${id}`}
            className="absolute -left-5 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-amber-500 no-underline text-base"
            aria-hidden="true"
          >
            #
          </a>
        </h3>
      );
    },
    a: ({ href, children, ...props }) => {
      if (href?.startsWith('/')) {
        return (
          <Link href={href} {...props}>
            {children}
          </Link>
        );
      }
      if (href?.startsWith('#')) {
        return (
          <a href={href} {...props}>
            {children}
          </a>
        );
      }
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
          {children}
        </a>
      );
    },
    blockquote: ({ children, ...props }) => (
      <blockquote className="my-6 border-l-4 border-[var(--amber)] bg-[var(--amber-light)] p-4 rounded-r-lg text-[var(--foreground)]" {...props}>
        {children}
      </blockquote>
    )
  };
}
