import Image from "next/image";
import Link from "next/link";
import { OwnedCopies } from "@/components/owned-copies";
import { colorClass, splitColors, typeLabel } from "@/lib/format";
import { Product } from "@/lib/types";

export function CatalogList({
  products,
  hrefFor,
  owned,
  returnTo,
}: {
  products: Product[];
  hrefFor: (product: Product) => string;
  owned?: Record<string, number> | null;
  returnTo: string;
}) {
  return (
    <ul className="flex flex-col gap-3">
      {products.map((product) => {
        const href = hrefFor(product);
        const image = product.images[0]?.small ?? product.images[0]?.medium;
        const copies = owned ? (owned[String(product.externalId)] ?? 0) : undefined;
        return (
          <li
            key={product.externalId}
            className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-stone-200"
          >
            <Link href={href} className="relative block h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-stone-100">
              {image ? (
                <Image src={image} alt="" fill sizes="64px" className="object-contain" />
              ) : null}
            </Link>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold tracking-wide text-stone-500">
                {product.code ?? typeLabel(product.type)}
              </p>
              <Link href={href} className="mt-0.5 line-clamp-2 text-sm font-medium text-stone-950">
                {product.name}
              </Link>
              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                <span>{product.set.code ? `${product.set.code} · ${product.set.name}` : product.set.name}</span>
                {product.rarity ? <span>· {product.rarity}</span> : null}
                {splitColors(product.color).map((color) => (
                  <span
                    key={color}
                    title={color}
                    className={`size-2.5 rounded-full ${colorClass(color)}`}
                  />
                ))}
              </p>
            </div>
            {copies !== undefined ? (
              <OwnedCopies
                externalId={product.externalId}
                owned={copies}
                returnTo={returnTo}
                size="compact"
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
