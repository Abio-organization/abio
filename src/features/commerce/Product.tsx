import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib/api-client";
import { mapProduct } from "@/features/store/catalog";
import { ProductModal } from "@/features/store/components/ProductModal";
import { Loading, ErrorBox } from "./ui";
import { StorePage } from "@/features/store/components/StorePage";
export function ProductPage({
  slug,
  back = "/store",
}: {
  slug: string;
  back?: "/dashboard/store" | "/store" | "/";
}) {
  // The store has an existing /store/$slug route. Studio is the editor,
  // so it uses the catalogue instead of requesting a product named "studio".
  if (slug === "studio") return <StorePage detail={{ back, studio: true }} />;
  return <CatalogProduct slug={slug} back={back} />;
}

function CatalogProduct({
  slug,
  back,
}: {
  slug: string;
  back: "/dashboard/store" | "/store" | "/";
}) {
  const navigate = useNavigate();

  const query = useQuery({
    queryKey: ["store", "product", slug],
    queryFn: async ({ signal }) => {
      const { data } = await apiClient.get(
        "/astore/products/" + encodeURIComponent(slug),
        { signal },
      );
      return mapProduct(data.data);
    },
    retry: 1,
  });
  return (
    <StorePage
      detail={{
        back,
        product: query.data,
        render: (onAdded) =>
          query.isPending ? (
            <Loading />
          ) : query.isError ? (
            <ErrorBox
              message="This product is unavailable or could not be loaded."
              retry={() => void query.refetch()}
            />
          ) : (
            <ProductModal
              key={query.data.id}
              inline
              product={query.data}
              onAdded={onAdded}
              onClose={() => void navigate({ to: back })}
            />
          ),
      }}
    />
  );
}
