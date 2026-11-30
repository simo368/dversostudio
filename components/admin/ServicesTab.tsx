"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { DEFAULT_SERVICES } from "@/lib/defaults";
import type { Service, ServiceInput } from "@/types/firebase";

interface ServicesTabProps {
  db: Firestore;
}

const emptyService = (order: number): ServiceInput => ({
  title: "",
  description: "",
  order,
});

export default function ServicesTab({ db }: ServicesTabProps) {
  const [items, setItems] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ServiceInput>(() => emptyService(1));
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "services"), orderBy("order", "asc"));
      const snap = await getDocs(q);
      const list: Service[] = snap.docs.map((d, idx) => {
        const data = d.data() as Partial<ServiceInput>;
        return {
          id: d.id,
          title: typeof data.title === "string" ? data.title : "",
          description: typeof data.description === "string" ? data.description : "",
          order: typeof data.order === "number" ? data.order : idx + 1,
        };
      });
      setItems(list);
      if (!editingId) setForm(emptyService(list.length + 1));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante il caricamento dei servizi.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setLoading(false);
    }
  }, [db, editingId]);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setNotice({ kind: "error", text: "Il titolo del servizio è obbligatorio." });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const payload: ServiceInput = {
        title: form.title.trim(),
        description: form.description.trim(),
        order: Number(form.order) || 1,
      };
      if (editingId) {
        await updateDoc(doc(db, "services", editingId), { ...payload });
        setNotice({ kind: "ok", text: "Servizio aggiornato." });
      } else {
        await addDoc(collection(db, "services"), payload);
        setNotice({ kind: "ok", text: "Servizio aggiunto." });
      }
      setEditingId(null);
      await loadServices();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante il salvataggio.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: Service) => {
    setSaving(true);
    setNotice(null);
    try {
      await deleteDoc(doc(db, "services", s.id));
      if (editingId === s.id) {
        setEditingId(null);
        setForm(emptyService(Math.max(1, items.length)));
      }
      setNotice({ kind: "ok", text: `"${s.title}" eliminato.` });
      await loadServices();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante l'eliminazione.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    setSaving(true);
    setNotice(null);
    try {
      const a = items[index];
      const b = items[target];
      const batch = writeBatch(db);
      batch.update(doc(db, "services", a.id), { order: b.order });
      batch.update(doc(db, "services", b.id), { order: a.order });
      await batch.commit();
      await loadServices();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante il riordino.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const seedDefaults = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const batch = writeBatch(db);
      DEFAULT_SERVICES.forEach((s) => {
        const refDoc = doc(collection(db, "services"));
        const { id: _ignored, ...rest } = s;
        void _ignored;
        batch.set(refDoc, rest);
      });
      await batch.commit();
      setNotice({ kind: "ok", text: "Servizi iniziali importati su Firestore." });
      await loadServices();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante l'importazione.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {notice && <div className={`admin-status ${notice.kind === "error" ? "is-error" : "is-ok"}`}>{notice.text}</div>}
      <div className="admin-grid">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Servizi ({items.length})</h2>
            {items.length === 0 && !loading && (
              <button type="button" className="admin-btn admin-btn-sm" onClick={seedDefaults} disabled={saving}>
                Importa dati iniziali
              </button>
            )}
          </div>

          {loading ? (
            <p className="admin-user">Caricamento servizi...</p>
          ) : items.length === 0 ? (
            <p className="admin-user">Nessun servizio in Firestore. Il sito pubblico mostra i 7 servizi di fallback.</p>
          ) : (
            <div className="admin-list">
              {items.map((s, idx) => (
                <article className="admin-item no-thumb" key={s.id}>
                  <span className="admin-order-badge">{String(s.order).padStart(2, "0")}</span>
                  <div className="admin-item-meta">
                    <h3>{s.title}</h3>
                    <p>{s.description}</p>
                  </div>
                  <div className="admin-item-actions">
                    <button type="button" className="admin-btn admin-btn-sm" onClick={() => handleMove(idx, -1)} disabled={saving || idx === 0} aria-label="Sposta su">↑</button>
                    <button type="button" className="admin-btn admin-btn-sm" onClick={() => handleMove(idx, 1)} disabled={saving || idx === items.length - 1} aria-label="Sposta giù">↓</button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-sm"
                      onClick={() => {
                        setEditingId(s.id);
                        setNotice(null);
                        setForm({ title: s.title, description: s.description, order: s.order });
                      }}
                      disabled={saving}
                    >
                      Modifica
                    </button>
                    <button type="button" className="admin-btn admin-btn-sm admin-btn-danger" onClick={() => handleDelete(s)} disabled={saving}>
                      Elimina
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>{editingId ? "Modifica servizio" : "Nuovo servizio"}</h2>
            {editingId && (
              <button
                type="button"
                className="admin-btn admin-btn-sm"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyService(items.length + 1));
                }}
              >
                Annulla
              </button>
            )}
          </div>

          <form className="admin-form" onSubmit={handleSubmit}>
            <div className="admin-field">
              <label htmlFor="s-title">Titolo *</label>
              <input id="s-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="admin-field">
              <label htmlFor="s-desc">Descrizione</label>
              <textarea id="s-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="admin-field">
              <label htmlFor="s-order">Ordine</label>
              <input id="s-order" type="number" min={1} value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
            </div>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
              {saving ? "Salvataggio..." : editingId ? "Aggiorna servizio" : "Aggiungi servizio"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
