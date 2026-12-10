import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CopySelectionButton } from "@/components/copy-selection-button";
import { Filters } from "@/components/filters";
import { LibraryAlbum } from "@/components/library-album";
import { LibraryList } from "@/components/library-list";
import { LibraryLayout, LibraryViewToggle } from "@/components/library-view-toggle";
import { Pagination } from "@/components/pagination";
import { activeFilterCount, libraryHref, parseCatalogQuery } from "@/lib/catalog-query";
import { collectionLabel, formatCount } from "@/lib/format";
import { gameProfile, GameSlug } from "@/lib/games";
import { getCurrentUser, getLibrary, getOwnedCounts } from "@/lib/session";
import { LibraryList as LibraryName } from "@/lib/types";

export async function CollectionView({
  list,
  searchParams,
  game = "one-piece",
}: {
  list: LibraryName;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  game?: GameSlug;
}) {
  const profile = gameProfile(game);
  const query = parseCatalogQuery(await searchParams);
  const returnTo = libraryHref(list, query, query.page, profile.base);
  const user = await getCurrentUser();
  if (!user) redirect(`/entrar?return=${encodeURIComponent(returnTo)}`);

  let library: Awaited<ReturnType<typeof getLibrary>>;
  try {
    library = await getLibrary(list, query, profile.slug);
  } catch {
    return (
      <p className="rounded-2xl bg-white px-4 py-8 text-sm text-stone-700 ring-1 ring-rose-200">
        No se pudo cargar tu lista. Comprueba que la API sigue en marcha.
      </p>
    );
  }
  if (!library) redirect(`/entrar?return=${encodeURIComponent(returnTo)}`);

  const ownedById =
    list === "wanted"
      ? await getOwnedCounts(library.data.map((entry) => entry.product.externalId))
      : null;
  const summary = library.counts[list];
  const title = list === "owned" ? "Biblioteca" : "Deseados";
  const layout = list === "owned" ? await libraryLayout() : "list";
  const filtered = activeFilterCount(query) > 0;
  const hasCards = summary.cards > 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-stone-500">{profile.name}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-950">
            {title}
          </h1>
        </div>
        {list === "owned" && hasCards ? <LibraryViewToggle view={layout} /> : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-700">{collectionLabel(summary.cards, summary.copies)}</p>
        {library.total > 0 ? (
          <CopySelectionButton list={list} tcg={profile.slug} query={query} />
        ) : null}
      </div>
      {list === "owned" && library.counts.trades.copies > 0 ? (
        <p className="text-sm text-stone-500">
          {formatCount(Math.max(0, summary.copies - library.counts.trades.copies))} reservadas y{" "}
          {formatCount(library.counts.trades.copies)} en intercambio. El total las incluye.
        </p>
      ) : null}
      <Filters
        sets={library.sets}
        facets={library.facets}
        query={query}
        list={list}
        libraryBase={profile.base}
        tcg={profile.slug}
        catalogBase={profile.base || "/"}
        productBase={profile.productBase}
        searchPlaceholder={profile.searchPlaceholder}
        colorLabelText={profile.colorLabelText}
        attributeLabelText={profile.attributeLabelText}
        costLabelText={profile.costLabelText}
        setLabelText={profile.setLabelText}
        setPlaceholder={profile.setPlaceholder}
        editionSortLabel={profile.editionSortLabel}
        colorSortLabel={profile.colorSortLabel}
      />
      {filtered ? (
        <p className="text-sm text-stone-700">
          {collectionLabel(library.total, library.copies)}
          {query.q ? ` para “${query.q}”` : ""}
        </p>
      ) : null}
      {library.data.length === 0 ? (
        filtered ? (
          <p className="rounded-2xl bg-white px-4 py-10 text-center text-sm text-stone-600 ring-1 ring-stone-200">
            Ninguna carta coincide con estos filtros.
          </p>
        ) : (
          <LibraryList
            entries={library.data}
            list={list}
            returnTo={returnTo}
            catalogHref={profile.base || "/"}
            productBase={profile.productBase}
            ownedById={ownedById ?? undefined}
          />
        )
      ) : layout === "album" ? (
        <LibraryAlbum
          entries={library.data}
          returnTo={returnTo}
          productBase={profile.productBase}
          editable
        />
      ) : (
        <LibraryList
          entries={library.data}
          list={list}
          returnTo={returnTo}
          catalogHref={profile.base || "/"}
          productBase={profile.productBase}
          ownedById={ownedById ?? undefined}
        />
      )}
      {library.total > library.limit ? (
        <Pagination
          page={library.page}
          total={library.total}
          limit={library.limit}
          hrefFor={(page) => libraryHref(list, query, page, profile.base)}
          label={`Paginación de ${title.toLowerCase()}`}
        />
      ) : null}
    </div>
  );
}

async function libraryLayout(): Promise<LibraryLayout> {
  const jar = await cookies();
  return jar.get("tcglib_library_view")?.value === "album" ? "album" : "list";
}
