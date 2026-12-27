import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, ApiError } from '../services/api';
import { addRecentScan } from '../services/history';
import { Product, ProductLookupResponse } from '../types';

export function ProductDetailsPage() {
  const { barcode = '' } = useParams<{ barcode: string }>();
  const location = useLocation();
  const prefetched = (location.state as { prefetchedProduct?: Product } | null)
    ?.prefetchedProduct;

  const [data, setData] = useState<ProductLookupResponse | null>(() =>
    prefetched
      ? {
          barcode,
          found: true,
          product: prefetched,
          missingFields: [],
        }
      : null
  );
  const [loading, setLoading] = useState(!prefetched);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefetched) {
      addRecentScan({
        barcode,
        name: prefetched.name,
        brand: prefetched.brand,
      });
      setLoading(false);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    setData(null);

    api
      .lookupBarcode(barcode)
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res.found && res.product) {
          addRecentScan({
            barcode: res.barcode,
            name: res.product.name,
            brand: res.product.brand,
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Unable to reach backend server. Please check your connection.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [barcode, prefetched]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-600">
        Looking up barcode <span className="font-mono font-semibold">{barcode}</span>...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 space-y-4">
        <h1 className="text-lg font-bold text-red-700">Lookup Error</h1>
        <p className="text-sm text-slate-700">{error}</p>
        <div className="flex gap-3">
          <Link
            to="/scan"
            className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium"
          >
            Scan Again
          </Link>
          <Link
            to="/"
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  if (!data || !data.found || !data.product) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-center">
        <h1 className="text-xl font-bold text-slate-900">
          Product not found in connected databases
        </h1>
        <p className="text-sm text-slate-600">
          Scanned barcode: <span className="font-mono font-semibold">{barcode}</span>
        </p>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          No connected product-data provider returned a record for this barcode. No product
          details have been fabricated.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            to="/scan"
            className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium"
          >
            Retry Scan
          </Link>
          <Link
            to="/search"
            className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-medium"
          >
            Search Products
          </Link>
        </div>
      </div>
    );
  }

  const p = data.product;
  const packLabel =
    p.packQuantity?.value != null
      ? `${p.packQuantity.value} ${p.packQuantity.unit ?? ''}`.trim()
      : 'Not available';
  const ingredients = Array.isArray(p.ingredients) ? p.ingredients : [];
  const allergens = Array.isArray(p.allergens) ? p.allergens : [];
  const missingFields = Array.isArray(data.missingFields) ? data.missingFields : [];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row gap-5 items-start">
        {p.imageUrl ? (
          <img
            src={p.imageUrl}
            alt={p.name}
            loading="lazy"
            className="w-32 h-32 rounded-xl object-contain border border-slate-200 bg-white"
          />
        ) : (
          <div className="w-32 h-32 rounded-xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">
            No image
          </div>
        )}
        <div className="flex-1 space-y-1.5">
          <h1 className="text-2xl font-bold text-slate-900">{p.name}</h1>
          <p className="text-sm text-slate-600">{p.brand || 'Brand not available'}</p>
          {p.category && (
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 text-xs font-medium">
              {p.category}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 bg-slate-50 rounded-xl p-4">
        <Info label="Barcode / GTIN" value={data.barcode} mono />
        <Info label="Pack Quantity" value={packLabel} />
        <Info
          label="MRP"
          value={
            typeof p.mrp === 'number'
              ? `${p.currency || 'INR'} ${p.mrp.toFixed(2)}`
              : 'Price unavailable'
          }
        />
        <Info
          label="Selling Price"
          value={
            typeof p.sellingPrice === 'number'
              ? `${p.currency || 'INR'} ${p.sellingPrice.toFixed(2)}`
              : 'Price unavailable'
          }
        />
        <Info label="Inventory Stock" value="Not available from barcode lookup" />
        <Info label="Manufacturer" value={p.manufacturer || 'Not available'} />
        <Info label="Country of Origin" value={p.countryOfOrigin || 'Not available'} />
        <Info label="Data Source" value={p.source} />
        <Info
          label="Last Updated"
          value={p.lastUpdated ? new Date(p.lastUpdated).toLocaleString() : 'Not available'}
        />
      </div>

      {p.description && (
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Description</h2>
          <p className="text-sm text-slate-700 mt-1">{p.description}</p>
        </div>
      )}

      {ingredients.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Ingredients</h2>
          <p className="text-sm text-slate-700 mt-1">{ingredients.join(', ')}</p>
        </div>
      )}

      {allergens.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Allergens</h2>
          <p className="text-sm text-amber-800 mt-1">{allergens.join(', ')}</p>
        </div>
      )}

      {missingFields.length > 0 && (
        <div className="text-xs text-slate-500 border-t border-slate-100 pt-3">
          Unavailable fields from provider: {missingFields.join(', ')}
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Link
          to="/scan"
          className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium"
        >
          Scan Another Product
        </Link>
        <Link
          to="/"
          className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-medium"
        >
          Home
        </Link>
      </div>
    </div>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`text-sm font-medium text-slate-900 ${mono ? 'font-mono' : ''}`}>
        {value}
      </div>
    </div>
  );
}
