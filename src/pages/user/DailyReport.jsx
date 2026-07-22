import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { auth, db } from "../../firebase/firebase";

const today = new Date().toISOString().split("T")[0];

const initialForm = {
  date: today,
  shed: "Shed 1",
  openingBirds: "",
  deadBirds: "",
  sickBirds: "",
  feedUsedKg: "",
  waterUsedLiters: "",
  feedType: "Grower",
  temperature: "",
  litterCondition: "Dry",
  medicineGiven: "No",
  symptoms: "None",
  workingHours: "",
  note: "",
};

export default function DailyReport() {
  const navigate = useNavigate();

  const [uid, setUid] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/auth", {
          state: {
            mode: "login",
          },
        });

        return;
      }

      setUid(user.uid);
      await fetchReports(user.uid);
      setPageLoading(false);
    });

    return () => unsub();
  }, [navigate]);

  const fetchReports = async (userId) => {
    const q = query(
      collection(db, "users", userId, "dailyReports"),
      orderBy("createdAt", "desc")
    );

    const snap = await getDocs(q);

    const data = snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));

    setReports(data);
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const numericFields = {
    openingBirds: Number(form.openingBirds || 0),
    deadBirds: Number(form.deadBirds || 0),
    sickBirds: Number(form.sickBirds || 0),
    feedUsedKg: Number(form.feedUsedKg || 0),
    waterUsedLiters: Number(form.waterUsedLiters || 0),
    temperature: Number(form.temperature || 0),
    workingHours: Number(form.workingHours || 0),
  };

  const saveReport = async (e) => {
    e.preventDefault();

    if (!uid) {
      return alert("Please login again.");
    }

    try {
      setLoading(true);

      const payload = {
        ...form,
        ...numericFields,
        deleteRequested: false,
        deleteStatus: "none",
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(
          doc(db, "users", uid, "dailyReports", editingId),
          {
            ...payload,
            changeStatus: "edited_by_user",
          }
        );

        alert("Report updated successfully.");
      } else {
        await addDoc(
          collection(db, "users", uid, "dailyReports"),
          {
            ...payload,
            createdAt: serverTimestamp(),
            changeStatus: "created_by_user",
          }
        );

        alert("Daily report saved successfully.");
      }

      setForm(initialForm);
      setEditingId(null);
      await fetchReports(uid);
    } catch (error) {
      console.log(error);
      alert("Report saving failed.");
    } finally {
      setLoading(false);
    }
  };

  const editReport = (report) => {
    setEditingId(report.id);

    setForm({
      date: report.date || today,
      shed: report.shed || "Shed 1",
      openingBirds: report.openingBirds || "",
      deadBirds: report.deadBirds || "",
      sickBirds: report.sickBirds || "",
      feedUsedKg: report.feedUsedKg || "",
      waterUsedLiters: report.waterUsedLiters || "",
      feedType: report.feedType || "Grower",
      temperature: report.temperature || "",
      litterCondition: report.litterCondition || "Dry",
      medicineGiven: report.medicineGiven || "No",
      symptoms: report.symptoms || "None",
      workingHours: report.workingHours || "",
      note: report.note || "",
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const requestDelete = async (reportId) => {
    const ok = window.confirm(
      "This will send delete request to admin. Admin approval is required."
    );

    if (!ok) {
      return;
    }

    await updateDoc(
      doc(db, "users", uid, "dailyReports", reportId),
      {
        deleteRequested: true,
        deleteStatus: "pending",
        changeStatus: "delete_requested_by_user",
        updatedAt: serverTimestamp(),
      }
    );

    alert("Delete request sent to admin.");
    await fetchReports(uid);
  };

  const filteredReports = useMemo(() => {
    const key = search.toLowerCase();

    return reports.filter((r) => {
      return (
        r.date?.toLowerCase().includes(key) ||
        r.shed?.toLowerCase().includes(key) ||
        r.feedType?.toLowerCase().includes(key) ||
        r.symptoms?.toLowerCase().includes(key) ||
        r.note?.toLowerCase().includes(key)
      );
    });
  }, [reports, search]);

  if (pageLoading) {
    return (
      <div className="min-h-screen bg-[#f7f8f5] text-[#20231f] flex items-center justify-center daily-report-font">
        <div className="flex flex-col items-center gap-4">
          <div className="loading-circle" />

          <p className="text-sm font-semibold text-[#667069]">
            Loading reports...
          </p>
        </div>

        <style>{pageStyles}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f5] text-[#20231f] px-4 sm:px-6 py-8 md:py-12 daily-report-font">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={() => navigate("/user/dashboard")}
          className="mb-8 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#dfe4df] text-[#414943] font-semibold shadow-sm hover:border-[#2f6b4f] hover:text-[#2f6b4f] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
        >
          <span>←</span>
          <span>Back</span>
        </button>

        <div className="mb-8 animate-fadeInSoft">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#c8ddcf] bg-[#eaf3ed] px-3 py-1.5">
            <span className="w-2 h-2 rounded-full bg-[#2f6b4f]" />

            <p className="text-xs uppercase tracking-[0.14em] text-[#285e45] font-bold">
              Farm Daily Reporting
            </p>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold mt-4 tracking-[-0.03em] text-[#20231f]">
            {editingId
              ? "Edit Daily Report"
              : "Create Daily Report"}
          </h1>

          <p className="text-[#667069] mt-3 max-w-2xl leading-7">
            Add daily shed, bird, feed, water, health and
            working-hour records for your poultry farm.
          </p>
        </div>

        <form
          onSubmit={saveReport}
          className="bg-white border border-[#dfe4df] rounded-[24px] p-5 sm:p-7 md:p-9 shadow-[0_1px_2px_rgba(36,52,42,0.06),0_6px_20px_rgba(36,52,42,0.07)] animate-fadeInSoft"
        >
          <div className="flex items-start justify-between gap-4 mb-7 pb-6 border-b border-[#e8ece8]">
            <div>
              <h2 className="text-xl font-bold text-[#20231f]">
                Report information
              </h2>

              <p className="text-sm text-[#667069] mt-1">
                Enter accurate information for the current farm
                report.
              </p>
            </div>

            <div className="hidden sm:flex w-11 h-11 rounded-xl bg-[#eaf3ed] items-center justify-center text-xl">
              📋
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-x-5 gap-y-6">
            <Field label="Report Date">
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </Field>

            <Field label="Shed">
              <select
                name="shed"
                value={form.shed}
                onChange={handleChange}
                className={inputClass}
              >
                <option>Shed 1</option>
                <option>Shed 2</option>
                <option>Shed 3</option>
                <option>Shed 4</option>
              </select>
            </Field>

            <Field label="Working Hours">
              <input
                type="number"
                name="workingHours"
                value={form.workingHours}
                onChange={handleChange}
                placeholder="e.g. 6"
                required
                className={inputClass}
              />
            </Field>

            <Field label="Opening Birds">
              <input
                type="number"
                name="openingBirds"
                value={form.openingBirds}
                onChange={handleChange}
                placeholder="e.g. 1200"
                required
                className={inputClass}
              />

              <p className="text-xs text-[#2f6b4f] mt-2 font-medium">
                Tip: Use Chick Count for better results.
              </p>
            </Field>

            <Field label="Dead Birds Today">
              <input
                type="number"
                name="deadBirds"
                value={form.deadBirds}
                onChange={handleChange}
                placeholder="e.g. 4"
                required
                className={inputClass}
              />
            </Field>

            <Field label="Sick / Weak Birds">
              <input
                type="number"
                name="sickBirds"
                value={form.sickBirds}
                onChange={handleChange}
                placeholder="e.g. 8"
                required
                className={inputClass}
              />
            </Field>

            <Field label="Feed Used KG">
              <input
                type="number"
                name="feedUsedKg"
                value={form.feedUsedKg}
                onChange={handleChange}
                placeholder="e.g. 65"
                required
                className={inputClass}
              />
            </Field>

            <Field label="Water Used Liters">
              <input
                type="number"
                name="waterUsedLiters"
                value={form.waterUsedLiters}
                onChange={handleChange}
                placeholder="e.g. 210"
                required
                className={inputClass}
              />
            </Field>

            <Field label="Feed Type">
              <select
                name="feedType"
                value={form.feedType}
                onChange={handleChange}
                className={inputClass}
              >
                <option>Starter</option>
                <option>Grower</option>
                <option>Finisher</option>
                <option>Layer</option>
              </select>
            </Field>

            <Field label="Temperature °C">
              <input
                type="number"
                name="temperature"
                value={form.temperature}
                onChange={handleChange}
                placeholder="e.g. 31"
                required
                className={inputClass}
              />
            </Field>

            <Field label="Litter Condition">
              <select
                name="litterCondition"
                value={form.litterCondition}
                onChange={handleChange}
                className={inputClass}
              >
                <option>Dry</option>
                <option>Normal</option>
                <option>Wet</option>
              </select>
            </Field>

            <Field label="Medicine Given">
              <select
                name="medicineGiven"
                value={form.medicineGiven}
                onChange={handleChange}
                className={inputClass}
              >
                <option>No</option>
                <option>Yes</option>
              </select>
            </Field>

            <Field label="Symptoms">
              <select
                name="symptoms"
                value={form.symptoms}
                onChange={handleChange}
                className={inputClass}
              >
                <option>None</option>
                <option>Cough</option>
                <option>Weakness</option>
                <option>Diarrhea</option>
                <option>Low Feed Intake</option>
                <option>Other</option>
              </select>
            </Field>

            <div className="md:col-span-3">
              <label className="block text-sm font-semibold text-[#414943]">
                Note
              </label>

              <textarea
                name="note"
                value={form.note}
                onChange={handleChange}
                placeholder="Normal day, feed intake stable."
                rows="4"
                className={`${inputClass} resize-none`}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mt-9 pt-7 border-t border-[#e8ece8]">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3.5 px-6 rounded-xl bg-[#2f6b4f] text-white font-bold shadow-sm hover:bg-[#285e45] hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading
                ? "Saving..."
                : editingId
                ? "Update Daily Report"
                : "Save Daily Report"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(initialForm);
                }}
                className="flex-1 py-3.5 px-6 rounded-xl bg-white border border-[#d7ddd8] text-[#414943] font-bold hover:bg-[#f0f3f0] hover:border-[#9cab9f] hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 transition-all duration-200"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        <div className="mt-9 bg-white border border-[#dfe4df] rounded-[24px] p-5 sm:p-7 md:p-9 shadow-[0_1px_2px_rgba(36,52,42,0.06),0_6px_20px_rgba(36,52,42,0.07)] animate-fadeInSoft">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-7 pb-6 border-b border-[#e8ece8]">
            <div>
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#20231f]">
                Your Reports
              </h2>

              <p className="text-[#667069] text-sm mt-1">
                Search, edit, or request admin approval for
                deletion.
              </p>
            </div>

            <div className="w-full md:w-80">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by date, shed, note..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {filteredReports.map((report) => (
              <div
                key={report.id}
                className="report-card rounded-[20px] bg-white border border-[#dfe4df] p-5 md:p-6 shadow-[0_1px_3px_rgba(36,52,42,0.07)] transition-all duration-300"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-9 h-9 rounded-xl bg-[#eaf3ed] flex items-center justify-center">
                        🏠
                      </span>

                      <h3 className="font-bold text-lg text-[#20231f]">
                        {report.shed} · {report.date}
                      </h3>
                    </div>

                    <p className="text-[#667069] text-sm mt-3 leading-6">
                      Feed: {report.feedUsedKg}kg · Water:{" "}
                      {report.waterUsedLiters}L · Hours:{" "}
                      {report.workingHours}
                    </p>
                  </div>

                  {report.deleteRequested && (
                    <span className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-[#fff5dc] text-[#9a6500] border border-[#ecd18c] font-bold">
                      Delete Pending
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3 mt-5 text-sm">
                  <MiniStat
                    label="Opening"
                    value={report.openingBirds}
                  />

                  <MiniStat
                    label="Dead"
                    value={report.deadBirds}
                  />

                  <MiniStat
                    label="Sick"
                    value={report.sickBirds}
                  />
                </div>

                <div className="mt-5 rounded-xl bg-[#f7f8f5] border border-[#e8ece8] p-4">
                  <p className="text-[#667069] text-sm leading-6">
                    {report.note || "No note added."}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 mt-5">
                  <button
                    onClick={() => editReport(report)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#2f6b4f] text-white font-bold hover:bg-[#285e45] hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 transition-all duration-200"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => requestDelete(report.id)}
                    disabled={report.deleteRequested}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-white border border-[#e9aaa6] text-[#b3261e] font-bold hover:bg-[#fce9e7] hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                  >
                    Request Delete
                  </button>
                </div>
              </div>
            ))}

            {filteredReports.length === 0 && (
              <div className="md:col-span-2 text-center py-14 rounded-2xl bg-[#f7f8f5] border border-dashed border-[#bcc5be]">
                <div className="text-4xl mb-3">📄</div>

                <h3 className="font-bold text-[#414943]">
                  No reports found
                </h3>

                <p className="text-[#667069] text-sm mt-1">
                  Try changing your search or create a new report.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{pageStyles}</style>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-[#414943]">
        {label}
      </label>

      {children}
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-xl bg-[#f7f8f5] border border-[#e3e8e3] p-3.5 transition-all duration-200 hover:-translate-y-1 hover:border-[#9fc0aa] hover:shadow-sm">
      <p className="text-[#7a837c] text-xs font-medium">
        {label}
      </p>

      <p className="text-[#20231f] font-bold text-lg mt-1">
        {value ?? "—"}
      </p>
    </div>
  );
}

const inputClass =
  "modern-input mt-2 w-full rounded-xl bg-white border border-[#d7ddd8] px-4 py-3.5 outline-none text-[#20231f] placeholder-[#929b94] transition-all duration-200";

const pageStyles = `
  .daily-report-font {
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      Roboto,
      Arial,
      sans-serif;
  }

  @keyframes fadeInSoft {
    from {
      opacity: 0;
      transform: translateY(14px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes inputBounce {
    0% {
      transform: translateY(0) scale(1);
    }

    45% {
      transform: translateY(-3px) scale(1.008);
    }

    70% {
      transform: translateY(1px) scale(1);
    }

    100% {
      transform: translateY(0) scale(1);
    }
  }

  @keyframes loadingSpin {
    from {
      transform: rotate(0deg);
    }

    to {
      transform: rotate(360deg);
    }
  }

  .animate-fadeInSoft {
    animation: fadeInSoft 0.6s ease both;
  }

  .modern-input:hover {
    border-color: #8fb79d;
    box-shadow: 0 4px 12px rgba(47, 107, 79, 0.10);
    transform: translateY(-2px);
  }

  .modern-input:focus {
    border-color: #2f6b4f;
    box-shadow:
      0 0 0 3px #e4f0e8,
      0 6px 16px rgba(47, 107, 79, 0.14);
    animation: inputBounce 0.38s ease;
  }

  .modern-input:disabled {
    background: #f0f2f0;
    cursor: not-allowed;
  }

  .report-card:hover {
    border-color: #9fc0aa;
    transform: translateY(-4px);
    box-shadow:
      0 2px 6px rgba(36, 52, 42, 0.09),
      0 12px 26px rgba(36, 52, 42, 0.10);
  }

  .loading-circle {
    width: 38px;
    height: 38px;
    border-radius: 9999px;
    border: 4px solid #dce9e0;
    border-top-color: #2f6b4f;
    animation: loadingSpin 0.8s linear infinite;
  }

  select option {
    background: #ffffff;
    color: #20231f;
  }
`;