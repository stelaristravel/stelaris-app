/** Opens a page from zero instead of through the router, so nothing of the current one stays in memory. */
export const loadPage = (path: string) => window.location.assign(path);
