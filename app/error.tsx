"use client";
export default function ErrorPage({reset}: {reset: () => void}) {
  return <div className="empty"><h1>Framewave couldn’t load this page</h1><p>Try again in a moment.</p><button className="button primary" onClick={reset}>Try again</button></div>;
}
