export const rotate = <Item>(some: Item[], by: number) => {
  const start = by % Math.max(1, some.length);

  return [...some.slice(start), ...some.slice(0, start)];
};
