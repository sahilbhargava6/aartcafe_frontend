"use client";

import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// Shoppers don't have accounts: orders are placed from the bag and confirmed on WhatsApp. This
// page used to show a sign-up form that pretended to create an account; now it says so plainly.
export default function SignUp() {
  const button = (primary: boolean): React.CSSProperties => ({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "50px",
    borderRadius: "25px",
    border: primary ? "none" : "1.5px solid #D9A85C",
    backgroundColor: primary ? "#D9A85C" : "transparent",
    color: primary ? "#fff" : "#8C5E1B",
    fontSize: "16px",
    fontWeight: 600,
    letterSpacing: "0.5px",
    textDecoration: "none",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "#fff" }}>
      <Navbar />

      <main className="auth-main" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "60px 20px" }}>
        <div
          className="auth-card"
          style={{
            maxWidth: "480px",
            width: "100%",
            backgroundColor: "#FAF6F0",
            borderRadius: "20px",
            padding: "48px 40px",
            boxShadow: "0px 10px 30px rgba(0,0,0,0.06)",
            border: "1px solid #EBE5DB",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <h1 className="font-serif auth-title" style={{ fontSize: "32px", color: "#3F3B38", margin: 0, fontWeight: 400, textAlign: "center" }}>
            No account needed
          </h1>
          <p className="font-sans auth-intro" style={{ fontSize: "16px", color: "#6E6E6E", textAlign: "center", margin: "0 0 18px 0", lineHeight: "24px" }}>
            Choose your pieces, add them to your bag and send your order — we confirm everything with you on WhatsApp.
            You can check on an order any time with its order number and your phone number.
          </p>
          <Link href="/shop" className="font-sans" style={button(true)}>
            Start shopping
          </Link>
          <Link href="/track-order" className="font-sans" style={button(false)}>
            Track an order
          </Link>
        </div>
      </main>

      <Footer />

      <style jsx>{`
        @media (max-width: 768px) {
          .auth-title {
            font-size: 30px !important;
            line-height: 1.25 !important;
          }
        }
        @media (max-width: 600px) {
          .auth-main {
            padding: 32px 16px 48px !important;
          }
          .auth-card {
            padding: 32px 20px !important;
            border-radius: 16px !important;
          }
          .auth-intro {
            font-size: 15px !important;
            line-height: 23px !important;
          }
        }
      `}</style>
    </div>
  );
}
