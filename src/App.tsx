import React, { useEffect, useMemo, useState } from "react";

// =====================================================================
// KONFIGURASI — ganti URL ini dengan URL Web App hasil deploy Apps Script
// (lihat backend/Code.gs). Contoh:
// https://script.google.com/macros/s/AKfycbxxxxxxxxxxxxxxxxxxxx/exec
// =====================================================================
const WEB_APP_URL =
  "https://script.google.com/macros/s/AKfycbywpo47fG8MPO3CANDHtwAQD2r1rPF3lX6Uiv53THmDKkaGOjKurQZm3dHXuVHEOX534Q/exec";

// Ganti nama kunci ini untuk kegiatan baru agar peserta bisa mengisi lagi
const STORAGE_KEY = "penilaian-daeng-travel";

function sudahPernahMengisi(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

// Daftar kriteria penilaian — silakan ubah sesuai kebutuhan tour/travel Anda
const KRITERIA: {
  key: keyof SkorKriteria;
  label: string;
  deskripsi: string;
}[] = [
  {
    key: "tourLeader",
    label: "Tour Leader",
    deskripsi: "Pelayanan Tour Leader selama perjalanan",
  },
  {
    key: "tourGuide",
    label: "Tour Guide",
    deskripsi: "Pelayanan Tour Guide selama perjalanan",
  },
  {
    key: "makanan",
    label: "Makanan",
    deskripsi: "Kualitas rasa terhadap makanan selama perjalanan",
  },
  {
    key: "hotel",
    label: "Hotel",
    deskripsi: "Kepuasan terhadap kenyamanan & pelayanan hotel/penginapan",
  },
  {
    key: "transportasi",
    label: "Transportasi",
    deskripsi: "Kenyamanan & ketepatan armada transportasi selama perjalanan",
  },
  {
    key: "destinasiWisata",
    label: "Destinasi Wisata",
    deskripsi:
      "Kepuasan terhadap keseluruhan Destinasi Wisata yang dikunjungi selama perjalanan",
  },
];

interface SkorKriteria {
  tourLeader: number;
  tourGuide: number;
  makanan: number;
  hotel: number;
  transportasi: number;
  destinasiWisata: number;
}

interface FormState {
  namaPeserta: string;
  skor: SkorKriteria;
  catatan: string;
  tanggalKeberangkatan: string;
}

const initialSkor: SkorKriteria = {
  tourLeader: 0,
  tourGuide: 0,
  makanan: 0,
  hotel: 0,
  transportasi: 0,
  destinasiWisata: 0,
};

const initialForm: FormState = {
  namaPeserta: "",
  skor: initialSkor,
  catatan: "",
  tanggalKeberangkatan: "",
};

type Status = "idle" | "loading" | "success" | "error";

export default function App() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [sudahIsi, setSudahIsi] = useState(sudahPernahMengisi);

  const rataRata = useMemo(() => {
    const nilai: number[] = KRITERIA.map((k) => form.skor[k.key]);
    const terisi = nilai.filter((n: number) => n > 0);
    if (terisi.length === 0) return 0;
    const total = terisi.reduce((a: number, b: number) => a + b, 0);
    return Math.round((total / terisi.length) * 100) / 100;
  }, [form.skor]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateSkor(key: keyof SkorKriteria, value: number) {
    setForm((prev) => ({ ...prev, skor: { ...prev.skor, [key]: value } }));
  }

  function validate(): string | null {
    if (!form.tanggalKeberangkatan) return "Tanggal keberangkatan wajib diisi";
    const belumDinilai = KRITERIA.find((k) => form.skor[k.key] === 0);
    if (belumDinilai)
      return `Kriteria "${belumDinilai.label}" belum diberi nilai`;
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validate();
    if (err) {
      setErrorMsg(err);
      setStatus("error");
      return;
    }

    setStatus("loading");
    setErrorMsg("");

    const payload = {
      namaPeserta: form.namaPeserta,
      tourLeader: form.skor.tourLeader,
      tourGuide: form.skor.tourGuide,
      makanan: form.skor.makanan,
      hotel: form.skor.hotel,
      transportasi: form.skor.transportasi,
      destinasiWisata: form.skor.destinasiWisata,
      rataRata,
      catatan: form.catatan,
      tanggalKeberangkatan: form.tanggalKeberangkatan,
    };

    try {
      // Google Apps Script Web App tidak mendukung header custom pada
      // permintaan sederhana, sehingga kita kirim sebagai text/plain
      // lalu di-parse sebagai JSON di sisi Apps Script (lihat Code.gs).
      const res = await fetch(WEB_APP_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.status !== "success") {
        throw new Error(data.message || "Gagal menyimpan data");
      }

      try {
        localStorage.setItem(STORAGE_KEY, "true");
      } catch {
        // penyimpanan diblokir browser, halaman terima kasih tetap tampil
      }
      setSudahIsi(true);
      window.scrollTo(0, 0);
    } catch (err: any) {
      setStatus("error");
      setErrorMsg(err.message || "Terjadi kesalahan saat mengirim data");
    }
  }

  if (sudahIsi) {
    return (
      <div style={styles.page}>
        <div style={{ ...styles.card, textAlign: "center" }}>
          <img
            src="/daeng-travel-logo.png"
            alt="Daeng Travel"
            style={styles.logoCenter}
          />
          <h1 style={styles.title}>Terima kasih atas penilaiannya</h1>
          <p style={styles.subtitle}>Masukan Anda sangat berarti bagi kami.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logoHeader}>
          <img
            src="/daeng-travel-logo.png"
            alt="Daeng Travel"
            style={styles.logoCenter}
          />
        </div>

        <h1 style={styles.title}>Form Penilaian Peserta Tour Daeng Travel</h1>
        <p style={styles.subtitle}>
          Isi form berikut untuk menilai pelayanan selama kegiatan perjalanan.
        </p>

        <form onSubmit={handleSubmit}>
          <div style={styles.field}>
            <label style={styles.label}>Tanggal Keberangkatan *</label>
            <input
              type="date"
              style={styles.input}
              value={form.tanggalKeberangkatan}
              onChange={(e) =>
                updateField("tanggalKeberangkatan", e.target.value)
              }
            />
          </div>

          <h3 style={styles.sectionTitle}>Kriteria Penilaian (skala 1–5)</h3>
          {KRITERIA.map((k) => (
            <div key={k.key} style={styles.kriteriaRow}>
              <div>
                <div style={styles.kriteriaLabel}>{k.label} *</div>
                <div style={styles.kriteriaDesc}>{k.deskripsi}</div>
              </div>
              <div style={styles.scoreGroup}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => updateSkor(k.key, n)}
                    style={{
                      ...styles.scoreBtn,
                      ...(form.skor[k.key] === n ? styles.scoreBtnActive : {}),
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div style={styles.avgBox}>
            Rata-rata sementara: <strong>{rataRata || "-"}</strong>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Catatan Tambahan</label>
            <textarea
              style={styles.textarea}
              rows={4}
              value={form.catatan}
              onChange={(e) => updateField("catatan", e.target.value)}
              placeholder="Catatan khusus mengenai pelayanan selama perjalanan (opsional)"
            />
          </div>

          {status === "error" && (
            <div style={styles.alertError}>{errorMsg}</div>
          )}

          <button
            type="submit"
            style={styles.submitBtn}
            disabled={status === "loading"}
          >
            {status === "loading" ? "Menyimpan..." : "Kirim Penilaian"}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  page: {
    minHeight: "100vh",
    background: "#f3f4f6",
    padding: "32px 16px",
    fontFamily: "'Segoe UI', Arial, sans-serif",
  },
  card: {
    maxWidth: 640,
    margin: "0 auto",
    background: "#fff",
    borderRadius: 12,
    padding: 28,
    boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
  },
  title: { fontSize: 22, fontWeight: 700, marginBottom: 4, color: "#1f2937" },
  subtitle: { fontSize: 14, color: "#6b7280", marginBottom: 24 },
  logoHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    marginBottom: 16,
    paddingBottom: 16,
    borderBottom: "1px solid #f0f0f0",
  },
  logoCenter: { height: 72, objectFit: "contain" },
  eventBadge: {
    display: "block",
    width: "fit-content",
    margin: "0 auto 16px",
    textAlign: "center",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 0.3,
    color: "#b91c1c",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: 999,
    padding: "6px 14px",
  },
  row2: { display: "flex", gap: 16, marginBottom: 4 },
  field: { flex: 1, marginBottom: 16 },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 600,
    marginBottom: 6,
    color: "#374151",
  },
  input: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #d1d5db",
    fontSize: 14,
    boxSizing: "border-box",
  },
  textarea: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #d1d5db",
    fontSize: 14,
    boxSizing: "border-box",
    resize: "vertical",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 700,
    margin: "20px 0 12px",
    color: "#1f2937",
  },
  kriteriaRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px 0",
    borderBottom: "1px solid #f0f0f0",
    gap: 12,
  },
  kriteriaLabel: { fontSize: 14, fontWeight: 600, color: "#111827" },
  kriteriaDesc: { fontSize: 12, color: "#9ca3af", marginTop: 2 },
  scoreGroup: { display: "flex", gap: 6 },
  scoreBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    border: "1px solid #d1d5db",
    background: "#fff",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 600,
    color: "#374151",
  },
  scoreBtnActive: {
    background: "#2563eb",
    borderColor: "#2563eb",
    color: "#fff",
  },
  avgBox: {
    background: "#eff6ff",
    color: "#1d4ed8",
    padding: "10px 14px",
    borderRadius: 8,
    fontSize: 14,
    margin: "8px 0 20px",
  },
  alertError: {
    background: "#fef2f2",
    color: "#b91c1c",
    padding: "10px 14px",
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 14,
  },
  alertSuccess: {
    background: "#f0fdf4",
    color: "#15803d",
    padding: "10px 14px",
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 14,
  },
  submitBtn: {
    width: "100%",
    padding: "12px 0",
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
  },
};
