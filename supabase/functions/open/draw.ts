export type Card = [string, string, string];
export type Pack = {
  id: string;
  name: string;
  group: string;
  pocket: boolean;
  cards: Card[];
};
export function rank([, , r]: Card) {
  if (/^(Common|One Diamond|None|—)$/i.test(r)) return 0;
  if (/^(Uncommon|Two Diamond)$/i.test(r)) return 1;
  if (/^(Rare|Three Diamond|Promo|Holo Rare|Rare Holo)$/i.test(r)) return 2;
  if (/Crown|Secret|Hyper|Three Star|Special illustration/i.test(r)) return 4;
  return 3;
}
export function draw(
  pack: Pack,
  n: number,
  random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296,
) {
  if (![1, 10].includes(n) || !pack.cards.length) throw Error("Invalid pack");
  const size = pack.pocket ? 5 : 10;
  const bins = [0, 1, 2, 3, 4].map((i) =>
    pack.cards.filter((c) => rank(c) === i),
  );
  return Array.from({ length: n * size }, (_, i) => {
    const j = i % size,
      roll = random();
    const tier =
      j === size - 1
        ? roll < 0.02
          ? 4
          : roll < 0.23
            ? 3
            : 2
        : j >= size - 3
          ? 1
          : 0;
    const pool = bins[tier].length
      ? bins[tier]
      : bins
          .map((cards, k) => ({ cards, d: Math.abs(k - tier) }))
          .filter((b) => b.cards.length)
          .sort((a, b) => a.d - b.d)[0].cards;
    return pool[Math.floor(random() * pool.length)][0];
  });
}
