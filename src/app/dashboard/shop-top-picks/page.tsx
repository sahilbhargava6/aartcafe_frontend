"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Search, X, Plus, GripVertical, ArrowUpToLine, ExternalLink, Check } from "lucide-react";
import { productsInCategory, categoryOptions } from "@/lib/categories";

// Shop Top Picks: the products shown first in the shop when it is sorted by "Featured" (the
// default), in the order chosen here. In a category, the picks from that category come first, in
// the same order. Choosing a category here shows just its picks, to arrange that category; moving
// them keeps the other picks where they are. Each product's place is saved as shop_position.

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
const moveItem = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

const box: React.CSSProperties = { border: "2px solid #8FB9A8", borderRadius: "15px", backgroundColor: "#fff", overflow: "hidden" };
const control: React.CSSProperties = { height: "42px", borderRadius: "10px", border: "1px solid #8FB9A8", padding: "0 14px", fontSize: "15px", outline: "none", backgroundColor: "#fff", color: "#3F3B38" };

// The place box on each pick: type a number and press Enter (or tap away) to move it there
function PlaceBox({ place, max, title, disabled, onMove }: { place: number; max: number; title: string; disabled: boolean; onMove: (index: number) => void }) {
  const [text, setText] = useState(String(place));
  const commit = () => {
    const n = parseInt(text, 10);
    if (n >= 1 && n !== place) onMove(Math.min(n, max) - 1);
    else setText(String(place));
  };
  return (
    <input
      type="number"
      inputMode="numeric"
      min={1}
      max={max}
      value={text}
      disabled={disabled}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
      onFocus={(e) => e.currentTarget.select()}
      aria-label={`Place of ${title}`}
      title="Type a place and press Enter"
      className="top-pick-place font-serif"
    />
  );
}

export default function ShopTopPicksDashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewCategory, setViewCategory] = useState("all");
  const listRef = useRef<HTMLOListElement>(null);
  // While dragging: the pick's place when picked up, where it would land, and the rows' middles
  const [drag, setDrag] = useState<{ from: number; to: number; mids: number[] } | null>(null);

  const fetchData = () =>
    Promise.all([
      // ?all=1 includes hidden products, so their places are kept when the order is saved
      fetch(`${API}/products?all=1`).then((res) => res.json()),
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

  // Every pick in the shop's order
  const allPicks = useMemo(
    () => products.filter((p) => position(p) !== null).sort((a, b) => position(a)! - position(b)! || a.title.localeCompare(b.title)),
    [products]
  );
  // The picks being arranged: all of them, or those in the chosen category (as that category shows them)
  const picks = useMemo(() => {
    if (viewCategory === "all") return allPicks;
    const inCategory = new Set(productsInCategory(allPicks, categories, viewCategory).map((p) => p.id));
    return allPicks.filter((p) => inCategory.has(p.id));
  }, [allPicks, categories, viewCategory]);
  const viewName = viewCategory === "all" ? null : categoryOptions(categories).find((c) => String(c.id) === viewCategory)?.label || null;
  const shopLink = viewCategory === "all" ? "/shop" : `/shop?category=${encodeURIComponent(categories.find((c) => String(c.id) === viewCategory)?.name || "")}`;

  // Products that can be added: not picked yet, in the chosen category, matching the search
  const choices = useMemo(() => {
    let result = products.filter((p) => position(p) === null && p.is_active !== false);
    if (viewCategory !== "all") result = productsInCategory(result, categories, viewCategory);
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter((p) => (p.title || "").toLowerCase().includes(q));
    }
    return result.sort((a, b) => a.title.localeCompare(b.title));
  }, [products, categories, searchQuery, viewCategory]);

  // Saves the whole order in one go (first = place 1). Shown straight away; put back if saving fails.
  const savePicks = async (orderedIds: number[]) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("admin_token") : null;
    const before = products;
    setProducts((prev) => prev.map((p) => {
      const i = orderedIds.indexOf(p.id);
      return { ...p, shop_position: i >= 0 ? i + 1 : null };
    }));
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const res = await fetch(`${API}/shop-top-picks`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ ids: orderedIds }),
      });
      if (res.status === 401) throw new Error("Your session has expired. Please sign in again.");
      if (!res.ok) throw new Error("Could not save the new order. Please try again.");
      setSaved(true);
    } catch (err) {
      setProducts(before);
      setError(err instanceof Error ? err.message : "Could not save the new order. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // Moves a pick within the list being shown. In a category, its picks swap places among
  // themselves and every other pick keeps its place.
  const move = (from: number, to: number) => {
    if (from === to) return;
    const reordered = moveItem(picks, from, to).map((p) => p.id);
    const shown = new Set(reordered);
    let k = 0;
    savePicks(allPicks.map((p) => (shown.has(p.id) ? reordered[k++] : p.id)));
  };
  const remove = (product: Product) => savePicks(allPicks.filter((p) => p.id !== product.id).map((p) => p.id));
  const add = (product: Product) => savePicks([...allPicks.map((p) => p.id), product.id]);

  // Drag by the ⠿ handle (mouse or finger)
  const startDrag = (e: React.PointerEvent<HTMLButtonElement>, index: number) => {
    if (saving) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>(".top-pick-row") || []);
    setDrag({ from: index, to: index, mids: rows.map((r) => { const b = r.getBoundingClientRect(); return b.top + b.height / 2; }) });
  };
  const moveDrag = (e: React.PointerEvent) => {
    if (!drag) return;
    const to = drag.mids.filter((mid, i) => i !== drag.from && mid < e.clientY).length;
    if (to !== drag.to) setDrag({ ...drag, to });
  };
  const endDrag = () => {
    if (!drag) return;
    const { from, to } = drag;
    setDrag(null);
    move(from, to);
  };
  const shownPicks = drag ? moveItem(picks, drag.from, drag.to) : picks;
  const draggedId = drag ? picks[drag.from]?.id : null;

  const thumb = (p: Product) =>
    p.image ? (
      <img src={p.image} alt="" className="top-pick-thumb" />
    ) : (
      <div className="top-pick-thumb" style={{ backgroundColor: "#F5EDE8" }} />
    );
  const categoryNames = (p: Product) =>
    (p.categories || []).map((c) => c.name).filter((n) => n.trim().toLowerCase() !== "all").join(", ") || "—";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
      <h1 className="font-serif" style={{ fontSize: "28px", color: "#3F3B38", margin: 0, fontWeight: 400 }}>
        SHOP TOP PICKS
      </h1>
      <p className="font-sans" style={{ color: "#6E6E6E", fontSize: "16px", margin: 0, lineHeight: 1.6 }}>
        The products shown <b>first in the shop</b> (sorted by &ldquo;Featured&rdquo;, which is how it opens), in this order.
        Choose a category to arrange just that category&apos;s top products.
      </p>

      {/* Which picks to arrange */}
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
        <label className="font-sans" style={{ color: "#3F3B38", fontWeight: 600, fontSize: "15px" }} htmlFor="top-picks-view">
          Arrange picks for
        </label>
        <select id="top-picks-view" value={viewCategory} onChange={(e) => setViewCategory(e.target.value)} style={{ ...control, minWidth: "240px", maxWidth: "100%" }}>
          <option value="all">The whole shop (all picks)</option>
          {categoryOptions(categories).map((c) => (
            <option key={c.id} value={String(c.id)}>{c.label}</option>
          ))}
        </select>
        <a href={shopLink} target="_blank" rel="noopener noreferrer" className="font-sans" style={{ color: "#D98A9C", fontSize: "14px", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "4px" }}>
          See it in the shop <ExternalLink size={14} />
        </a>
      </div>

      {error && <div style={{ color: "#E05A47", fontSize: "16px", fontWeight: 500 }} role="alert">{error}</div>}

      {/* The picks, in order */}
      <div style={box}>
        <div className="font-sans" style={{ padding: "14px 20px", backgroundColor: "#F9F6F0", borderBottom: "2px solid #8FB9A8", color: "#3F3B38", display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
          <span style={{ fontWeight: 600 }}>
            {viewName ? `Top picks in ${viewName}` : "Top picks in the whole shop"} ({picks.length})
          </span>
          <span style={{ fontSize: "14px", color: saving ? "#8E8882" : "#5E8F7B", display: "inline-flex", alignItems: "center", gap: "4px" }}>
            {saving ? "Saving…" : saved ? <><Check size={14} /> Saved</> : picks.length > 1 ? "Drag ⠿, type a place, or press Top" : ""}
          </span>
        </div>
        {loading ? (
          <div style={{ padding: "32px", textAlign: "center", color: "#8FB9A8" }}>Loading products...</div>
        ) : picks.length === 0 ? (
          <div style={{ padding: "32px", textAlign: "center", color: "#8E8882" }}>
            {viewName ? `No top picks in ${viewName} yet.` : "No top picks yet."} Add products from the list below; the first one you add shows first.
          </div>
        ) : (
          <ol ref={listRef} style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {shownPicks.map((p, i) => (
              <li key={p.id} className={`top-pick-row${draggedId === p.id ? " is-dragging" : ""}`}>
                <button
                  type="button"
                  className="top-pick-handle"
                  onPointerDown={(e) => startDrag(e, picks.findIndex((x) => x.id === p.id))}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={() => setDrag(null)}
                  aria-label={`Drag to move ${p.title}`}
                  title="Drag to move"
                  disabled={saving || picks.length < 2}
                >
                  <GripVertical size={18} />
                </button>
                <PlaceBox key={`${p.id}-${i}`} place={i + 1} max={picks.length} title={p.title} disabled={saving || !!drag} onMove={(to) => move(i, to)} />
                {thumb(p)}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="top-pick-title">{p.title}</div>
                  <div style={{ color: "#8E8882", fontSize: "13px" }}>{categoryNames(p)}{p.is_active === false ? " · hidden from the shop" : ""}</div>
                </div>
                <button type="button" className="top-pick-btn" disabled={saving || i === 0 || !!drag} onClick={() => move(i, 0)} aria-label={`Move ${p.title} to the top`} title="Move to the top">
                  <ArrowUpToLine size={16} />
                  <span className="top-pick-btn-label">Top</span>
                </button>
                <button type="button" className="top-pick-btn top-pick-remove" disabled={saving || !!drag} onClick={() => remove(p)} aria-label={`Remove ${p.title} from top picks`} title="Remove from top picks">
                  <X size={16} />
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Products to add */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <div className="font-sans" style={{ color: "#3F3B38", fontWeight: 600, fontSize: "15px" }}>
          Add a product{viewName ? ` from ${viewName}` : ""}
        </div>
        <div style={{ position: "relative" }}>
          <Search size={18} color="#BCAEA2" style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }} />
          <input
            type="text"
            placeholder="Find a product to add..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ ...control, width: "100%", paddingLeft: "38px" }}
          />
        </div>
      </div>

      <div style={box}>
        {loading ? null : choices.length === 0 ? (
          <div style={{ padding: "32px", textAlign: "center", color: "#8FB9A8" }}>No matching products.</div>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: "560px", overflowY: "auto" }}>
            {choices.map((p) => (
              <li key={p.id} className="top-pick-choice">
                {thumb(p)}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="top-pick-title">{p.title}</div>
                  <div style={{ color: "#8E8882", fontSize: "13px" }}>{categoryNames(p)}</div>
                </div>
                <button type="button" disabled={saving} onClick={() => add(p)} aria-label={`Add ${p.title} to top picks`} className="top-pick-add font-sans">
                  <Plus size={14} /> Add
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <style jsx>{`
        .top-pick-row,
        .top-pick-choice {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 20px;
          border-bottom: 1px solid #ebe5db;
          background: #fff;
        }
        .top-pick-row.is-dragging {
          background: #fff8ee;
          box-shadow: 0 6px 18px rgba(63, 59, 56, 0.15);
          position: relative;
          z-index: 1;
        }
        .top-pick-handle {
          width: 32px;
          height: 40px;
          flex-shrink: 0;
          border: none;
          background: none;
          color: #bcaea2;
          cursor: grab;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          touch-action: none;
        }
        .top-pick-handle:active {
          cursor: grabbing;
          color: #8c5e1b;
        }
        .top-pick-handle:disabled {
          opacity: 0.35;
          cursor: default;
        }
        .top-pick-row :global(.top-pick-place) {
          width: 52px;
          height: 38px;
          flex-shrink: 0;
          border: 1px solid #e2d7cc;
          border-radius: 8px;
          text-align: center;
          font-size: 19px;
          color: #8c5e1b;
          background: #fffdf9;
          -moz-appearance: textfield;
        }
        .top-pick-row :global(.top-pick-place::-webkit-inner-spin-button),
        .top-pick-row :global(.top-pick-place::-webkit-outer-spin-button) {
          -webkit-appearance: none;
          margin: 0;
        }
        .top-pick-row :global(.top-pick-thumb),
        .top-pick-choice :global(.top-pick-thumb) {
          width: 48px;
          height: 48px;
          object-fit: cover;
          border-radius: 8px;
          flex-shrink: 0;
        }
        .top-pick-title {
          color: #3f3b38;
          font-weight: 500;
        }
        .top-pick-btn {
          height: 38px;
          min-width: 38px;
          padding: 0 10px;
          border-radius: 8px;
          border: 1px solid #ebe5db;
          background: #fff;
          color: #3f3b38;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          font-size: 14px;
          cursor: pointer;
          flex-shrink: 0;
        }
        .top-pick-btn:disabled {
          opacity: 0.35;
          cursor: default;
        }
        .top-pick-remove {
          color: #e05a47;
        }
        .top-pick-add {
          border: 1px solid #d98a9c;
          color: #d98a9c;
          background: transparent;
          border-radius: 8px;
          padding: 8px 14px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
          flex-shrink: 0;
        }
        /* Phones: tighter rows; the Top button shows just its arrow */
        @media (max-width: 600px) {
          .top-pick-row,
          .top-pick-choice {
            padding: 10px;
            gap: 8px;
          }
          .top-pick-handle {
            width: 24px;
          }
          .top-pick-row :global(.top-pick-place) {
            width: 42px;
          }
          .top-pick-row :global(.top-pick-thumb) {
            width: 40px;
            height: 40px;
          }
          .top-pick-btn-label {
            display: none;
          }
          .top-pick-btn {
            padding: 0;
          }
        }
      `}</style>
    </div>
  );
}
