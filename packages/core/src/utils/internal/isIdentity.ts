/** What two rows can be told apart by. An id that is an object is another one every time. */
export const isIdentity = (id: unknown) => {
  if (typeof id === "string") {
    return id !== "";
  }

  return typeof id === "number" || typeof id === "bigint";
};
