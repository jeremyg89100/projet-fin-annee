import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getProducts } from '../../api/productApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { ProductCard } from '../../components/ui/ProductCard';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { useProductLikes } from '../../hooks/useProductLikes';
import { useUnauthorizedRedirect } from '../../hooks/useUnauthorizedRedirect';
import { productEditPath } from '../../routes/paths';
import type { ProductSummary } from '../../types/product';
import { formatPrice } from '../../utils/format';
import '../../styles/pages/products.css';

type SortOrder = '' | 'recent' | 'price-asc' | 'price-desc';

const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: '', label: 'Trier par :' },
  { value: 'recent', label: 'Plus récents' },
  { value: 'price-asc', label: 'Prix croissant' },
  { value: 'price-desc', label: 'Prix décroissant' },
];

function sortProducts(products: ProductSummary[], order: SortOrder): ProductSummary[] {
  if (order === 'price-asc') return [...products].sort((first, second) => first.price - second.price);
  if (order === 'price-desc') return [...products].sort((first, second) => second.price - first.price);
  return products;
}

export function ProductsPage() {
  const { hasRole } = useCurrentUser();
  const redirectIfUnauthorized = useUnauthorizedRedirect();
  const canEdit = hasRole(['ADMIN', 'EDITOR']);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOrder, setSortOrder] = useState<SortOrder>('');

  const {
    data: productPage,
    error: loadError,
    isLoading,
    setData: setProductPage,
  } = useAsyncData(() => getProducts(currentPage), [currentPage]);

  const { pendingProductId, likeError, toggleLike } = useProductLikes({
    setProductPage,
    onUnauthorized: redirectIfUnauthorized,
  });

  const products = sortProducts(productPage?.products ?? [], sortOrder);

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
              onChange={(event) => setSortOrder(event.target.value as SortOrder)}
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

            {isLoading && <p className="produits__message">Chargement des produits...</p>}

            {loadError && (
              <p className="produits__erreur" role="alert">
                {loadError}
              </p>
            )}

            {likeError && (
              <p className="produits__erreur" role="alert">
                {likeError}
              </p>
            )}

            {!isLoading && !loadError && products.length === 0 && (
              <p className="produits__message">Aucun produit disponible pour le moment.</p>
            )}

            {!isLoading && !loadError && products.length > 0 && (
              <>
                <div className="grille-produits">
                  {products.map((product) => (
                    <div key={product.id} className="produit-item">
                      <ProductCard
                        id={product.id}
                        name={product.name}
                        price={formatPrice(product.price)}
                        likes={String(product.likesCount ?? 0)}
                        liked={Boolean(product.liked)}
                        isLikePending={pendingProductId === product.id}
                        onToggleLike={() => toggleLike(product.id)}
                      />
                      {canEdit && (
                        <Link to={productEditPath(product.id)} className="produit-item__editer">
                          Éditer
                        </Link>
                      )}
                    </div>
                  ))}
                </div>

                <Pagination
                  currentPage={currentPage}
                  totalPages={productPage?.totalPages ?? 1}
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