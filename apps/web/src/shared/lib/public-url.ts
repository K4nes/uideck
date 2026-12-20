export function getPublicCollectionUrlPrefix(username: string): string {
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_APP_URL ?? "");
  const host = origin.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return host ? `${host}/u/${username}/` : `/u/${username}/`;
}
