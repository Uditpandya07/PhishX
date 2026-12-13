"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Navigation from "../../components/phyloc/Navigation";
import HeroSearch from "../../components/phyloc/HeroSearch";
import DashboardCharts from "../../components/phyloc/DashboardCharts";
import ResultsView from "../../components/phyloc/ResultsView";
import BulkView from "../../components/phyloc/BulkView";
import ApiView from "../../components/phyloc/ApiView";
import AdminView from "../../components/phyloc/AdminView";
import SettingsView from "../../components/phyloc/SettingsView";
import LegalPricingView from "../../components/phyloc/LegalPricingView";
import ThreatFeedView from "../../components/phyloc/ThreatFeedView";
import ExportView from "../../components/phyloc/ExportView";
import PhylocLogo from "../../components/phyloc/PhylocLogo";
import LiquidBackground from "../../components/phyloc/LiquidBackground";
import AuthModal from "../../components/AuthModal";
import { motion } from "framer-motion";
import { API_URL } from "../../config";
import "../../components/phyloc/phyloc.css";


axios.defaults.withCredentials = true;


export default function PhylocPage() {
  const [showSplash, setShowSplash] = useState(true);
  // PhishX uses httpOnly cookies, so we don't strictly need a local token,
  // but we can track session state based on whether API calls succeed.
  const [session, setSession] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState("dashboard");
  const [lookupEmail, setLookupEmail] = useState("");
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [toast, setToast] = useState("");
  const [profileName, setProfileName] = useState("");
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [freeEmailScansUsed, setFreeEmailScansUsed] = useState(0);

  useEffect(() => {
    const used = parseInt(localStorage.getItem("freeEmailScansUsed") || "0", 10);
    setFreeEmailScansUsed(Number.isNaN(used) ? 0 : used);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 2500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    // We should rely on the HttpOnly cookie by pinging /users/me, just like the main app does!
    axios.get(`${API_URL}/api/v1/users/me`)
      .then(userRes => {
        // User is authenticated!
        setSession(userRes.data);
        setProfileName(userRes.data.name || "PhishX User");
        
        // Now load their dashboard data
        return axios.get(`${API_URL}/api/v1/phyloc/dashboard`);
      })
      .then(dashboardRes => {
        setDashboard(dashboardRes.data);
        if (dashboardRes.data.latestLookup) {
          setLookupResult(dashboardRes.data.latestLookup);
        }
      })
      .catch(err => {
        // If /users/me fails, they are not authenticated.
        setSession(null);
        setDashboard(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);
    try {
      if (authMode === "login") {
        const formData = new URLSearchParams();
        formData.append("username", credentials.email);
        formData.append("password", credentials.password);

        const { data } = await axios.post(`${API_URL}/api/v1/auth/login`, formData, {
          headers: { "Content-Type": "application/x-www-form-urlencoded" }
        });
        localStorage.setItem("phishx_token", data.access_token);
        setSession(data.user);
        setProfileName(data.user.name);
        setToast("Signed in.");
        
        // Load dashboard after login
        const dashboardRes = await axios.get(`${API_URL}/api/v1/phyloc/dashboard`);
        setDashboard(dashboardRes.data);
      } else {
        const { data } = await axios.post(`${API_URL}/api/v1/auth/register`, {
          email: credentials.email,
          password: credentials.password,
          name: credentials.email.split("@")[0]
        });
        setToast("Account created. Please log in.");
        setAuthMode("login");
      }
    } catch (error) {
      setToast(error.response?.data?.detail || error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyze(e) {
    if (e) e.preventDefault();
    if (!lookupEmail) return;

    if (!session) {
      const used = parseInt(localStorage.getItem("freeEmailScansUsed") || "0", 10);
      if (used >= 1) {
        setToast("Free email scan limit reached. Please sign in or register to continue.");
        setIsAuthModalOpen(true);
        return;
      }
    }

    setLookupLoading(true);
    setLookupResult(null);
    try {
      const { data } = await axios.post(`${API_URL}/api/v1/phyloc/lookups`, { email: lookupEmail });
      setLookupResult(data.lookup);
      setActiveView("results");

      if (!session) {
        const used = parseInt(localStorage.getItem("freeEmailScansUsed") || "0", 10);
        const nextUsed = used + 1;
        localStorage.setItem("freeEmailScansUsed", nextUsed.toString());
        setFreeEmailScansUsed(nextUsed);
      }
      
      // Refresh dashboard background silently
      if (session) {
        axios.get(`${API_URL}/api/v1/phyloc/dashboard`)
          .then(res => setDashboard(res.data))
          .catch(() => {});
      }
        
    } catch (error) {
      setToast(error.response?.data?.detail || error.message);
    } finally {
      setLookupLoading(false);
    }
  }

  function handleSelectView(nextView) {
    const authRequiredViews = ["threat-feed", "bulk", "export", "admin"];
    if (!session && authRequiredViews.includes(nextView)) {
      setToast("Please sign in or register to access this feature.");
      setIsAuthModalOpen(true);
      return;
    }
    setActiveView(nextView);
  }

  function onSignOut() {
    axios.post(`${API_URL}/api/v1/auth/logout`).catch(() => {});
    localStorage.removeItem("phishx_token");
    setSession(null);
    setDashboard(null);
    setToast("Signed out.");
  }

  return (
    <>
      <LiquidBackground />
      {showSplash && (
        <div style={{
          position: 'fixed', inset: 0,
          backgroundColor: '#000000',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999
        }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          >
            <PhylocLogo size={100} showText={true} />
          </motion.div>
        </div>
      )}
      <div className="app-shell" style={{ padding: '20px', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navigation 
          profileName={profileName}
          activeView={activeView}
          setActiveView={handleSelectView}
          onSignOut={onSignOut}
          isAuthenticated={Boolean(session)}
          onOpenAuth={() => setIsAuthModalOpen(true)}
        />
        
        <main className="page-shell" style={{ flex: 1, marginTop: '20px' }}>
          {(activeView === "dashboard" || activeView === "results") && (
            <>
              <HeroSearch 
                lookupEmail={lookupEmail} 
                setLookupEmail={setLookupEmail} 
                handleAnalyze={handleAnalyze} 
                lookupLoading={lookupLoading} 
              />
              {!session && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  marginTop: '-12px',
                  marginBottom: '24px',
                  fontSize: '0.85rem',
                  color: 'var(--text-secondary)',
                  flexWrap: 'wrap'
                }}>
                  {freeEmailScansUsed < 1 ? (
                    <span>1 free guest email scan available — no sign-in required.</span>
                  ) : (
                    <>
                      <span>Free guest email scan used.</span>
                      <button
                        type="button"
                        onClick={() => setIsAuthModalOpen(true)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: '#38bdf8',
                          fontWeight: 600,
                          cursor: 'pointer',
                          textDecoration: 'underline'
                        }}
                      >
                        Sign in or register for unlimited scans
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {activeView === "dashboard" && dashboard && (
            <DashboardCharts dashboard={dashboard} />
          )}

          {activeView === "results" && (
            <ResultsView result={lookupResult} />
          )}

          {activeView === "threat-feed" && dashboard && (
            <ThreatFeedView dashboard={dashboard} />
          )}

          {activeView === "export" && dashboard && (
            <ExportView dashboard={dashboard} />
          )}

          {activeView === "bulk" && (
            <BulkView dashboard={dashboard} token={localStorage.getItem("phishx_token")} fetchJson={async (url, opts) => {
              const res = await axios(`${API_URL}${url}`, opts);
              return res.data;
            }} refreshDashboard={() => {
              axios.get(`${API_URL}/api/v1/phyloc/dashboard`)
                .then(res => setDashboard(res.data))
                .catch(() => {});
            }} />
          )}



          {activeView === "admin" && dashboard && (
            <AdminView dashboard={dashboard} />
          )}


          {(activeView === "legal" || activeView === "pricing") && (
            <LegalPricingView fetchJson={async (url, opts) => {
              const res = await axios(url, opts);
              return res.data;
            }} activeView={activeView} />
          )}
        </main>
        
        <footer className="site-footer">
          {/* Left Column */}
          <div className="footer-column" style={{ alignItems: 'flex-start', maxWidth: '300px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <PhylocLogo size={24} showText={true} />
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0, lineHeight: 1.6 }}>
              Email threat intelligence and verification by PhishX.
            </p>
          </div>
          
          {/* Center Column - Navigation */}
          <div className="footer-nav">
            <button className="footer-link" onClick={() => setActiveView('pricing')}>Pricing</button>
            <button className="footer-link" onClick={() => setActiveView('legal')}>Legal & Privacy</button>
          </div>
          
          {/* Right Column */}
          <div className="footer-column" style={{ alignItems: 'flex-end', textAlign: 'right' }}>
            <div className="footer-status">
              <div className="footer-status-dot" />
              All Systems Operational
            </div>
            <div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>© {new Date().getFullYear()} PhishX.</div>
            </div>
          </div>
        </footer>

        {toast && <div className="toast" style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 1000, background: '#1e293b', border: '1px solid rgba(56, 189, 248, 0.35)', padding: '12px 20px', borderRadius: '10px', color: '#fff', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>{toast}</div>}
      </div>

      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        initialMode="login" 
        onLoginSuccess={() => window.location.reload()} 
      />
    </>
  );
}
