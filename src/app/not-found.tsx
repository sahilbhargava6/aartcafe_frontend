import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// Any address that isn't a page of the site: a friendly way back instead of a bare "404"
export default function NotFound() {
  const button = (primary: boolean) => ({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: "200px",
    height: "50px",
    padding: "0 24px",
    borderRadius: "25px",
    border: primary ? "none" : "1.5px solid #D9A85C",
    backgroundColor: primary ? "#D9A85C" : "transparent",
    color: primary ? "#fff" : "#8C5E1B",
    fontSize: "16px",
    fontWeight: 600,
    textDecoration: "none",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "#fff" }}>
      <Navbar />
      <main style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "60px 16px" }}>
        <div style={{ maxWidth: "520px", width: "100%", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" }}>
          <div className="font-serif" style={{ fontSize: "64px", color: "#D9A85C", lineHeight: 1 }}>404</div>
          <h1 className="font-serif" style={{ fontSize: "30px", color: "#3F3B38", margin: 0, fontWeight: 400 }}>
            We couldn&apos;t find that page
          </h1>
          <p className="font-sans" style={{ fontSize: "16px", color: "#6E6E6E", margin: 0, lineHeight: "24px" }}>
            The link may be old or mistyped. Everything we make is in the shop — or search for it with the magnifying glass above.
          </p>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center", marginTop: "8px" }}>
            <Link href="/shop" className="font-sans" style={button(true)}>
              Go to the shop
            </Link>
            <Link href="/" className="font-sans" style={button(false)}>
              Home page
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
