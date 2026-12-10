import { cookies } from "next/headers";
import { ApiError, getFacets, getProducts, getSets, getStats } from "@/lib/api";
import { catalogHref, parseCatalogQuery, productHref } from "@/lib/catalog-query";
import { formatCount } from "@/lib/format";
import { getCurrentUser, getOwnedCounts } from "@/lib/session";
import {
  CardSet,
  CatalogFacets,
  CatalogQuery,
  CatalogStats,
  Paginated,
  Product,
} from "@/lib/types";
import { CatalogList } from "@/components/catalog-list";
import { Filters } from "@/components/filters";
import { LibraryLayout, LibraryViewToggle } from "@/components/library-view-toggle";
import { Pagination } from "@/components/pagination";
import { ProductCard } from "@/components/product-card";

export async function CatalogBrowser({
  searchParams,
  tcg = "one-piece",
  base = "/",
  title,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  tcg?: string;
  base?: string;
  title?: string;
}) {
  const query = parseCatalogQuery(await searchParams);

  const loaded = await loadCatalog(query, tcg);
  if (loaded.error) {
    return (
      <p className="rounded-2xl bg-white px-4 py-8 text-sm text-stone-700 ring-1 ring-rose-200">
        {loaded.error === "offline"
          ? "No se pudo conectar con la API en el puerto 3001. Arranca el backend y vuelve a cargar."
          : "La API no pudo devolver el catálogo."}
      </p>
    );
  }

  const { products, sets, stats, facets } = loaded;
  const returnTo = catalogHref(query, query.page, base);
  const user = await getCurrentUser();
  const owned = user
    ? await getOwnedCounts(products.data.map((product) => product.externalId))
    : null;
  const layout = await catalogLayout();
  const riftbound = tcg === "riftbound";
  const productBase = riftbound ? "/riftbound/cartas" : "/products";

  return (
    <div className="flex flex-col gap-4">
      {title ? (
        <div>
          <p className="text-sm text-stone-500">{title}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-950">Catálogo</h1>
        </div>
      ) : null}
      <p className="text-sm text-stone-600">
        {formatCount(stats.data.cards)} cartas · {formatCount(stats.data.sets)} {riftbound ? "colecciones" : "sets"}
      </p>
      <Filters
        sets={sets.data}
        facets={facets.data}
        query={query}
        tcg={tcg}
        catalogBase={base}
        productBase={productBase}
        searchPlaceholder={riftbound ? "Jinx, 030/298…" : "Luffy, OP03-070…"}
        colorLabelText={riftbound ? "Dominio" : "Color"}
        attributeLabelText={riftbound ? "Etiqueta" : "Atributo"}
        costLabelText={riftbound ? "Energía" : "Coste"}
        setLabelText={riftbound ? "Colección" : "Set"}
        setPlaceholder={riftbound ? "Todas las colecciones" : "Todos los sets"}
        editionSortLabel={riftbound ? "Colecciones" : "Ediciones"}
        colorSortLabel={riftbound ? "Dominios" : "Colores"}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-stone-700">
          {formatCount(products.total)} {products.total === 1 ? "carta" : "cartas"}
          {query.q ? ` para “${query.q}”` : ""}
        </p>
        <LibraryViewToggle view={layout} scope="catalog" />
      </div>
      {products.data.length === 0 ? (
        <p className="rounded-2xl bg-white px-4 py-10 text-center text-sm text-stone-600 ring-1 ring-stone-200">
          Ninguna carta coincide con estos filtros.
        </p>
      ) : layout === "list" ? (
        <CatalogList
          products={products.data}
          hrefFor={(product) => productHref(product.externalId, returnTo, productBase)}
          owned={owned}
          returnTo={returnTo}
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {products.data.map((product) => (
            <li key={product.externalId}>
              <ProductCard
                product={product}
                href={productHref(product.externalId, returnTo, productBase)}
                owned={owned ? (owned[String(product.externalId)] ?? 0) : undefined}
                returnTo={returnTo}
              />
            </li>
          ))}
        </ul>
      )}
      <Pagination
        page={products.page}
        total={products.total}
        limit={products.limit}
        hrefFor={(page) => catalogHref(query, page, base)}
      />
    </div>
  );
}

async function loadCatalog(query: CatalogQuery, tcg: string): Promise<
  | {
      error: null;
      products: Paginated<Product>;
      sets: { data: CardSet[]; total: number };
      stats: { data: CatalogStats };
      facets: { data: CatalogFacets };
    }
  | { error: "offline" | "failed" }
> {
  try {
    const [products, sets, stats, facets] = await Promise.all([
      getProducts(query, tcg),
      getSets(tcg),
      getStats(tcg),
      getFacets(tcg),
    ]);
    return { products, sets, stats, facets, error: null };
  } catch (error) {
    return {
      error: error instanceof ApiError && error.status === 0 ? "offline" : "failed",
    };
  }
}

async function catalogLayout(): Promise<LibraryLayout> {
  const jar = await cookies();
  return jar.get("tcglib_catalog_view")?.value === "list" ? "list" : "album";
}

export function CatalogSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="h-5 w-56 rounded bg-stone-200" />
      <div className="h-40 rounded-2xl bg-stone-200" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="aspect-[63/88] rounded-2xl bg-stone-200" />
        ))}
      </div>
    </div>
  );
}
