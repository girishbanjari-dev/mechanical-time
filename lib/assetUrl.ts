/** Prefix for files in /public when the site is hosted below a domain's root. */
export const assetUrl = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
