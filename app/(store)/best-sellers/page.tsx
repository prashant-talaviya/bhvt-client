import {
  CatalogPage,
  catalogMetadata,
  type CatalogProps,
} from "@/components/catalog-page";
export function generateMetadata(props: CatalogProps) {
  return catalogMetadata(props, true);
}
export default function Page(props: CatalogProps) {
  return <CatalogPage props={props} best={true} />;
}
