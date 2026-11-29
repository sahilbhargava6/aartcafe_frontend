"use client";

import React, { useState } from "react";

// Dashboard analytics: the period to report on. Quick choices (Today … This year), or a day, a
// month or any range picked on the calendar. Days are the shop's days (India time), as the server
// counts them.

export type Period = { key: string; range: "today" | "week" | "month" | "year" | "custom"; from?: string; to?: string };

// Dates as "YYYY-MM-DD"
const istToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const fromUtc = (d: Date) => d.toISOString().slice(0, 10);
const shiftDays = (day: string, days: number) => {
  const [y, m, d] = day.split("-").map(Number);
  return fromUtc(new Date(Date.UTC(y, m - 1, d + days)));
};
/** First and last day of a month ("YYYY-MM"); this month stops at today */
const monthPeriod = (month: string, key: string): Period => {
  const [y, m] = month.split("-").map(Number);
  const last = fromUtc(new Date(Date.UTC(y, m, 0)));
  const today = istToday();
  return { key, range: "custom", from: `${month}-01`, to: last > today ? today : last };
};

const QUICK: { key: string; label: string; period: () => Period }[] = [
  { key: "today", label: "Today", period: () => ({ key: "today", range: "today" }) },
  {
    key: "yesterday",
    label: "Yesterday",
    period: () => {
      const day = shiftDays(istToday(), -1);
      return { key: "yesterday", range: "custom", from: day, to: day };
    },
  },
  { key: "week", label: "This week", period: () => ({ key: "week", range: "week" }) },
  { key: "month", label: "This month", period: () => ({ key: "month", range: "month" }) },
  {
    key: "last-month",
    label: "Last month",
    period: () => {
      const firstOfThisMonth = `${istToday().slice(0, 7)}-01`;
      return monthPeriod(shiftDays(firstOfThisMonth, -1).slice(0, 7), "last-month");
    },
  },
  { key: "year", label: "This year", period: () => ({ key: "year", range: "year" }) },
];

/** Query string for the analytics endpoints */
export const periodQuery = (p: Period) => {
  const q = new URLSearchParams({ range: p.range });
  if (p.range === "custom" && p.from && p.to) {
    q.set("from", p.from);
    q.set("to", p.to);
  }
  return q.toString();
};

/** "2026-11-04" → "4 Nov 2026" */
export const formatDay = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

/** "Showing 1 Nov 2026 – 30 Nov 2026" from the days the server counted */
export function PeriodShown({ from, to }: { from?: string; to?: string }) {
  if (!from || !to) return null;
  return (
    <div className="font-sans" style={{ color: "#6E6E6E", fontSize: "14px" }}>
      Showing <b style={{ color: "#3F3B38" }}>{formatDay(from)}{from !== to ? ` – ${formatDay(to)}` : ""}</b>
    </div>
  );
}

type Picker = "day" | "pick-month" | "custom";

const chip = (active: boolean): React.CSSProperties => ({
  padding: "7px 14px",
  borderRadius: "20px",
  border: active ? "1px solid #8FB9A8" : "1px solid #D6E6DF",
  backgroundColor: active ? "#8FB9A8" : "#fff",
  color: active ? "#fff" : "#5E8F7B",
  fontSize: "14px",
  fontWeight: 500,
  cursor: "pointer",
  whiteSpace: "nowrap",
});
const field: React.CSSProperties = { height: "38px", borderRadius: "8px", border: "1px solid #8FB9A8", padding: "0 10px", fontSize: "15px", color: "#3F3B38", backgroundColor: "#fff" };

export default function DateRangePicker({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  // The calendar picker being shown (it applies once a date is chosen)
  const [open, setOpen] = useState<Picker | null>(["day", "pick-month", "custom"].includes(value.key) ? (value.key as Picker) : null);
  const [day, setDay] = useState(value.key === "day" ? value.from || "" : "");
  const [month, setMonth] = useState(value.key === "pick-month" ? (value.from || "").slice(0, 7) : "");
  const [from, setFrom] = useState(value.key === "custom" ? value.from || "" : "");
  const [to, setTo] = useState(value.key === "custom" ? value.to || "" : "");
  const today = istToday();
  const rangeOk = !!from && !!to && from <= to;

  const pickers: { key: Picker; label: string }[] = [
    { key: "day", label: "Pick a day" },
    { key: "pick-month", label: "Pick a month" },
    { key: "custom", label: "Custom range" },
  ];

  return (
    <div className="date-range-picker" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <div role="group" aria-label="Period" style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        {QUICK.map((q) => (
          <button
            key={q.key}
            type="button"
            aria-pressed={!open && value.key === q.key}
            style={chip(!open && value.key === q.key)}
            onClick={() => {
              setOpen(null);
              if (value.key !== q.key) onChange(q.period());
            }}
            className="font-sans"
          >
            {q.label}
          </button>
        ))}
        {pickers.map((p) => (
          <button
            key={p.key}
            type="button"
            aria-pressed={open === p.key}
            style={chip(open === p.key)}
            onClick={() => setOpen(p.key)}
            className="font-sans"
          >
            {p.label}
          </button>
        ))}
      </div>

      {open === "day" && (
        <label className="font-sans" style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", fontSize: "14px", color: "#6E6E6E" }}>
          Day
          <input
            type="date"
            aria-label="Day"
            value={day}
            max={today}
            onChange={(e) => {
              setDay(e.target.value);
              if (e.target.value) onChange({ key: "day", range: "custom", from: e.target.value, to: e.target.value });
            }}
            style={field}
          />
        </label>
      )}

      {open === "pick-month" && (
        <label className="font-sans" style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", fontSize: "14px", color: "#6E6E6E" }}>
          Month
          <input
            type="month"
            aria-label="Month"
            value={month}
            max={today.slice(0, 7)}
            onChange={(e) => {
              setMonth(e.target.value);
              if (/^\d{4}-\d{2}$/.test(e.target.value)) onChange(monthPeriod(e.target.value, "pick-month"));
            }}
            style={field}
          />
        </label>
      )}

      {open === "custom" && (
        <div className="font-sans" style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", fontSize: "14px", color: "#6E6E6E" }}>
          <input type="date" aria-label="From date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} style={field} />
          to
          <input type="date" aria-label="To date" value={to} max={today} onChange={(e) => setTo(e.target.value)} style={field} />
          <button
            type="button"
            disabled={!rangeOk}
            onClick={() => onChange({ key: "custom", range: "custom", from, to })}
            style={{ height: "38px", padding: "0 18px", borderRadius: "8px", border: "none", backgroundColor: "#8FB9A8", color: "#fff", fontWeight: 600, cursor: rangeOk ? "pointer" : "default", opacity: rangeOk ? 1 : 0.5 }}
          >
            Show
          </button>
          {from && to && from > to && <span style={{ color: "#E05A47" }}>The first date must be before the second.</span>}
        </div>
      )}
    </div>
  );
}
