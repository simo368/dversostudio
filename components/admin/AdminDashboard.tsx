"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import { getFirebaseAuth, getFirebaseDb, getFirebaseStorage, getMissingFirebaseKeys, isFirebaseConfigured } from "@/lib/firebase";
import ProjectsTab from "@/components/admin/ProjectsTab";
import ServicesTab from "@/components/admin/ServicesTab";
import ContentTab from "@/components/admin/ContentTab";

type Tab = "projects" | "services" | "content";

export default function AdminDashboard() {
  const [configured] = useState<boolean>(() => isFirebaseConfigured());
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState<boolean>(configured);
  const [tab, setTab] = useState<Tab>("projects");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) return;
    const auth = getFirebaseAuth();
    if (!auth) {
      setChecking(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setChecking(false);
    });
    return () => unsub();
  }, [configured]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const auth = getFirebaseAuth();
    if (!auth) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Credenziali non valide.";
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    const auth = getFirebaseAuth();
    if (auth) await signOut(auth);
  };

  if (!configured) {
    const missing = getMissingFirebaseKeys();
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-box">
          <h1>Firebase non configurato</h1>
          <p>
            Imposta le variabili <code>NEXT_PUBLIC_FIREBASE_*</code> in <code>.env.local</code> (o nelle variabili di
            build di Vercel / GitHub Actions) seguendo <code>docs/admin.md</code>. Il sito pubblico continua comunque a
            funzionare con i dati di fallback.
          </p>
          <p>
            Variabili mancanti nella build attuale: <code>{missing.join(", ")}</code>
          </p>
          <Link href="/" className="admin-btn">
            ← Torna al sito
          </Link>
        </div>
      </div>
    );
  }

  if (checking) {
    return (
      <div className="admin-login-wrap">
        <p className="admin-user">Verifica sessione in corso...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-box">
          <h1>DVERSO Admin</h1>
          <p>Accedi con le credenziali Firebase Auth per gestire progetti, servizi e testi del sito.</p>
          {authError && <div className="admin-status is-error">{authError}</div>}
          <form className="admin-form" onSubmit={handleLogin}>
            <div className="admin-field">
              <label htmlFor="admin-email">Email</label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="admin-field">
              <label htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={authLoading}>
              {authLoading ? "Accesso..." : "Accedi"}
            </button>
            <Link href="/" className="admin-btn">
              ← Torna al sito
            </Link>
          </form>
        </div>
      </div>
    );
  }

  const db = getFirebaseDb();
  const storage = getFirebaseStorage();

  return (
    <div>
      <header className="admin-header">
        <div className="admin-brand">
          <h1>DVERSO STUDIO</h1>
          <span>Admin</span>
        </div>
        <div className="admin-header-actions">
          <span className="admin-user">{user.email}</span>
          <Link href="/" className="admin-btn">
            ← Torna al sito
          </Link>
          <button type="button" className="admin-btn" onClick={handleLogout}>
            Esci
          </button>
        </div>
      </header>

      <nav className="admin-tabs" aria-label="Sezioni Admin">
        <button type="button" className={`admin-tab${tab === "projects" ? " is-active" : ""}`} onClick={() => setTab("projects")}>
          Progetti
        </button>
        <button type="button" className={`admin-tab${tab === "services" ? " is-active" : ""}`} onClick={() => setTab("services")}>
          Servizi
        </button>
        <button type="button" className={`admin-tab${tab === "content" ? " is-active" : ""}`} onClick={() => setTab("content")}>
          Testi principali
        </button>
      </nav>

      {db ? (
        <>
          {tab === "projects" && <ProjectsTab db={db} storage={storage} />}
          {tab === "services" && <ServicesTab db={db} />}
          {tab === "content" && <ContentTab db={db} storage={storage} />}
        </>
      ) : (
        <div className="admin-status is-error">Impossibile inizializzare Firestore.</div>
      )}
    </div>
  );
}
