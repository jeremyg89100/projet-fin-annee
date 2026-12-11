import { useState } from "react";
import { Link } from "react-router-dom";
import { getProducts } from "../../api/productApi";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { ProductCard } from "../../components/ui/ProductCard";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { productEditPath } from "../../routes/paths";
import type { ProductSort } from "../../types/product";
import { formatPrice } from "../../utils/format";
import "../../styles/pages/products.css";

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "", label: "Trier par :" },
  { value: "-new", label: "Plus récents" },
  { value: "new", label: "Plus anciens" },
  { value: "price", label: "Prix croissant" },
  { value: "-price", label: "Prix décroissant" },
  { value: "-likes", label: "Plus likés" },
  { value: "likes", label: "Moins likés" },
];

export function ProductsPage() {
  const { hasRole } = useCurrentUser();
  const canEdit = hasRole(["ADMIN", "EDITOR"]);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOrder, setSortOrder] = useState<ProductSort>("");

  const { data, error, isLoading } = useAsyncData(
    () => getProducts(currentPage, sortOrder),
    [currentPage, sortOrder],
  );

  const products = data?.products ?? [];

  function handleSortChange(nextSort: ProductSort) {
    setSortOrder(nextSort);
    setCurrentPage(1);
  }

  return (
    <main className="contenu-page">
      <PageHeader title="Produits" withGear />

      <div className="contenu">
        <section className="produits__catalogue">
          <div className="produits__tri">
            <label htmlFor="product-sort" className="sr-only">
              Trier les produits
            </label>
            <select
              id="product-sort"
              value={sortOrder}
              onChange={(event) =>
                handleSortChange(event.target.value as ProductSort)
              }
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="panneau rivete">
            <span className="rivets" aria-hidden="true" />

            {isLoading && (
              <p className="produits__message">Chargement des produits...</p>
            )}

            {error && (
              <p className="produits__erreur" role="alert">
                {error}
              </p>
            )}

            {!isLoading && !error && products.length === 0 && (
              <p className="produits__message">
                Aucun produit disponible pour le moment.
              </p>
            )}

            {!isLoading && !error && products.length > 0 && (
              <>
                <div className="grille-produits">
                  {products.map((product) => (
                    <div key={product.id} className="produit-item">
                      <ProductCard
                        id={product.id}
                        name={product.name}
                        price={formatPrice(product.price)}
                        imageUrl={product.imageUrl}
                        trend={product.trend}
                        likes={product.likes}
                      />
                      {canEdit && (
                        <Link
                          to={productEditPath(product.id)}
                          className="produit-item__editer"
                        >
                          Éditer
                        </Link>
                      )}
                    </div>
                  ))}
                </div>

                <Pagination
                  currentPage={currentPage}
                  totalPages={data?.totalPages ?? 1}
                  onPageChange={setCurrentPage}
                />
              </>
            )}

            <div className="produits__bas" />
          </div>
        </section>
      </div>
    </main>
  );
}
