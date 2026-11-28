export function siteRoot() {
  return new URL(document.documentElement.dataset.root || './', location.href);
}
