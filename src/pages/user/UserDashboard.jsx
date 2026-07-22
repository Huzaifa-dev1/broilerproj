import { useState, useEffect, useMemo } from "react";

import {
  ComposedChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Bar,
  Line,
} from "recharts";

import { onAuthStateChanged, signOut } from "firebase/auth";

import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";

import { useNavigate } from "react-router-dom";

import { auth, db } from "../../firebase/firebase";

const C = {
  bg: "#F7F8F4",
  card: "#FFFFFF",
  border: "#E1E6DA",
  grid: "#EDF0E8",

  accent: "#5F6F3A",
  accentGlow: "#75864A",
  teal: "#4F7048",

  purple: "#D98A43",
  purpleGlow: "#E6A15B",

  text: "#20271D",
  muted: "#72796D",

  success: "#4F7A4B",
  danger: "#C45A4A",

  chartBlue: "#5F6F3A",
  chartOrange: "#E6A15B",

  softGreen: "#F0F3EA",
  softOrange: "#FFF4E8",
};

const Tag = ({ children, color = C.accent }) => (
  <span
    style={{
      background: color + "22",
      color,
      border: `1px solid ${color}44`,
      borderRadius: 6,
      padding: "2px 10px",
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: "0.06em",
      textTransform: "uppercase",
    }}
  >
    {children}
  </span>
);

const GlowDot = ({ color = C.success }) => (
  <span
    style={{
      display: "inline-block",
      width: 8,
      height: 8,
      borderRadius: "50%",
      background: color,
      boxShadow: `0 0 8px ${color}`,
      marginRight: 6,
    }}
  />
);

const CustomTooltip = ({
  active,
  payload,
  label,
  unit = "",
}) => {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div
      style={{
        background: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: 12,
        padding: "10px 14px",
        fontSize: 13,
        color: C.text,
        boxShadow: "0 12px 30px rgba(48, 58, 38, 0.12)",
      }}
    >
      <div
        style={{
          color: C.muted,
          marginBottom: 2,
        }}
      >
        {label}
      </div>

      <div
        style={{
          color: C.chartOrange,
          fontWeight: 800,
        }}
      >
        {payload[0].value}
        {unit}
      </div>
    </div>
  );
};

const Counter = ({ to = 0, duration = 900 }) => {
  const [val, setVal] = useState(0);

  useEffect(() => {
    let start = null;
    let frameId;

    const target = Number(to || 0);

    const step = (timestamp) => {
      if (!start) {
        start = timestamp;
      }

      const progress = Math.min(
        (timestamp - start) / duration,
        1
      );

      setVal(Math.floor(progress * target));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);

    return () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
      }
    };
  }, [to, duration]);

  return <>{val.toLocaleString()}</>;
};

const calcReportScore = (report) => {
  const opening = Number(report.openingBirds || 0);
  const dead = Number(report.deadBirds || 0);
  const sick = Number(report.sickBirds || 0);
  const temperature = Number(report.temperature || 0);

  let score = 100;

  if (opening > 0) {
    const mortalityRate = (dead / opening) * 100;
    const sickRate = (sick / opening) * 100;

    score -= mortalityRate * 8;
    score -= sickRate * 4;
  }

  if (temperature < 24 || temperature > 35) {
    score -= 8;
  }

  if (report.litterCondition === "Wet") {
    score -= 10;
  }

  if (report.litterCondition === "Normal") {
    score -= 3;
  }

  if (report.symptoms && report.symptoms !== "None") {
    score -= 10;
  }

  if (report.medicineGiven === "Yes") {
    score -= 3;
  }

  return Math.max(0, Math.min(100, Math.round(score)));
};

const formatDateLabel = (date) => {
  if (!date) {
    return "N/A";
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

const AllDataPage = ({
  onBack,
  reports,
  search,
  setSearch,
  navigate,
}) => {
  const filtered = reports.filter((report) => {
    const key = search.toLowerCase();

    return (
      report.date?.toLowerCase().includes(key) ||
      report.shed?.toLowerCase().includes(key) ||
      report.feedType?.toLowerCase().includes(key) ||
      report.symptoms?.toLowerCase().includes(key) ||
      report.note?.toLowerCase().includes(key)
    );
  });

  return (
    <div style={styles.page}>
      <button onClick={onBack} style={styles.backBtn}>
        ← Back
      </button>

      <div style={{ marginTop: 22 }}>
        <Tag color={C.accentGlow}>Reports Data</Tag>

        <h2
          style={{
            color: C.text,
            marginTop: 12,
            fontSize: 32,
          }}
        >
          All Daily Reports
        </h2>

        <p
          style={{
            color: C.muted,
            marginTop: 8,
          }}
        >
          Search previous farm reports. Editing and delete requests are
          available inside Daily Report Manager.
        </p>
      </div>

      <div
        style={{
          marginTop: 22,
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search date, shed, feed, symptoms..."
          style={styles.searchInput}
        />

        <button
          onClick={() => navigate("/user/daily-report")}
          style={styles.primaryBtn}
        >
          Open Report Manager
        </button>
      </div>

      <div style={styles.reportList}>
        {filtered.map((report) => (
          <div key={report.id} style={styles.reportCard}>
            <div style={styles.reportTop}>
              <div>
                <h3
                  style={{
                    color: C.text,
                    fontSize: 18,
                  }}
                >
                  {report.shed} · {report.date}
                </h3>

                <p
                  style={{
                    color: C.muted,
                    fontSize: 13,
                    marginTop: 4,
                  }}
                >
                  Feed: {report.feedUsedKg || 0}kg · Water:{" "}
                  {report.waterUsedLiters || 0}L · Hours:{" "}
                  {report.workingHours || 0}
                </p>
              </div>

              <Tag
                color={
                  report.deleteRequested
                    ? "#D9A528"
                    : calcReportScore(report) >= 70
                    ? C.success
                    : C.danger
                }
              >
                {report.deleteRequested
                  ? "Delete Pending"
                  : `${calcReportScore(report)}%`}
              </Tag>
            </div>

            <div style={styles.miniGrid}>
              <MiniStat
                label="Opening"
                value={report.openingBirds || 0}
              />

              <MiniStat
                label="Dead"
                value={report.deadBirds || 0}
              />

              <MiniStat
                label="Sick"
                value={report.sickBirds || 0}
              />
            </div>

            <p
              style={{
                color: C.muted,
                fontSize: 13,
                marginTop: 14,
              }}
            >
              {report.note || "No note added."}
            </p>
          </div>
        ))}

        {filtered.length === 0 && (
          <div
            style={{
              color: C.muted,
              textAlign: "center",
              padding: 40,
            }}
          >
            No reports found.
          </div>
        )}
      </div>
    </div>
  );
};

export default function UserDashboard() {
  const [page, setPage] = useState("home");
  const [loaded, setLoaded] = useState(false);
  const [greeting, setGreeting] = useState("Good morning");
  const [userData, setUserData] = useState(null);
  const [reports, setReports] = useState([]);
  const [chickRecords, setChickRecords] = useState([]);
  const [checking, setChecking] = useState(true);
  const [search, setSearch] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    const hour = new Date().getHours();

    setGreeting(
      hour < 12
        ? "Good morning"
        : hour < 18
        ? "Good afternoon"
        : "Good evening"
    );

    const timer = setTimeout(() => {
      setLoaded(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let unsubscribeReports = null;
    let unsubscribeChicks = null;

    const unsubscribeAuth = onAuthStateChanged(
      auth,
      async (user) => {
        if (!user) {
          navigate("/auth", {
            state: {
              mode: "login",
            },
            replace: true,
          });

          return;
        }

        try {
          const snapshot = await getDoc(
            doc(db, "users", user.uid)
          );

          if (!snapshot.exists()) {
            await signOut(auth);

            navigate("/auth", {
              state: {
                mode: "login",
              },
              replace: true,
            });

            return;
          }

          const data = snapshot.data();

          if (!data.approved || data.status !== "approved") {
            await signOut(auth);

            alert("Your account is pending admin approval.");

            navigate("/auth", {
              state: {
                mode: "login",
              },
              replace: true,
            });

            return;
          }

          setUserData({
            uid: user.uid,
            ...data,
          });

          const reportsQuery = query(
            collection(
              db,
              "users",
              user.uid,
              "dailyReports"
            ),
            orderBy("createdAt", "asc")
          );

          unsubscribeReports = onSnapshot(
            reportsQuery,
            (reportsSnapshot) => {
              const reportsData = reportsSnapshot.docs.map(
                (reportDocument) => ({
                  id: reportDocument.id,
                  ...reportDocument.data(),
                })
              );

              setReports(reportsData);
            },
            (error) => {
              console.error("Reports error:", error);
            }
          );

          const chickQuery = query(
            collection(
              db,
              "users",
              user.uid,
              "chickCounts"
            ),
            orderBy("createdAt", "desc"),
            limit(5)
          );

          unsubscribeChicks = onSnapshot(
            chickQuery,
            (chickSnapshot) => {
              const chickData = chickSnapshot.docs.map(
                (chickDocument) => ({
                  id: chickDocument.id,
                  ...chickDocument.data(),
                })
              );

              setChickRecords(chickData);
            },
            (error) => {
              console.error("Chick count error:", error);
            }
          );

          setChecking(false);
        } catch (error) {
          console.error("Dashboard error:", error);
          setChecking(false);
        }
      }
    );

    return () => {
      unsubscribeAuth();

      if (unsubscribeReports) {
        unsubscribeReports();
      }

      if (unsubscribeChicks) {
        unsubscribeChicks();
      }
    };
  }, [navigate]);

  const workingHoursData = useMemo(() => {
    const lastSeven = reports.slice(-7);

    if (lastSeven.length === 0) {
      return [
        { day: "Mon", hours: 0 },
        { day: "Tue", hours: 0 },
        { day: "Wed", hours: 0 },
        { day: "Thu", hours: 0 },
        { day: "Fri", hours: 0 },
        { day: "Sat", hours: 0 },
        { day: "Sun", hours: 0 },
      ];
    }

    return lastSeven.map((report) => ({
      day: formatDateLabel(report.date),
      hours: Number(report.workingHours || 0),
    }));
  }, [reports]);

  const reportTrend = useMemo(() => {
    const lastFive = reports.slice(-5);

    if (lastFive.length === 0) {
      return [
        { day: "R1", score: 0 },
        { day: "R2", score: 0 },
        { day: "R3", score: 0 },
        { day: "R4", score: 0 },
        { day: "R5", score: 0 },
      ];
    }

    return lastFive.map((report, index) => ({
      day: formatDateLabel(report.date) || `R${index + 1}`,
      score: calcReportScore(report),
    }));
  }, [reports]);

  const totalHours = workingHoursData.reduce(
    (sum, item) => sum + Number(item.hours || 0),
    0
  );

  const latestChickCount = chickRecords[0]?.count || 0;

  const improving = useMemo(() => {
    const validReports = reportTrend.filter(
      (report) => report.score > 0
    );

    if (validReports.length < 2) {
      return true;
    }

    return (
      validReports[validReports.length - 1].score >=
      validReports[validReports.length - 2].score
    );
  }, [reportTrend]);

  if (checking) {
    return (
      <div style={styles.loadingPage}>
        <p style={{ color: C.text }}>
          Loading your dashboard...
        </p>
      </div>
    );
  }

  if (page === "alldata") {
    return (
      <AllDataPage
        onBack={() => setPage("home")}
        reports={reports}
        search={search}
        setSearch={setSearch}
        navigate={navigate}
      />
    );
  }

  return (
    <div style={styles.root}>
      <div style={styles.blob1} />
      <div style={styles.blob2} />
      <div style={styles.blob3} />

      <div
        style={{
          ...styles.container,
          opacity: loaded ? 1 : 0,
          transform: loaded
            ? "translateY(0)"
            : "translateY(18px)",
          transition:
            "all 0.6s cubic-bezier(.22,1,.36,1)",
        }}
      >
        <header style={styles.header}>
          <div>
            <p style={styles.greeting}>{greeting}</p>

            <h1 style={styles.userName}>
              <GlowDot />

              {userData?.fullName || "User"}
            </h1>

            <p style={styles.farmInfo}>
              {userData?.farmName || "Farm"} ·{" "}
              {userData?.role || "Member"}
            </p>
          </div>

          <div style={styles.avatar}>
            {(userData?.fullName || "U")[0].toUpperCase()}
          </div>
        </header>

        <button
          onClick={() => setPage("alldata")}
          style={styles.allDataBtn}
          onMouseEnter={(event) => {
            event.currentTarget.style.background =
              C.softGreen;

            event.currentTarget.style.borderColor =
              C.accent + "99";

            event.currentTarget.style.transform =
              "translateY(-2px)";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.background = C.card;
            event.currentTarget.style.borderColor = C.border;
            event.currentTarget.style.transform =
              "translateY(0)";
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <div style={styles.allDataIcon}>📊</div>

            <div style={{ textAlign: "left" }}>
              <div
                style={{
                  color: C.text,
                  fontWeight: 700,
                  fontSize: 15,
                }}
              >
                Tap to view all data
              </div>

              <div
                style={{
                  color: C.muted,
                  fontSize: 12,
                  marginTop: 2,
                }}
              >
                Reports · History · Analytics
              </div>
            </div>
          </div>

          <div
            style={{
              color: C.muted,
              fontSize: 18,
            }}
          >
            ›
          </div>
        </button>

        <div style={styles.analyticsGrid}>
          <div style={styles.chartCard}>
            <div style={styles.cardHeader}>
              <div>
                <div style={styles.cardSmallTitle}>
                  This Week
                </div>

                <div style={styles.cardTitle}>
                  Daily Working Hours
                </div>
              </div>

              <Tag color={C.accentGlow}>
                {totalHours.toFixed(1)}h total
              </Tag>
            </div>

            <div
              style={{
                height: 220,
                marginTop: 18,
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={workingHoursData}
                  margin={{
                    top: 8,
                    right: 10,
                    left: -18,
                    bottom: 0,
                  }}
                  barSize={34}
                >
                  <CartesianGrid
                    stroke={C.grid}
                    vertical={false}
                    strokeDasharray="4 4"
                  />

                  <XAxis
                    dataKey="day"
                    tick={{
                      fill: C.muted,
                      fontSize: 11,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{
                      fill: C.muted,
                      fontSize: 10,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    content={<CustomTooltip unit="h" />}
                    cursor={{
                      fill: C.softGreen,
                    }}
                  />

                  <Bar
                    dataKey="hours"
                    fill={C.chartBlue}
                    radius={[8, 8, 2, 2]}
                  />

                  <Line
                    type="monotone"
                    dataKey="hours"
                    stroke={C.chartOrange}
                    strokeWidth={4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    dot={{
                      r: 3,
                      fill: C.chartOrange,
                      stroke: C.card,
                      strokeWidth: 2,
                    }}
                    activeDot={{
                      r: 5,
                      fill: C.chartOrange,
                      stroke: C.card,
                      strokeWidth: 2,
                    }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={styles.chartCard}>
            <div style={styles.cardHeader}>
              <div>
                <div style={styles.cardSmallTitle}>
                  Performance
                </div>

                <div style={styles.cardTitle}>
                  Daily Reporting Results
                </div>
              </div>

              <Tag color={improving ? C.success : C.danger}>
                {improving
                  ? "↑ Improving"
                  : "↓ Declining"}
              </Tag>
            </div>

            <div
              style={{
                height: 220,
                marginTop: 18,
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={reportTrend}
                  margin={{
                    top: 8,
                    right: 10,
                    left: -18,
                    bottom: 0,
                  }}
                  barSize={34}
                >
                  <CartesianGrid
                    stroke={C.grid}
                    vertical={false}
                    strokeDasharray="4 4"
                  />

                  <XAxis
                    dataKey="day"
                    tick={{
                      fill: C.muted,
                      fontSize: 11,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{
                      fill: C.muted,
                      fontSize: 10,
                    }}
                    axisLine={false}
                    tickLine={false}
                    domain={[0, 100]}
                  />

                  <Tooltip
                    content={<CustomTooltip unit="%" />}
                    cursor={{
                      fill: C.softGreen,
                    }}
                  />

                  <Bar
                    dataKey="score"
                    fill={C.chartBlue}
                    radius={[8, 8, 2, 2]}
                  />

                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke={C.chartOrange}
                    strokeWidth={4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    dot={{
                      r: 3,
                      fill: C.chartOrange,
                      stroke: C.card,
                      strokeWidth: 2,
                    }}
                    activeDot={{
                      r: 5,
                      fill: C.chartOrange,
                      stroke: C.card,
                      strokeWidth: 2,
                    }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <p
              style={{
                color: C.muted,
                fontSize: 12,
                marginTop: 8,
                textAlign: "right",
              }}
            >
              * Based on birds, health, temperature, litter and
              symptoms
            </p>
          </div>
        </div>

        <div style={styles.featureGrid}>
          <button
            onClick={() => navigate("/chick-count")}
            style={{
              ...styles.featureCard,
              borderColor: C.teal + "55",
            }}
            onMouseEnter={(event) => {
              event.currentTarget.style.transform =
                "translateY(-5px)";

              event.currentTarget.style.boxShadow =
                "0 18px 40px rgba(79,112,72,0.18)";
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.transform =
                "translateY(0)";

              event.currentTarget.style.boxShadow =
                "0 12px 32px rgba(48, 58, 38, 0.07)";
            }}
          >
            <div style={styles.tealCardGlow} />

            <div
              style={{
                fontSize: 28,
                marginBottom: 10,
                position: "relative",
              }}
            >
              🐣
            </div>

            <div style={styles.featureNumber}>
              <Counter to={latestChickCount} />
            </div>

            <div style={styles.featureTitle}>
              Chick Count
            </div>

            <div style={styles.featureSub}>
              Tap to manage
            </div>
          </button>

          <button
            onClick={() => navigate("/user/daily-report")}
            style={{
              ...styles.featureCard,
              borderColor: C.accent + "55",
            }}
            onMouseEnter={(event) => {
              event.currentTarget.style.transform =
                "translateY(-5px)";

              event.currentTarget.style.boxShadow =
                "0 18px 40px rgba(95,111,58,0.18)";
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.transform =
                "translateY(0)";

              event.currentTarget.style.boxShadow =
                "0 12px 32px rgba(48, 58, 38, 0.07)";
            }}
          >
            <div style={styles.blueCardGlow} />

            <div
              style={{
                fontSize: 28,
                marginBottom: 10,
                position: "relative",
              }}
            >
              📋
            </div>

            <div
              style={{
                ...styles.featureNumber,
                color: C.accentGlow,
              }}
            >
              {reports.length}
            </div>

            <div style={styles.featureTitle}>
              Daily Reports
            </div>

            <div style={styles.featureSub}>
              Tap to create / review
            </div>
          </button>

          <button
            onClick={() =>
              navigate("/user/price-prediction")
            }
            style={{
              ...styles.featureCard,
              borderColor: C.purple + "66",
            }}
            onMouseEnter={(event) => {
              event.currentTarget.style.transform =
                "translateY(-5px)";

              event.currentTarget.style.boxShadow =
                "0 18px 40px rgba(217,138,67,0.20)";
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.transform =
                "translateY(0)";

              event.currentTarget.style.boxShadow =
                "0 12px 32px rgba(48, 58, 38, 0.07)";
            }}
          >
            <div style={styles.purpleCardGlow} />

            <div
              style={{
                fontSize: 28,
                marginBottom: 10,
                position: "relative",
              }}
            >
              📈
            </div>

            <div
              style={{
                ...styles.featureNumber,
                color: C.purpleGlow,
              }}
            >
              AI
            </div>

            <div style={styles.featureTitle}>
              Price Prediction
            </div>

            <div style={styles.featureSub}>
              Forecast broiler market price
            </div>
          </button>
        </div>

        <button
          onClick={async () => {
            try {
              await signOut(auth);

              navigate("/auth", {
                state: {
                  mode: "login",
                },
                replace: true,
              });
            } catch (error) {
              console.error("Logout error:", error);
              alert("Logout failed.");
            }
          }}
          style={styles.logoutBtn}
          onMouseEnter={(event) => {
            event.currentTarget.style.background =
              C.softGreen;

            event.currentTarget.style.borderColor =
              C.accent + "66";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.background = C.card;
            event.currentTarget.style.borderColor = C.border;
          }}
        >
          Logout
        </button>

        <div
          style={{
            textAlign: "center",
            marginTop: 24,
            paddingBottom: 16,
          }}
        >
          <p
            style={{
              color: "#AEB4A7",
              fontSize: 11,
              letterSpacing: "0.06em",
            }}
          >
            FYP DASHBOARD · FIREBASE USER DATA
          </p>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div style={styles.miniStat}>
      <p
        style={{
          color: C.muted,
          fontSize: 11,
        }}
      >
        {label}
      </p>

      <p
        style={{
          color: C.text,
          fontWeight: 800,
          marginTop: 4,
        }}
      >
        {value}
      </p>
    </div>
  );
}

const isMobile =
  typeof window !== "undefined" &&
  window.innerWidth <= 900;

const styles = {
  root: {
    minHeight: "100vh",
    background: C.bg,
    color: C.text,
    position: "relative",
    overflowX: "hidden",
    fontFamily:
      "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },

  loadingPage: {
    minHeight: "100vh",
    background: C.bg,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily:
      "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },

  blob1: {
    display: "none",
  },

  blob2: {
    display: "none",
  },

  blob3: {
    display: "none",
  },

  container: {
    maxWidth: 1240,
    width: "100%",
    margin: "0 auto",

    padding: isMobile
      ? "30px 16px 24px"
      : "54px 34px 40px",

    position: "relative",
    zIndex: 1,

    display: "flex",
    flexDirection: "column",
    gap: 24,
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },

  greeting: {
    color: C.muted,
    fontSize: 12,
    margin: 0,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  },

  userName: {
    fontSize: isMobile ? 26 : 34,
    fontWeight: 800,
    color: C.text,

    fontFamily:
      "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",

    marginTop: 4,
    marginBottom: 0,
    letterSpacing: "-0.02em",
  },

  farmInfo: {
    color: C.muted,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 0,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: "50%",

    background: `linear-gradient(
      135deg,
      ${C.accent},
      ${C.chartOrange}
    )`,

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    fontSize: 20,
    fontWeight: 800,
    color: "#FFFFFF",

    fontFamily:
      "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",

    boxShadow: "0 10px 24px rgba(74, 87, 46, 0.18)",

    flexShrink: 0,
  },

  allDataBtn: {
    width: "100%",
    background: C.card,

    border: `1px solid ${C.border}`,

    borderRadius: 16,
    padding: "20px 22px",

    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",

    transition: "all 0.25s ease",

    cursor: "pointer",
    boxShadow: "0 10px 28px rgba(48, 58, 38, 0.07)",
  },

  allDataIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,

    background: C.softGreen,

    border: `1px solid ${C.border}`,

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    fontSize: 20,
    flexShrink: 0,
  },

  analyticsGrid: {
    display: "grid",

    gridTemplateColumns: isMobile
      ? "1fr"
      : "repeat(2, minmax(0, 1fr))",

    gap: 22,
    width: "100%",
  },

  chartCard: {
    background: C.card,

    border: `1px solid ${C.border}`,

    borderRadius: 18,
    padding: "26px 24px",

    position: "relative",
    overflow: "hidden",

    minHeight: 350,

    boxShadow:
      "0 14px 38px rgba(48, 58, 38, 0.08)",
  },

  cardHeader: {
    display: "flex",

    justifyContent: "space-between",
    alignItems: "flex-start",

    flexWrap: "wrap",
    gap: 8,
  },

  cardSmallTitle: {
    fontSize: 11,
    color: C.muted,

    letterSpacing: "0.08em",
    textTransform: "uppercase",

    marginBottom: 4,
  },

  cardTitle: {
    color: C.text,
    fontWeight: 700,
    fontSize: 17,
    letterSpacing: "-0.01em",
  },

  featureGrid: {
    display: "grid",

    gridTemplateColumns: isMobile
      ? "1fr"
      : "repeat(3, minmax(0, 1fr))",

    gap: 22,

    maxWidth: 1040,
    width: "100%",

    margin: "8px auto 0",
  },

  featureCard: {
    background: C.card,
    border: "1px solid",

    borderRadius: 18,

    padding: "28px 20px",

    display: "flex",
    flexDirection: "column",

    alignItems: "center",
    justifyContent: "center",

    textAlign: "center",

    position: "relative",
    overflow: "hidden",

    transition: "all 0.25s ease",

    cursor: "pointer",

    minHeight: 184,

    boxShadow:
      "0 12px 32px rgba(48, 58, 38, 0.07)",
  },

  featureNumber: {
    color: C.teal,
    fontSize: 24,
    fontWeight: 800,

    fontFamily:
      "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",

    position: "relative",
    zIndex: 1,
  },

  featureTitle: {
    color: C.text,
    fontWeight: 700,
    fontSize: 15,
    marginTop: 4,

    position: "relative",
    zIndex: 1,
  },

  featureSub: {
    color: C.muted,
    fontSize: 12,
    marginTop: 2,

    position: "relative",
    zIndex: 1,
  },

  tealCardGlow: {
    position: "absolute",

    top: -70,
    left: "50%",

    transform: "translateX(-50%)",

    width: 190,
    height: 130,

    borderRadius: "50%",

    background: `radial-gradient(
      circle,
      ${C.teal}16,
      transparent 70%
    )`,

    pointerEvents: "none",
  },

  blueCardGlow: {
    position: "absolute",

    top: -70,
    left: "50%",

    transform: "translateX(-50%)",

    width: 190,
    height: 130,

    borderRadius: "50%",

    background: `radial-gradient(
      circle,
      ${C.accent}16,
      transparent 70%
    )`,

    pointerEvents: "none",
  },

  purpleCardGlow: {
    position: "absolute",

    top: -70,
    left: "50%",

    transform: "translateX(-50%)",

    width: 190,
    height: 130,

    borderRadius: "50%",

    background: `radial-gradient(
      circle,
      ${C.purple}18,
      transparent 70%
    )`,

    pointerEvents: "none",
  },

  logoutBtn: {
    background: C.card,

    border: `1px solid ${C.border}`,

    color: C.text,

    borderRadius: 14,

    padding: "12px 16px",
    fontSize: 14,

    cursor: "pointer",

    maxWidth: 1040,
    width: "100%",

    margin: "0 auto",

    transition: "all 0.2s ease",
  },

  page: {
    maxWidth: 1180,
    width: "100%",

    margin: "0 auto",

    padding: isMobile
      ? "28px 16px"
      : "44px 30px",

    minHeight: "100vh",
    background: C.bg,

    fontFamily:
      "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",

    position: "relative",
    zIndex: 1,
  },

  backBtn: {
    background: C.card,

    border: `1px solid ${C.border}`,

    color: C.text,

    borderRadius: 10,

    padding: "8px 18px",

    fontSize: 14,
    cursor: "pointer",

    boxShadow:
      "0 8px 20px rgba(48, 58, 38, 0.06)",
  },

  primaryBtn: {
    background: C.accent,
    color: "#FFFFFF",

    border: 0,
    borderRadius: 14,

    padding: "13px 18px",

    fontWeight: 800,
    cursor: "pointer",
  },

  searchInput: {
    flex: 1,
    minWidth: 260,

    background: "#FFFFFF",

    border: `1px solid ${C.border}`,

    color: C.text,

    borderRadius: 14,

    padding: "13px 16px",

    outline: "none",
  },

  reportList: {
    display: "grid",

    gridTemplateColumns: isMobile
      ? "1fr"
      : "repeat(2, minmax(0, 1fr))",

    gap: 16,
    marginTop: 24,
  },

  reportCard: {
    background: C.card,

    border: `1px solid ${C.border}`,

    borderRadius: 18,
    padding: 20,

    boxShadow:
      "0 12px 30px rgba(48, 58, 38, 0.07)",
  },

  reportTop: {
    display: "flex",

    justifyContent: "space-between",

    gap: 12,

    alignItems: "flex-start",
  },

  miniGrid: {
    display: "grid",

    gridTemplateColumns: "repeat(3, 1fr)",

    gap: 10,
    marginTop: 14,
  },

  miniStat: {
    background: C.softGreen,

    border: `1px solid ${C.border}`,

    borderRadius: 12,
    padding: 12,
  },
};