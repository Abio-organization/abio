import { useNavigate, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib/api-client";
import { mapProduct } from "@/features/store/catalog";
import { ProductModal } from "@/features/store/components/ProductModal";
import { CommerceLayout, Loading, ErrorBox } from "./ui";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { Footer } from "@/features/landing";
import { ArrowLeft } from "lucide-react";
export function ProductPage({
  slug,
  back = "/store",
}: {
  slug: string;
  back?: "/dashboard/store" | "/store" | "/";
}) {
  const navigate = useNavigate();
  const authenticated = useAuthStore((s) => s.isAuthenticated);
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
    <>
      <CommerceLayout
        back={back}
        productDetail={authenticated}
        hideBrandHeader
      >
        <div className="mx-auto flex w-[95%] min-w-0 flex-1 flex-col md:w-[90%]">
          <header className="flex min-h-16 shrink-0 items-center justify-between gap-4 border-b border-[#331400]/10 py-3 dark:border-[#F5EEE4]/10">
            <Link
              to="/"
              aria-label="Abio home"
              className="group flex shrink-0 items-center gap-1.5"
            >
              <img
                src="/icons/A.bio.svg"
                alt=""
                width={32}
                height={32}
                className="transition-transform group-hover:scale-105"
              />
              <span className="text-2xl font-medium tracking-wide text-[#1a0800] dark:text-[#F5EEE4]">
                store
              </span>
            </Link>
            <Link
              to={back}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-[#331400]/20 px-3 text-sm font-semibold text-[#331400] transition-colors hover:bg-[#331400]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#331400] dark:border-[#F5EEE4]/20 dark:text-[#F5EEE4] dark:hover:bg-[#F5EEE4]/10 dark:focus-visible:outline-[#FED45C] sm:px-4"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              <span className="hidden sm:inline">Back to all products</span>
              <span className="sm:hidden">Back</span>
            </Link>
          </header>
          <nav
            aria-label="Breadcrumb"
            className="flex min-h-12 shrink-0 items-center gap-2 border-b border-[#331400]/10 text-sm dark:border-[#F5EEE4]/10"
          >
            <Link
              to={back}
              className="font-semibold text-[#331400] hover:underline dark:text-[#F5EEE4]"
            >
              All products
            </Link>
            <span
              aria-hidden="true"
              className="text-[#331400]/45 dark:text-[#F5EEE4]/45"
            >
              /
            </span>
            <span className="truncate text-[#331400]/65 dark:text-[#F5EEE4]/65">
              {query.data?.name ?? slug}
            </span>
          </nav>
          {query.isPending ? (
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
              onClose={() => void navigate({ to: back })}
            />
          )}
        </div>
      </CommerceLayout>
      {!authenticated && <Footer />}
    </>
  );
}
