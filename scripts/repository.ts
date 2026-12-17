// Optional local override. GitHub Actions supplies the full owner/name automatically.
const repositoryName: string = "15-puzzle";

export function sourceUrl(githubRepository?: string, override = repositoryName) {
  const slug = override ? "Ultimater/" + override : githubRepository;
  if (!slug || !/^Ultimater\/[a-z0-9_.-]+$/i.test(slug)) return "";
  return "https://github.com/" + slug;
}
