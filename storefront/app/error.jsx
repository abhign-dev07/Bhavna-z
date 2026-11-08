'use client';
export default function CatalogueError({reset}) {
  return <section className="section" role="alert"><h1>Unable to load this page</h1><p>Please try again in a moment.</p><button onClick={reset}>Try again</button></section>;
}
