import { useEffect, useMemo, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from "firebase/firestore";
import { signOut } from "firebase/auth";
import { auth, db } from "../../firebase/firebase";
import { useNavigate } from "react-router-dom";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [userMeta, setUserMeta] = useState({});
  const [deleteRequests, setDeleteRequests] = useState([]);
  const [activeTab, setActiveTab] = useState("pending");
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState(null);
  const [viewingUser, setViewingUser] = useState(null);
  const [editForm, setEditForm] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, "users"), orderBy("createdAt", "desc"));

    const unsub = onSnapshot(
      q,
      async (snapshot) => {
        const data = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));

        setUsers(data);
        await loadUserMeta(data);
      },
      (error) => {
        console.log("Admin users fetch error:", error);
      }
    );

    return () => unsub();
  }, []);

  const loadUserMeta = async (usersList) => {
    const metaObj = {};
    const deleteReqs = [];

    for (const user of usersList) {
      try {
        const reportsRef = collection(db, "users", user.id, "dailyReports");
        const reportsSnap = await getDocs(query(reportsRef, orderBy("createdAt", "desc")));

        const reports = reportsSnap.docs.map((d) => ({
          id: d.id,
          userId: user.id,
          userName: user.fullName,
          userEmail: user.email,
          farmName: user.farmName,
          ...d.data(),
        }));

        const chickRef = collection(db, "users", user.id, "chickCounts");
        const chickSnap = await getDocs(query(chickRef, orderBy("createdAt", "desc")));

        const chickCounts = chickSnap.docs.map((d) => ({
          id: d.id,
          userId: user.id,
          ...d.data(),
        }));

        reports.forEach((report) => {
          if (report.deleteRequested && report.deleteStatus === "pending") {
            deleteReqs.push(report);
          }
        });

        metaObj[user.id] = {
          reports,
          chickCounts,
          reportCount: reports.length,
          chickCountCount: chickCounts.length,
          lastReport: reports[0] || null,
          lastChickCount: chickCounts[0] || null,
        };
      } catch (error) {
        console.log("Meta load error for user:", user.id, error);
        metaObj[user.id] = {
          reports: [],
          chickCounts: [],
          reportCount: 0,
          chickCountCount: 0,
          lastReport: null,
          lastChickCount: null,
        };
      }
    }

    setUserMeta(metaObj);
    setDeleteRequests(deleteReqs);
  };

  const normalizedUsers = users.map((u) => ({
    ...u,
    status: u.status || (u.approved ? "approved" : "pending"),
  }));

  const filteredUsers = useMemo(() => {
    return normalizedUsers.filter((user) => {
      const matchTab = activeTab === "all" ? true : user.status === activeTab;
      const keyword = search.toLowerCase();

      const matchSearch =
        user.fullName?.toLowerCase().includes(keyword) ||
        user.email?.toLowerCase().includes(keyword) ||
        user.farmName?.toLowerCase().includes(keyword) ||
        user.location?.toLowerCase().includes(keyword) ||
        user.phone?.toLowerCase().includes(keyword);

      return matchTab && matchSearch;
    });
  }, [normalizedUsers, activeTab, search]);

  const stats = {
    total: normalizedUsers.length,
    pending: normalizedUsers.filter((u) => u.status === "pending").length,
    approved: normalizedUsers.filter((u) => u.status === "approved").length,
    blocked: normalizedUsers.filter((u) => u.status === "blocked").length,
    deleteRequests: deleteRequests.length,
  };

  const approveUser = async (userId) => {
    await updateDoc(doc(db, "users", userId), {
      approved: true,
      status: "approved",
    });
  };

  const blockUser = async (userId) => {
    await updateDoc(doc(db, "users", userId), {
      approved: false,
      status: "blocked",
    });
  };

  const removeUser = async (userId) => {
    if (!window.confirm("Remove this user record?")) return;
    await deleteDoc(doc(db, "users", userId));
  };

  const approveReportDelete = async (report) => {
    if (!window.confirm("Approve delete request and permanently delete this report?")) return;

    await deleteDoc(doc(db, "users", report.userId, "dailyReports", report.id));

    const freshUsers = [...users];
    await loadUserMeta(freshUsers);

    alert("Report deleted successfully.");
  };

  const rejectReportDelete = async (report) => {
    await updateDoc(doc(db, "users", report.userId, "dailyReports", report.id), {
      deleteRequested: false,
      deleteStatus: "rejected",
      changeStatus: "delete_rejected_by_admin",
    });

    const freshUsers = [...users];
    await loadUserMeta(freshUsers);

    alert("Delete request rejected.");
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setEditForm({
      fullName: user.fullName || "",
      email: user.email || "",
      phone: user.phone || "",
      role: user.role || "",
      farmName: user.farmName || "",
      location: user.location || "",
      sheds: user.sheds || "",
      capacity: user.capacity || "",
    });
  };

  const saveEdit = async () => {
    await updateDoc(doc(db, "users", editingUser.id), editForm);
    setEditingUser(null);
    setEditForm({});
  };

  const logout = async () => {
    await signOut(auth);
    navigate("/admin/login");
  };

  return (
    <div className="relative min-h-screen bg-[#070A10] text-white overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#070A10] via-[#0B1020] to-[#05070D]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,rgba(255,255,255,0.10),transparent_55%)]" />
      <div className="absolute inset-0 bg-black/30" />

      <div className="relative z-10 flex">
        <aside className="hidden lg:flex w-72 min-h-screen border-r border-white/10 bg-white/[0.06] backdrop-blur-xl p-6 flex-col">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-white text-black flex items-center justify-center font-extrabold shadow-lg">
              PF
            </div>
            <h2 className="mt-4 text-2xl font-extrabold">PoultryFarm AI</h2>
            <p className="text-white/50 text-sm mt-1">Admin Control Panel</p>
          </div>

          <nav className="mt-10 space-y-3">
            {[
              ["pending", "Pending Requests"],
              ["approved", "Approved Users"],
              ["blocked", "Blocked Users"],
              ["all", "All Users"],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`w-full text-left px-4 py-3 rounded-2xl font-semibold transition-all duration-300 ${
                  activeTab === key
                    ? "bg-white text-black shadow-lg scale-[1.02]"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            onClick={logout}
            className="mt-auto px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/15 transition text-left"
          >
            Logout
          </button>
        </aside>

        <main className="flex-1 p-5 md:p-8">
          <div className="max-w-7xl mx-auto">
            <header className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5 animate-fadeInSoft">
              <div>
                <button
                  onClick={() => navigate("/")}
                  className="mb-4 inline-flex px-4 py-2 rounded-xl bg-white/10 text-white/80 hover:text-white hover:bg-white/15 transition"
                >
                  ← Back
                </button>

                <p className="text-sm font-bold text-emerald-300">
                  Farm Management System
                </p>

                <h1 className="text-3xl md:text-5xl font-extrabold mt-2">
                  Admin Dashboard
                </h1>

                <p className="text-white/60 mt-3 max-w-xl">
                  Approve users, monitor farm reports, chick count records and deletion requests.
                </p>
              </div>

              <div className="rounded-3xl bg-white/10 border border-white/10 backdrop-blur-xl p-2 shadow-lg">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search user, farm, city..."
                  className="w-full md:w-96 px-5 py-4 outline-none rounded-2xl bg-transparent text-white placeholder-white/40"
                />
              </div>
            </header>

            <section className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4 mt-8">
              <StatCard title="Total Users" value={stats.total} />
              <StatCard title="Pending" value={stats.pending} />
              <StatCard title="Approved" value={stats.approved} />
              <StatCard title="Blocked" value={stats.blocked} />
              <StatCard title="Delete Requests" value={stats.deleteRequests} />
            </section>

            <section className="lg:hidden mt-6 grid grid-cols-2 gap-3">
              {[
                ["pending", "Pending"],
                ["approved", "Approved"],
                ["blocked", "Blocked"],
                ["all", "All"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`py-3 rounded-2xl font-bold transition ${
                    activeTab === key ? "bg-white text-black" : "bg-white/10 text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </section>

            <section className="mt-8 rounded-3xl bg-white/10 border border-white/10 backdrop-blur-xl shadow-[0_20px_80px_rgba(0,0,0,0.35)] overflow-hidden animate-fadeInSoft">
              <div className="p-6 border-b border-white/10 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold capitalize">
                    {activeTab} Users
                  </h2>
                  <p className="text-sm text-white/50">
                    Showing {filteredUsers.length} record(s)
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-white/[0.06] text-sm text-white/50">
                    <tr>
                      <th className="p-4">User</th>
                      <th className="p-4">Farm</th>
                      <th className="p-4">Activity</th>
                      <th className="p-4">Role</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.map((user) => {
                      const meta = userMeta[user.id] || {};
                      return (
                        <tr
                          key={user.id}
                          className="border-t border-white/10 hover:bg-white/[0.05] transition"
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-2xl bg-white text-black flex items-center justify-center font-extrabold">
                                {user.fullName?.charAt(0)?.toUpperCase() || "U"}
                              </div>
                              <div>
                                <p className="font-bold text-white">{user.fullName}</p>
                                <p className="text-sm text-white/50">{user.email}</p>
                                <p className="text-xs text-white/40">{user.phone}</p>
                              </div>
                            </div>
                          </td>

                          <td className="p-4">
                            <p className="font-semibold">{user.farmName}</p>
                            <p className="text-sm text-white/50">{user.location}</p>
                            <p className="text-xs text-white/40">
                              Sheds: {user.sheds || "N/A"} | Capacity: {user.capacity || "N/A"}
                            </p>
                          </td>

                          <td className="p-4">
                            <div className="flex flex-col gap-1 text-sm text-white/60">
                              <span>Reports: {meta.reportCount || 0}</span>
                              <span>Chick Counts: {meta.chickCountCount || 0}</span>
                              <span>
                                Last Count: {meta.lastChickCount?.count ?? "—"}
                              </span>
                            </div>
                          </td>

                          <td className="p-4">
                            <span className="px-3 py-1 rounded-full bg-white/10 text-white text-xs font-bold">
                              {user.role}
                            </span>
                          </td>

                          <td className="p-4">
                            <StatusBadge status={user.status} />
                          </td>

                          <td className="p-4">
                            <div className="flex flex-wrap gap-2">
                              {user.status !== "approved" && (
                                <button
                                  onClick={() => approveUser(user.id)}
                                  className="px-3 py-2 rounded-xl bg-emerald-400 text-black text-sm font-bold hover:scale-105 transition"
                                >
                                  Approve
                                </button>
                              )}

                              {user.status !== "blocked" && (
                                <button
                                  onClick={() => blockUser(user.id)}
                                  className="px-3 py-2 rounded-xl bg-yellow-300 text-black text-sm font-bold hover:scale-105 transition"
                                >
                                  Block
                                </button>
                              )}

                              <button
                                onClick={() => setViewingUser(user)}
                                className="px-3 py-2 rounded-xl bg-cyan-300 text-black text-sm font-bold hover:scale-105 transition"
                              >
                                View Data
                              </button>

                              <button
                                onClick={() => openEdit(user)}
                                className="px-3 py-2 rounded-xl bg-white text-black text-sm font-bold hover:scale-105 transition"
                              >
                                Edit
                              </button>

                              <button
                                onClick={() => removeUser(user.id)}
                                className="px-3 py-2 rounded-xl bg-red-500 text-white text-sm font-bold hover:scale-105 transition"
                              >
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan="6" className="p-10 text-center text-white/50">
                          No users found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="mt-8 rounded-3xl bg-white/10 border border-white/10 backdrop-blur-xl shadow-[0_20px_80px_rgba(0,0,0,0.35)] overflow-hidden animate-fadeInSoft">
              <div className="p-6 border-b border-white/10">
                <h2 className="text-xl font-extrabold">Report Delete Requests</h2>
                <p className="text-sm text-white/50">
                  Users cannot delete reports directly. Admin approval is required.
                </p>
              </div>

              <div className="p-5 grid lg:grid-cols-2 gap-4">
                {deleteRequests.map((report) => (
                  <div
                    key={`${report.userId}-${report.id}`}
                    className="rounded-2xl bg-black/20 border border-white/10 p-5"
                  >
                    <div className="flex justify-between gap-3">
                      <div>
                        <h3 className="font-extrabold text-lg">
                          {report.userName || "User"} · {report.shed}
                        </h3>
                        <p className="text-white/50 text-sm mt-1">
                          {report.date} · {report.farmName || "Farm"}
                        </p>
                      </div>

                      <span className="px-3 py-1 rounded-full bg-yellow-400/15 text-yellow-200 border border-yellow-300/20 text-xs font-bold h-fit">
                        Pending
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3 mt-4 text-sm">
                      <MiniStat label="Opening" value={report.openingBirds} />
                      <MiniStat label="Dead" value={report.deadBirds} />
                      <MiniStat label="Sick" value={report.sickBirds} />
                    </div>

                    <p className="text-white/50 text-sm mt-4">
                      {report.note || "No note added."}
                    </p>

                    <div className="flex gap-2 mt-5">
                      <button
                        onClick={() => approveReportDelete(report)}
                        className="flex-1 py-2 rounded-xl bg-red-500 text-white font-bold hover:opacity-90 transition"
                      >
                        Approve Delete
                      </button>

                      <button
                        onClick={() => rejectReportDelete(report)}
                        className="flex-1 py-2 rounded-xl bg-white text-black font-bold hover:opacity-90 transition"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}

                {deleteRequests.length === 0 && (
                  <div className="lg:col-span-2 text-center text-white/50 py-10">
                    No delete requests.
                  </div>
                )}
              </div>
            </section>
          </div>
        </main>
      </div>

      {editingUser && (
        <EditUserModal
          editingUser={editingUser}
          editForm={editForm}
          setEditForm={setEditForm}
          setEditingUser={setEditingUser}
          saveEdit={saveEdit}
        />
      )}

      {viewingUser && (
        <UserDataModal
          user={viewingUser}
          meta={userMeta[viewingUser.id]}
          onClose={() => setViewingUser(null)}
        />
      )}
    </div>
  );
}

function UserDataModal({ user, meta, onClose }) {
  const reports = meta?.reports || [];
  const chickCounts = meta?.chickCounts || [];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-[#0B1020] border border-white/10 rounded-3xl p-6 w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl text-white">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-2xl font-extrabold">{user.fullName}</h2>
            <p className="text-white/50 text-sm">
              {user.email} · {user.farmName}
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20"
          >
            ✕
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <MiniStat label="Daily Reports" value={reports.length} />
          <MiniStat label="Chick Records" value={chickCounts.length} />
          <MiniStat label="Last Chick Count" value={chickCounts[0]?.count ?? "—"} />
        </div>

        <h3 className="text-xl font-extrabold mb-3">Daily Reports</h3>
        <div className="grid md:grid-cols-2 gap-4 mb-8">
          {reports.map((r) => (
            <div key={r.id} className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <div className="flex justify-between gap-3">
                <div>
                  <p className="font-bold">{r.shed} · {r.date}</p>
                  <p className="text-white/50 text-sm">
                    Feed {r.feedUsedKg}kg · Water {r.waterUsedLiters}L · Hours {r.workingHours}
                  </p>
                </div>
                {r.deleteRequested && (
                  <span className="text-xs px-3 py-1 rounded-full bg-yellow-400/15 text-yellow-200 h-fit">
                    Delete Pending
                  </span>
                )}
              </div>
              <p className="text-white/50 text-sm mt-3">{r.note || "No note."}</p>
            </div>
          ))}

          {reports.length === 0 && (
            <p className="text-white/50">No daily reports found.</p>
          )}
        </div>

        <h3 className="text-xl font-extrabold mb-3">Chick Count Records</h3>
        <div className="grid md:grid-cols-2 gap-4">
          {chickCounts.map((c) => (
            <div key={c.id} className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <div className="flex items-center justify-between">
                <p className="font-bold">{c.label || "Chick Count"}</p>
                <p className="text-2xl font-extrabold">{c.count ?? "—"}</p>
              </div>

              {c.inputPreview && (
                <img
                  src={c.inputPreview}
                  alt="chick input"
                  className="mt-4 w-full max-h-48 object-contain rounded-xl bg-black/30 border border-white/10"
                />
              )}
            </div>
          ))}

          {chickCounts.length === 0 && (
            <p className="text-white/50">No chick count records found.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function EditUserModal({
  editingUser,
  editForm,
  setEditForm,
  setEditingUser,
  saveEdit,
}) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-[#0B1020] border border-white/10 rounded-3xl p-6 w-full max-w-3xl shadow-2xl text-white">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-2xl font-extrabold">Edit User</h2>
            <p className="text-white/50 text-sm">{editingUser.email}</p>
          </div>

          <button
            onClick={() => setEditingUser(null)}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20"
          >
            ✕
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {Object.keys(editForm).map((key) => (
            <div key={key}>
              <label className="text-sm font-bold text-white/60 capitalize">
                {key}
              </label>
              <input
                value={editForm[key]}
                onChange={(e) =>
                  setEditForm({ ...editForm, [key]: e.target.value })
                }
                className="mt-2 w-full rounded-2xl border border-white/10 px-4 py-3 outline-none bg-white/10 text-white focus:ring-2 focus:ring-white/20"
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={() => setEditingUser(null)}
            className="px-5 py-3 rounded-2xl bg-white/10 font-bold"
          >
            Cancel
          </button>

          <button
            onClick={saveEdit}
            className="px-5 py-3 rounded-2xl bg-white text-black font-bold"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="group rounded-3xl bg-white/10 border border-white/10 backdrop-blur-xl p-6 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:bg-white/[0.13]">
      <p className="text-white/50 text-sm font-semibold">{title}</p>
      <h3 className="text-4xl font-extrabold mt-3 text-white">{value}</h3>
      <div className="mt-5 h-2 rounded-full bg-white/10 overflow-hidden">
        <div className="h-2 rounded-full bg-white w-2/3 transition-all duration-700 group-hover:w-full" />
      </div>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-xl bg-white/5 border border-white/10 p-3">
      <p className="text-white/40 text-xs">{label}</p>
      <p className="text-white font-extrabold mt-1">{value ?? "—"}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    pending: "bg-orange-400/20 text-orange-200 border-orange-300/20",
    approved: "bg-emerald-400/20 text-emerald-200 border-emerald-300/20",
    blocked: "bg-red-400/20 text-red-200 border-red-300/20",
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
        styles[status] || "bg-white/10 text-white/70 border-white/10"
      }`}
    >
      {status || "unknown"}
    </span>
  );
}