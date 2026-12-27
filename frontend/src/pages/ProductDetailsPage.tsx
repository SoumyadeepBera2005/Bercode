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

  const [showPriceForm, setShowPriceForm] = useState(false);
  const [priceType, setPriceType] = useState<'MRP' | 'SELLING'>('MRP');
  const [priceAmount, setPriceAmount] = useState('');
  const [seller, setSeller] = useState('');
  const [savingPrice, setSavingPrice] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [newCategory, setNewCategory] = useState('Grocery & Food');
  const [newPackVal, setNewPackVal] = useState('');
  const [newPackUnit, setNewPackUnit] = useState('g');
  const [newMrp, setNewMrp] = useState('');
  const [newManufacturer, setNewManufacturer] = useState('');
  const [savingNew, setSavingNew] = useState(false);
  const [newError, setNewError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (prefetched) {
      addRecentScan({
        barcode,
        name: prefetched.name,
        brand: prefetched.brand,
      });
      setLoading(false);
      setError(null);
      // Silently refresh from backend to load any stored local prices
      api
        .lookupBarcode(barcode)
        .then((res) => {
          if (active && res.found && res.product) {
            setData(res);
          }
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }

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
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="text-center space-y-2">
          <h1 className="text-xl font-bold text-slate-900">
            Product not found in connected databases
          </h1>
          <p className="text-sm text-slate-600">
            Scanned barcode: <span className="font-mono font-semibold">{barcode}</span>
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No connected public provider returned this item. You can save it to your database
            below so it appears on future scans.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newName.trim()) {
              setNewError('Product name is required.');
              return;
            }
            setSavingNew(true);
            setNewError(null);
            try {
              const created = await api.createProduct({
                barcode,
                name: newName.trim(),
                brand: newBrand.trim() || undefined,
                category: newCategory,
                packQuantityValue: newPackVal ? Number(newPackVal) : undefined,
                packQuantityUnit: newPackUnit.trim() || undefined,
                manufacturer: newManufacturer.trim() || undefined,
                mrp: newMrp ? Number(newMrp) : undefined,
                currency: 'INR',
              });
              setData(created);
              addRecentScan({
                barcode,
                name: created.product?.name || newName.trim(),
                brand: created.product?.brand || null,
              });
            } catch (err) {
              setNewError(err instanceof Error ? err.message : 'Failed to save product.');
            } finally {
              setSavingNew(false);
            }
          }}
          className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200"
        >
          <input
            required
            placeholder="Product Name *"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          />
          <input
            placeholder="Brand (optional)"
            value={newBrand}
            onChange={(e) => setNewBrand(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="Grocery & Food">Grocery & Food</option>
            <option value="Electronics & Accessories">Electronics & Accessories</option>
            <option value="Medicine & Healthcare">Medicine & Healthcare</option>
            <option value="Personal Care & Cosmetics">Personal Care & Cosmetics</option>
            <option value="Household & General">Household & General</option>
          </select>
          <input
            placeholder="Manufacturer (optional)"
            value={newManufacturer}
            onChange={(e) => setNewManufacturer(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          />
          <div className="flex gap-2">
            <input
              type="number"
              step="0.01"
              placeholder="Pack size (e.g. 500)"
              value={newPackVal}
              onChange={(e) => setNewPackVal(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />
            <input
              placeholder="Unit (g, ml, pcs)"
              value={newPackUnit}
              onChange={(e) => setNewPackUnit(e.target.value)}
              className="w-28 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />
          </div>
          <input
            type="number"
            step="0.01"
            placeholder="MRP in INR (optional)"
            value={newMrp}
            onChange={(e) => setNewMrp(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          />
          {newError && <p className="sm:col-span-2 text-xs text-red-600">{newError}</p>}
          <div className="sm:col-span-2 flex flex-wrap justify-between gap-3 pt-1">
            <div className="flex gap-2">
              <Link
                to="/scan"
                className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-medium bg-white"
              >
                Retry Scan
              </Link>
              <Link
                to="/search"
                className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-medium bg-white"
              >
                Search Products
              </Link>
            </div>
            <button
              type="submit"
              disabled={savingNew}
              className="px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
            >
              {savingNew ? 'Saving...' : 'Save Product to Database'}
            </button>
          </div>
        </form>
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

      <div className="border-t border-slate-100 pt-4 space-y-3">
        <button
          type="button"
          onClick={() => setShowPriceForm((v) => !v)}
          className="text-sm font-medium text-teal-700 hover:underline"
        >
          {showPriceForm ? 'Hide Price Form' : '+ Add / Update Observed Price'}
        </button>

        {showPriceForm && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const num = Number(priceAmount);
              if (!Number.isFinite(num) || num <= 0) {
                setPriceError('Please enter a valid positive price.');
                return;
              }
              setSavingPrice(true);
              setPriceError(null);
              try {
                const updated = await api.addProductPrice(data.barcode, {
                  priceType,
                  amount: num,
                  currency: 'INR',
                  seller: seller.trim() || undefined,
                });
                setData(updated);
                setPriceAmount('');
                setSeller('');
                setShowPriceForm(false);
              } catch (err) {
                setPriceError(err instanceof Error ? err.message : 'Failed to save price.');
              } finally {
                setSavingPrice(false);
              }
            }}
            className="grid sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-xl"
          >
            <select
              value={priceType}
              onChange={(e) => setPriceType(e.target.value as 'MRP' | 'SELLING')}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
            >
              <option value="MRP">MRP (INR)</option>
              <option value="SELLING">Selling Price (INR)</option>
            </select>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="Amount (e.g. 5)"
              value={priceAmount}
              onChange={(e) => setPriceAmount(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />
            <input
              type="text"
              placeholder="Shop / source (optional)"
              value={seller}
              onChange={(e) => setSeller(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />
            <button
              type="submit"
              disabled={savingPrice}
              className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium"
            >
              {savingPrice ? 'Saving...' : 'Save Price'}
            </button>
            {priceError && (
              <p className="sm:col-span-4 text-xs text-red-600">{priceError}</p>
            )}
          </form>
        )}
      </div>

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
