export function catalog(best: boolean, params: URLSearchParams) {
  const query = new URLSearchParams(params);
  const mode = query.get("mode");
  query.delete("mode");
  const offerTitle =
    !best && mode === "deals-of-the-day"
      ? "Deals of the Day"
      : !best && mode === "exclusive-offers"
        ? "Exclusive Offers"
        : "";
  for (const key of ["min", "max"])
    if (query.has(key))
      query.set(key, String(Math.round(Number(query.get(key)) * 100)));
  const endpoint = best
    ? mode === "popular"
      ? "products"
      : mode === "featured"
        ? "products/featured"
        : "products/best-sellers"
    : offerTitle
      ? "products/" + mode
      : "products";
  if (mode === "popular" && !query.has("sort")) query.set("sort", "popular");
  query.set("limit", "12");
  return { offerTitle, mode, query, key: endpoint + "?" + query };
}
