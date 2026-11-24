"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Search, ArrowUp, ArrowDown, X, Plus } from "lucide-react";
import { productsInCategory, categoryOptions } from "@/lib/categories";

// Shop Top Picks: the products shown first in the shop when it is sorted by "Featured" (the
// default), in the order chosen here. In a category, the picks from that category come first.
// Each product's place is saved as shop_position (1 = first); products not picked have none.

const API = "https://aartcafe-backend-production-rjudvs.laravel.cloud/api";

type Product = {
  id: number;
  title: string;
  image?: string | null;
  is_active?: boolean;
  shop_position?: number | null;
  category_id?: number | null;
  categories?: { id: number; name: string }[];
};
type Category = { id: number; name: string; parent_ids?: number[]; parent_id?: number | null };

const position = (p: Product) => (Number(p.shop_position) > 0 ? Number(p.shop_position) : null);

const box: React.CSSProperties = { border: "2px solid #8FB9A8", borderRadius: "15px", backgroundColor: "#fff", overflow: "hidden" };
const smallBtn: React.CSSProperties = {
  width: "36px", height: "36px", borderRadius: "8px", border: "1px solid #EBE5DB", backgroundColor: "#fff",
  color: "#3F3B38", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0,
};

export default function ShopTopPicksDashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");

  const fetchData = () =>
    Promise.all([
      fetch(`${API}/products`).then((res) => res.json()),
      fetch(`${API}/categories`).then((res) => res.json()).catch(() => []),
    ])
      .then(([prodData, catData]) => {
        setProducts(Array.isArray(prodData) ? prodData : []);
        setCategories(Array.isArray(catData) ? catData : []);
      })
      .catch(() => setError("Could not load products from the server."))
      .finally(() => setLoading(false));

  useEffect(() => {
    fetchData();
  }, []);

  // The picks in their order (ties, which shouldn't happen, by name)
  const picks = useMemo(
    () => products.filter((p) => position(p) !== null).sort((a, b) => position(a)! - position(b)! || a.title.localeCompare(b.title)),
    [products]
  );

  // Products that can be added: not picked yet, matching the search and category
  const choices = useMemo(() => {
    let result = products.filter((p) => position(p) === null);
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter((p) => (p.title || "").toLowerCase().includes(q));
    }
    if (filterCategory !== "all") result = productsInCategory(result, categories, filterCategory);
    return result.sort((a, b) => a.title.localeCompare(b.title));
  }, [products, categories, searchQuery, filterCategory]);

  // Saves the picks as 1, 2, 3… in this order (only the products whose place changed), and
  // takes a removed product off the list
  const savePicks = async (ordered: Product[], removed?: Product) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("admin_token") : null;
    const changes: { product: Product; shop_position: number | null }[] = ordered
      .map((product, i) => ({ product, shop_position: i + 1 }))
      .filter(({ product, shop_position }) => position(product) !== shop_position);
    if (removed) changes.push({ product: removed, shop_position: null });
    if (changes.length === 0) return;

    setSaving(true);
    setError("");
    // Show the new order straight away
    setProducts((prev) => prev.map((p) => {
      const change = changes.find((c) => c.product.id === p.id);
      return change ? { ...p, shop_position: change.shop_position } : p;
    }));
    try {
      for (const { product, shop_position } of changes) {
        const res = await fetch(`${API}/products/${product.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ shop_position }),
        });
        if (!res.ok) throw new Error(`Could not save "${product.title}". Please try again.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      await fetchData();
      setSaving(false);
    }
  };

  const move = (index: number, step: -1 | 1) => {
    const next = [...picks];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    savePicks(next);
  };
  const remove = (product: Product) => savePicks(picks.filter((p) => p.id !== product.id), product);
  const add = (product: Product) => savePicks([...picks, product]);

  const thumb = (p: Product) =>
    p.image ? (
      <img src={p.image} alt="" style={{ width: "48px", height: "48px", objectFit: "cover", borderRadius: "8px", flexShrink: 0 }} />
    ) : (
      <div style={{ width: "48px", height: "48px", backgroundColor: "#F5EDE8", borderRadius: "8px", flexShrink: 0 }} />
    );
  const categoryNames = (p: Product) =>
    (p.categories || []).map((c) => c.name).filter((n) => n.trim().toLowerCase() !== "all").join(", ") || "—";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", opacity: saving ? 0.75 : 1, transition: "opacity 0.2s" }}>
      <h1 className="font-serif" style={{ fontSize: "28px", color: "#3F3B38", margin: 0, fontWeight: 400 }}>
        SHOP TOP PICKS
      </h1>
      <p className="font-sans" style={{ color: "#6E6E6E", fontSize: "16px", margin: 0, lineHeight: 1.6 }}>
        Choose the products shown <b>first in the shop</b> (when it is sorted by &ldquo;Featured&rdquo;, which is how it opens), in this order.
        In a category, the picks from that category come first. Every other product follows as before.
      </p>

      {error && <div style={{ color: "#E05A47", fontSize: "16px", fontWeight: 500 }}>{error}</div>}

      {/* The picks, in order */}
      <div style={box}>
        <div style={{ padding: "16px 24px", backgroundColor: "#F9F6F0", borderBottom: "2px solid #8FB9A8", color: "#3F3B38", fontWeight: 500 }}>
          Your top picks ({picks.length}){saving ? " — saving…" : ""}
        </div>
        {loading ? (
          <div style={{ padding: "32px", textAlign: "center", color: "#8FB9A8" }}>Loading products...</div>
        ) : picks.length === 0 ? (
          <div style={{ padding: "32px", textAlign: "center", color: "#8E8882" }}>
            No top picks yet. Add products from the list below; the first one you add shows first.
          </div>
        ) : (
          <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {picks.map((p, i) => (
              <li key={p.id} className="top-pick-row" style={{ display: "flex", alignItems: "center", gap: "14px", padding: "12px 24px", borderBottom: "1px solid #EBE5DB" }}>
                <span className="font-serif top-pick-number" style={{ width: "32px", fontSize: "22px", color: "#D9A85C", flexShrink: 0 }}>{i + 1}</span>
                {thumb(p)}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: "#3F3B38", fontWeight: 500 }}>{p.title}</div>
                  <div style={{ color: "#8E8882", fontSize: "13px" }}>{categoryNames(p)}{p.is_active === false ? " · hidden from the shop" : ""}</div>
                </div>
                <button type="button" style={{ ...smallBtn, opacity: i === 0 ? 0.35 : 1 }} disabled={saving || i === 0} onClick={() => move(i, -1)} aria-label={`Move ${p.title} up`} title="Move up">
                  <ArrowUp size={16} />
                </button>
                <button type="button" style={{ ...smallBtn, opacity: i === picks.length - 1 ? 0.35 : 1 }} disabled={saving || i === picks.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${p.title} down`} title="Move down">
                  <ArrowDown size={16} />
                </button>
                <button type="button" style={{ ...smallBtn, color: "#E05A47" }} disabled={saving} onClick={() => remove(p)} aria-label={`Remove ${p.title} from top picks`} title="Remove from top picks">
                  <X size={16} />
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Products to add */}
      <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ position: "relative", flex: 1, minWidth: "220px" }}>
          <Search size={18} color="#BCAEA2" style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }} />
          <input
            type="text"
            placeholder="Find a product to add..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: "100%", height: "42px", borderRadius: "10px", border: "1px solid #8FB9A8", paddingLeft: "38px", paddingRight: "12px", fontSize: "15px", outline: "none" }}
          />
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          style={{ height: "42px", borderRadius: "10px", border: "1px solid #8FB9A8", padding: "0 14px", fontSize: "15px", outline: "none", backgroundColor: "#fff", color: "#3F3B38" }}
        >
          <option value="all">All Categories</option>
          {categoryOptions(categories).map((c) => (
            <option key={c.id} value={String(c.id)}>{c.label}</option>
          ))}
        </select>
      </div>

      <div style={box}>
        {loading ? null : choices.length === 0 ? (
          <div style={{ padding: "32px", textAlign: "center", color: "#8FB9A8" }}>No matching products.</div>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: "560px", overflowY: "auto" }}>
            {choices.map((p) => (
              <li key={p.id} className="top-pick-choice" style={{ display: "flex", alignItems: "center", gap: "14px", padding: "10px 24px", borderBottom: "1px solid #EBE5DB" }}>
                {thumb(p)}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: "#3F3B38", fontWeight: 500 }}>{p.title}</div>
                  <div style={{ color: "#8E8882", fontSize: "13px" }}>{categoryNames(p)}</div>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => add(p)}
                  aria-label={`Add ${p.title} to top picks`}
                  style={{ border: "1px solid #D98A9C", color: "#D98A9C", backgroundColor: "transparent", borderRadius: "8px", padding: "8px 14px", fontSize: "14px", fontWeight: 500, cursor: saving ? "default" : "pointer", display: "inline-flex", alignItems: "center", gap: "6px", whiteSpace: "nowrap" }}
                >
                  <Plus size={14} /> Add
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Phones: tighter rows so product names have room */}
      <style jsx>{`
        @media (max-width: 600px) {
          .top-pick-row,
          .top-pick-choice {
            padding: 10px 12px !important;
            gap: 8px !important;
          }
          .top-pick-number {
            width: 18px !important;
            font-size: 18px !important;
          }
        }
      `}</style>
    </div>
  );
}
