export function markInteractive(element: HTMLElement | null) {
  if (!element) return;
  element.dataset.interactive = "true";
  return () => {
    delete element.dataset.interactive;
  };
}
