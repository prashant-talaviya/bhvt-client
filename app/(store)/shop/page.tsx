import {
  CatalogPage,
  catalogMetadata,
  type CatalogProps,
} from "@/components/catalog-page";
export function generateMetadata(props: CatalogProps) {
  return catalogMetadata(props, false);
}
export default function Page(props: CatalogProps) {
  return <CatalogPage props={props} best={false} />;
}
