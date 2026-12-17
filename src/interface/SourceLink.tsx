// The build supplies the URL. A local build with no repository configured hides the link.
declare const GITHUB_URL: string;

export function SourceLink() {
  if (!GITHUB_URL) return null;
  return (
    <footer>
      <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
        See source code on GitHub
      </a>
    </footer>
  );
}
