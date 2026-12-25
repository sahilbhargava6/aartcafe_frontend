"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [message, setMessage] = useState("");

  // Sent here because the dashboard login ran out
  useEffect(() => {
    const timer = setTimeout(() => {
      if (new URLSearchParams(window.location.search).get("expired")) setMessage("Your login has expired. Please sign in again.");
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setMessage("Please fill in all required fields.");
      return;
    }

    try {
      const res = await fetch("https://aartcafe-backend-production-rjudvs.laravel.cloud/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });

      const data = await res.json();

      if (res.ok && data.token) {
        localStorage.setItem("admin_token", data.token);
        localStorage.setItem("admin_user", JSON.stringify(data.user));
        localStorage.setItem("admin_login_time", Date.now().toString());
        setMessage("Successfully signed in! Redirecting to Dashboard...");
        setTimeout(() => {
          window.location.href = "/dashboard";
        }, 1000);
      } else {
        setMessage(
          res.status === 429
            ? "Too many attempts. Please wait a minute and try again."
            : data.errors?.email?.[0] === "The provided credentials do not match our records."
            ? "That email and password don't match. Please check them and try again."
            : data.errors?.email?.[0] || data.message || "Invalid email or password."
        );
      }
    } catch (err) {
      console.error("Sign in error:", err);
      setMessage("Connection error. Please try again.");
    }
  };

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
          }}
        >
          <h1 className="font-serif auth-title" style={{ fontSize: "32px", color: "#3F3B38", margin: "0 0 12px 0", fontWeight: 400, textAlign: "center" }}>
            Sign In
          </h1>
          <p className="font-sans auth-intro" style={{ fontSize: "16px", color: "#6E6E6E", textAlign: "center", margin: "0 0 32px 0", lineHeight: "24px" }}>
            For the Aartcafe team, to manage orders and products. Shopping doesn&apos;t need an account: browse the{" "}
            <Link href="/shop" style={{ color: "#D98A9C" }}>shop</Link> or{" "}
            <Link href="/track-order" style={{ color: "#D98A9C" }}>track your order</Link>.
          </p>

          {message && (
            <div
              style={{
                width: "100%",
                padding: "12px 16px",
                borderRadius: "10px",
                marginBottom: "20px",
                fontSize: "14px",
                textAlign: "center",
                backgroundColor: message.includes("Successfully") ? "rgba(143, 185, 168, 0.15)" : message.includes("developer") ? "#FFF8EE" : "rgba(224, 90, 71, 0.15)",
                color: message.includes("Successfully") ? "#4E8E76" : "#E05A47",
                border: message.includes("Successfully") ? "1px solid #8FB9A8" : "1px solid #E05A47",
              }}
            >
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <label className="font-sans" style={{ fontSize: "14px", color: "#3F3B38", fontWeight: 500 }}>
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                style={{
                  width: "100%",
                  height: "48px",
                  borderRadius: "10px",
                  border: "1.5px solid #D9A85C",
                  padding: "0 16px",
                  fontSize: "16px",
                  outline: "none",
                  backgroundColor: "#fff",
                  color: "#3F3B38",
                }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label className="font-sans" style={{ fontSize: "14px", color: "#3F3B38", fontWeight: 500 }}>
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setMessage("To reset the password, please contact your website developer.")}
                  className="auth-forgot"
                  style={{ fontSize: "13px", color: "#D98A9C", background: "none", border: "none", padding: 0, cursor: "pointer" }}
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={{
                  width: "100%",
                  height: "48px",
                  borderRadius: "10px",
                  border: "1.5px solid #D9A85C",
                  padding: "0 16px",
                  fontSize: "16px",
                  outline: "none",
                  backgroundColor: "#fff",
                  color: "#3F3B38",
                }}
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px", margin: "4px 0" }}>
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="auth-check"
                style={{ cursor: "pointer", accentColor: "#D9A85C", width: "16px", height: "16px" }}
              />
              <label htmlFor="remember" className="font-sans auth-check-label" style={{ fontSize: "14px", color: "#6E6E6E", cursor: "pointer" }}>
                Remember me on this device
              </label>
            </div>

            <button
              type="submit"
              className="font-sans"
              style={{
                width: "100%",
                height: "50px",
                borderRadius: "25px",
                border: "1.5px solid #D9A85C",
                backgroundColor: "transparent",
                color: "#D98A9C",
                fontSize: "16px",
                fontWeight: 600,
                letterSpacing: "1px",
                cursor: "pointer",
                transition: "all 0.3s ease",
                marginTop: "10px",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "rgba(217, 138, 156, 0.08)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
              }}
            >
              SIGN IN
            </button>
          </form>

          <div className="auth-switch" style={{ marginTop: "32px", textAlign: "center", fontSize: "15px", color: "#6E6E6E" }}>
            Placed an order?{" "}
            <Link href="/track-order" style={{ color: "#D9A85C", fontWeight: 600, textDecoration: "underline" }}>
              Track it here
            </Link>
          </div>
        </div>
      </main>

      <Footer />

      <style jsx>{`
        /* Touch screens: bigger tap areas for the small text links, without moving them */
        @media (max-width: 1024px) {
          .auth-forgot {
            padding: 10px 0 10px 12px;
            margin: -10px 0;
          }
          .auth-switch > :global(a) {
            display: inline-block;
            padding: 10px 2px;
            margin: -10px 0;
          }
          .auth-check-label {
            padding: 10px 0;
            margin: -10px 0;
          }
        }

        /* Undo the global h1 clamp, which inflates the title to 48px on tablets */
        @media (max-width: 768px) {
          .auth-title {
            font-size: 32px !important;
            line-height: 1.25 !important;
          }
        }

        /* Phones: tighter page and card padding so the form gets the width */
        @media (max-width: 600px) {
          .auth-main {
            padding: 32px 16px 48px !important;
          }
          .auth-card {
            padding: 32px 20px !important;
            border-radius: 16px !important;
          }
          .auth-title {
            font-size: 28px !important;
          }
          .auth-intro {
            font-size: 15px !important;
            line-height: 23px !important;
            margin-bottom: 24px !important;
          }
          .auth-check {
            width: 20px !important;
            height: 20px !important;
          }
          .auth-forgot {
            font-size: 14px !important;
          }
        }
      `}</style>
    </div>
  );
}
