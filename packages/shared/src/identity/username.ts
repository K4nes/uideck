const USERNAME_ADJECTIVES = [
  "quiet",
  "amber",
  "calm",
  "crisp",
  "gentle",
  "mellow",
  "silver",
  "spruce",
  "velvet",
  "warm",
  "cool",
  "clean",
  "bright",
  "still",
  "soft",
  "lunar",
  "solar",
  "misty",
  "golden",
  "coastal",
  "north",
  "olive",
  "cedar",
  "linen",
  "dusk",
  "dawn",
  "plum",
  "sage",
  "slate",
  "paper",
  "mossy",
  "pale",
  "brave",
  "plain",
  "humble",
  "brisk",
] as const;

const USERNAME_NOUNS = [
  "moss",
  "fern",
  "atlas",
  "harbor",
  "meadow",
  "studio",
  "frame",
  "beacon",
  "grove",
  "peak",
  "river",
  "stone",
  "cloud",
  "ember",
  "orchid",
  "willow",
  "canyon",
  "island",
  "garden",
  "bridge",
  "corner",
  "anchor",
  "lantern",
  "comet",
  "prairie",
  "summit",
  "tide",
  "violet",
  "canvas",
  "folio",
  "ridge",
  "trail",
] as const;

function clampRandom(random: () => number): number {
  const value = random();
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(value, 0), 0.999999999);
}

function pickOne<T>(items: readonly T[], fraction: number): T {
  const index = Math.min(items.length - 1, Math.floor(fraction * items.length));
  return items[index]!;
}

export function generateReadableUsername(
  random: () => number = Math.random,
): string {
  const adjective = pickOne(USERNAME_ADJECTIVES, clampRandom(random));
  const noun = pickOne(USERNAME_NOUNS, clampRandom(random));
  const number = 10 + Math.floor(clampRandom(random) * 90);
  return `${adjective}-${noun}-${number}`;
}
