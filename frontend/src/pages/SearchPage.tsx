import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { SearchProductItem } from '../types';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [items, setItems] = useState<SearchProductItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .searchProducts(initialQuery)
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setSearched(true);
      })
      .catch((err) => {
        if (!active) return;
        setItems([]);
        setSearched(true);
        setError(err instanceof Error ? err.message : 'Search failed. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialQuery]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSearchParams(query.trim() ? { q: query.trim() } : {});
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex gap-2"
      >
        <input
          type="text"
          placeholder="Search by product name, brand, or barcode..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium"
        >
          Search
        </button>
      </form>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
          Searching products...
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl border border-red-200 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : items.length === 0 ? (
        searched && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2">
            <p className="text-slate-700 font-medium">No matching products found in cache.</p>
            <p className="text-xs text-slate-500">
              Try scanning or entering the exact barcode on the Home page to query external
              providers.
            </p>
          </div>
        )
      ) : (
        <div className="grid gap-3">
          {items.map((item) => {
            const pack =
              item.packQuantity.value !== null
                ? `${item.packQuantity.value} ${item.packQuantity.unit ?? ''}`.trim()
                : null;
            return (
              <Link
                key={item.barcode}
                to={`/product/${encodeURIComponent(item.barcode)}`}
                state={{ prefetchedProduct: item }}
                className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 hover:border-teal-500 transition"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    loading="lazy"
                    className="h-14 w-14 rounded-lg object-contain border border-slate-100 bg-white"
                  />
                ) : (
                  <div className="h-14 w-14 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                    No img
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{item.name}</div>
                  <div className="text-xs text-slate-500">
                    {item.brand || 'Unknown brand'}
                    {pack ? ` • ${pack}` : ''} •{' '}
                    <span className="font-mono">{item.barcode}</span>
                  </div>
                </div>
                <span className="text-sm font-medium text-teal-700">View →</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
