// A full page load, so nothing rendered for the old signed-in state is kept.
export function loadPage(path: string) {
  window.location.replace(path);
}
