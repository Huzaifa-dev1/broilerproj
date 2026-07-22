import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";

import { auth, db } from "../../firebase/firebase";

/* =====================================================
   API CONFIGURATION
===================================================== */

const API_BASE_URL = (
  import.meta.env.VITE_FORECAST_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

/* =====================================================
   COLORS
===================================================== */

const COLORS = {
  textSecondary: "#667085",
  surface: "#FFFFFF",
  chart: "#0F766E",
  chartLight: "#5EEAD4",
};

const QUICK_DAY_OPTIONS = [3, 7, 14, 30];

export default function PricePrediction() {
  const navigate = useNavigate();

  const [forecastDays, setForecastDays] = useState(7);
  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [checkingUser, setCheckingUser] = useState(true);

  const [userData, setUserData] = useState(null);
  const [error, setError] = useState("");

  /* =====================================================
     CHECK FIREBASE USER
  ===================================================== */

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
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
        const userSnapshot = await getDoc(doc(db, "users", user.uid));

        if (!userSnapshot.exists()) {
          await signOut(auth);

          navigate("/auth", {
            state: {
              mode: "login",
            },
            replace: true,
          });

          return;
        }

        const data = userSnapshot.data();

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
      } catch (firebaseError) {
        console.error("Firebase user checking error:", firebaseError);

        setError(
          "Unable to verify your account. Please refresh the page and try again."
        );
      } finally {
        setCheckingUser(false);
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  /* =====================================================
     CALL FASTAPI
  ===================================================== */

  const fetchForecast = useCallback(async (selectedDays) => {
    const days = Number(selectedDays);

    if (!Number.isInteger(days) || days < 1 || days > 30) {
      setError("Forecast days must be between 1 and 30.");
      return;
    }

    setLoading(true);
    setError("");

    const controller = new AbortController();

    const timeout = window.setTimeout(() => {
      controller.abort();
    }, 30000);

    try {
      const response = await fetch(
        `${API_BASE_URL}/forecast?days=${days}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        }
      );

      let responseData;

      try {
        responseData = await response.json();
      } catch {
        throw new Error("The API returned an invalid response.");
      }

      if (!response.ok) {
        throw new Error(
          responseData?.detail ||
            responseData?.message ||
            "Unable to generate forecast."
        );
      }

      if (
        !Array.isArray(responseData?.forecast) ||
        responseData.forecast.length === 0
      ) {
        throw new Error("The API did not return forecast results.");
      }

      setResult(responseData);
    } catch (requestError) {
      console.error("Forecast API error:", requestError);

      if (requestError.name === "AbortError") {
        setError(
          "The prediction request took too long. Please try again."
        );
      } else if (requestError instanceof TypeError) {
        setError(
          "Cannot connect to the prediction API. Make sure FastAPI is running on port 8000."
        );
      } else {
        setError(
          requestError.message || "Unable to generate prediction."
        );
      }
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  }, []);

  /* =====================================================
     AUTOMATIC 7-DAY FORECAST
  ===================================================== */

  useEffect(() => {
    if (!checkingUser && userData) {
      fetchForecast(7);
    }
  }, [checkingUser, userData, fetchForecast]);

  /* =====================================================
     FORM FUNCTIONS
  ===================================================== */

  const handleDaysChange = (event) => {
    const value = event.target.value;

    if (value === "") {
      setForecastDays("");
      return;
    }

    setForecastDays(Number(value));
    setError("");
  };

  const runPrediction = async (event) => {
    event.preventDefault();
    await fetchForecast(forecastDays);
  };

  /* =====================================================
     PREPARE CHART DATA
  ===================================================== */

  const chartData = useMemo(() => {
    if (!result) {
      return [];
    }

    const lastKnownPrice = {
      day: formatShortDate(result.last_known_date),
      fullDate: result.last_known_date,
      price: Number(result.last_known_price_pkr),
      pointType: "Last Known Price",
      direction: "ACTUAL",
      confidence: null,
    };

    const forecastPoints = result.forecast.map((item) => ({
      day: formatShortDate(item.date),
      fullDate: item.date,
      price: Number(item.price_pkr),
      pointType: `Forecast Day ${item.day}`,
      direction: item.low_confidence
        ? "UNCERTAIN"
        : item.direction,
      confidence: Number(item.confidence),
    }));

    return [lastKnownPrice, ...forecastPoints];
  }, [result]);

  const finalForecast =
    result?.forecast?.[result.forecast.length - 1] || null;

  const finalPrice =
    result?.summary?.final_price_pkr ??
    finalForecast?.price_pkr ??
    0;

  const netChangePkr =
    result?.summary?.net_change_pkr ??
    Number(finalPrice) -
      Number(result?.last_known_price_pkr || 0);

  const netChangePct =
    result?.summary?.net_change_pct ??
    (Number(result?.last_known_price_pkr) > 0
      ? netChangePkr / Number(result.last_known_price_pkr)
      : 0);

  const forecastPrices =
    result?.forecast?.map((item) => Number(item.price_pkr)) ||
    [];

  const lowestForecast = forecastPrices.length
    ? Math.min(...forecastPrices)
    : 0;

  const highestForecast = forecastPrices.length
    ? Math.max(...forecastPrices)
    : 0;

  const marketStatus = getMarketStatus(netChangePkr);

  /* =====================================================
     PAGE LOADER
  ===================================================== */

  if (checkingUser) {
    return (
      <div className="price-page-font flex min-h-screen items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="page-loader" />

          <p className="text-sm font-semibold text-[#667085]">
            Loading price prediction...
          </p>
        </div>

        <style>{pageStyles}</style>
      </div>
    );
  }

  return (
    <div className="price-page-font relative min-h-screen overflow-hidden bg-white px-4 py-8 text-[#111827] sm:px-6 md:py-12">
      {/* BACKGROUND EFFECTS */}

      <div className="pointer-events-none fixed -right-28 -top-32 h-[420px] w-[420px] rounded-full bg-[#ECFDF5] blur-[120px]" />

      <div className="pointer-events-none fixed -bottom-36 -left-32 h-[400px] w-[400px] rounded-full bg-[#F3F4F6] blur-[120px]" />

      <div className="relative z-10 mx-auto max-w-7xl">
        {/* BACK BUTTON */}

        <button
          type="button"
          onClick={() => navigate("/user/dashboard")}
          className="secondary-dark-button mb-8 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white"
        >
          <span>←</span>
          <span>Back to Dashboard</span>
        </button>

        {/* HEADER */}

        <div className="page-entry mb-9">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2">
                <span className="h-2 w-2 rounded-full bg-[#0F766E]" />

                <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0F766E]">
                  Live AI Market Intelligence
                </span>
              </div>

              <h1 className="mt-5 max-w-3xl text-3xl font-extrabold tracking-[-0.04em] text-[#111827] sm:text-4xl md:text-[46px]">
                Broiler Price Prediction
              </h1>

              <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[#667085]">
                Generate a 1 to 30-day Lahore broiler price forecast
                using the trained LSTM and XGBoost prediction model.
              </p>
            </div>

            <div className="farm-account-card rounded-2xl border border-[#E5E7EB] bg-white px-5 py-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#98A2B3]">
                Farm Account
              </p>

              <div className="mt-2 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-xs font-black text-[#0F766E]">
                  PF
                </div>

                <p className="font-bold text-[#344054]">
                  {userData?.farmName || "Poultry Farm"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* MAIN GRID */}

        <div className="grid gap-7 lg:grid-cols-[0.9fr_1.1fr]">
          {/* INPUT FORM */}

          <form
            onSubmit={runPrediction}
            className="input-panel page-entry-delay rounded-[26px] border border-[#E5E7EB] bg-white p-5 sm:p-7"
          >
            <div className="mb-7 flex items-start justify-between gap-4 border-b border-[#EAECF0] pb-6">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#98A2B3]">
                  API Input
                </p>

                <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-[#1D2939]">
                  Select forecast period
                </h2>

                <p className="mt-1 text-sm leading-6 text-[#667085]">
                  Select how many future days you want the model to
                  predict.
                </p>
              </div>

              <div className="flex h-11 min-w-11 items-center justify-center rounded-2xl bg-[#ECFDF5] px-3 text-xs font-black text-[#0F766E]">
                1–30
              </div>
            </div>

            <Field label="Number of Forecast Days">
              <div className="relative">
                <input
                  type="number"
                  value={forecastDays}
                  onChange={handleDaysChange}
                  min="1"
                  max="30"
                  step="1"
                  className={`${inputClass} pr-16`}
                  required
                />

                <span className="input-unit">Days</span>
              </div>
            </Field>

            {/* QUICK BUTTONS */}

            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#98A2B3]">
                Quick Selection
              </p>

              <div className="mt-3 grid grid-cols-4 gap-2">
                {QUICK_DAY_OPTIONS.map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => {
                      setForecastDays(days);
                      setError("");
                    }}
                    className={`quick-day-button rounded-xl border px-2 py-3 text-sm font-extrabold ${
                      Number(forecastDays) === days
                        ? "border-[#0F766E] bg-[#ECFDF5] text-[#0F766E]"
                        : "border-[#E5E7EB] bg-white text-[#667085]"
                    }`}
                  >
                    {days}D
                  </button>
                ))}
              </div>
            </div>

            {/* RANGE SLIDER */}

            <div className="mt-6">
              <div className="flex items-center justify-between text-xs font-semibold text-[#98A2B3]">
                <span>1 day</span>

                <span>
                  {forecastDays || 0} selected
                </span>

                <span>30 days</span>
              </div>

              <input
                type="range"
                min="1"
                max="30"
                step="1"
                value={forecastDays || 1}
                onChange={handleDaysChange}
                className="forecast-range mt-3 w-full"
              />
            </div>

            {/* INFORMATION */}

            <div className="mt-7 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-black text-[#0F766E]">
                  AI
                </div>

                <div>
                  <p className="text-sm font-bold text-[#115E59]">
                    No additional farm input required
                  </p>

                  <p className="mt-1 text-xs leading-5 text-[#47736E]">
                    Historical prices, feed cost, technical indicators,
                    seasonal events and market conditions are already
                    included inside the trained model.
                  </p>
                </div>
              </div>
            </div>

            {/* ERROR */}

            {error && (
              <div className="mt-5 rounded-2xl border border-[#FECDCA] bg-[#FEF3F2] p-4">
                <p className="text-sm font-bold text-[#B42318]">
                  Prediction Unavailable
                </p>

                <p className="mt-1 text-xs leading-5 text-[#912018]">
                  {error}
                </p>
              </div>
            )}

            {/* SUBMIT */}

            <button
              type="submit"
              disabled={loading}
              className="primary-action-button mt-7 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-4 text-sm font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="button-loader" />

                  <span>
                    Generating {forecastDays}-Day Forecast...
                  </span>
                </>
              ) : (
                <span>Generate Price Forecast</span>
              )}
            </button>

            <p className="mt-4 text-center text-xs text-[#98A2B3]">
              API request:{" "}
              <span className="font-bold">
                /forecast?days={forecastDays || 0}
              </span>
            </p>
          </form>

          {/* RESULTS */}

          <div className="space-y-6">
            {/* MAIN RESULT */}

            <div
              key={result?.generated_at || "empty"}
              className="prediction-output result-animation relative min-h-[300px] overflow-hidden rounded-[26px] border border-[#A7F3D0] bg-white p-6 sm:p-8"
            >
              <div className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full bg-[#ECFDF5] blur-3xl" />

              {loading && !result ? (
                <LoadingResult />
              ) : result ? (
                <div className="relative">
                  <div className="flex items-start justify-between gap-5">
                    <div>
                      <div className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] px-3 py-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#0F766E]" />

                        <p className="text-[11px] font-extrabold uppercase tracking-[0.13em] text-[#0F766E]">
                          {result.horizon_days}-Day Forecast Output
                        </p>
                      </div>

                      <p className="mt-5 text-sm font-semibold text-[#667085]">
                        Final Predicted Broiler Price
                      </p>

                      <div className="mt-2 flex flex-wrap items-end gap-3">
                        <h2 className="text-5xl font-black tracking-[-0.06em] text-[#1D2939] sm:text-6xl">
                          {formatPrice(finalPrice)}
                        </h2>

                        <span className="mb-2 text-sm font-bold text-[#98A2B3]">
                          PKR/KG
                        </span>
                      </div>
                    </div>

                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#ECFDF5] text-xl font-black text-[#0F766E]">
                      {netChangePkr >= 0 ? "↑" : "↓"}
                    </div>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <span
                      className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                        netChangePkr >= 0
                          ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                          : "border-[#FECDCA] bg-[#FEF3F2] text-[#B42318]"
                      }`}
                    >
                      {netChangePkr >= 0 ? "↑" : "↓"}{" "}
                      {formatSignedPrice(netChangePkr)} PKR (
                      {formatPercent(netChangePct)})
                    </span>

                    <span className="rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1.5 text-xs font-bold text-[#475467]">
                      {marketStatus}
                    </span>
                  </div>

                  <div className="mt-7 grid grid-cols-2 gap-3 border-t border-[#EAECF0] pt-5 sm:grid-cols-3">
                    <OutputDetail
                      label="Forecast End Date"
                      value={formatLongDate(finalForecast?.date)}
                    />

                    <OutputDetail
                      label="Last Known Price"
                      value={`${formatPrice(
                        result.last_known_price_pkr
                      )} PKR/KG`}
                    />

                    <OutputDetail
                      label="Last Known Date"
                      value={formatLongDate(result.last_known_date)}
                    />
                  </div>
                </div>
              ) : (
                <EmptyResult />
              )}
            </div>

            {/* SMALL RESULT CARDS */}

            <div className="grid gap-4 sm:grid-cols-3">
              <ResultCard
                title="Lowest Forecast"
                value={result ? formatPrice(lowestForecast) : "—"}
                unit="PKR/KG"
                icon="↓"
              />

              <ResultCard
                title="Highest Forecast"
                value={result ? formatPrice(highestForecast) : "—"}
                unit="PKR/KG"
                icon="↑"
              />

              <ResultCard
                title="Model Accuracy"
                value={
                  result
                    ? formatProbability(result.model_accuracy)
                    : "—"
                }
                unit="Model Score"
                icon="%"
              />
            </div>

            {/* CHART */}

            <div className="chart-panel page-entry-delay-two rounded-[26px] border border-[#E5E7EB] bg-white p-5 sm:p-7">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#98A2B3]">
                    Live API Forecast
                  </p>

                  <h2 className="mt-1 text-xl font-bold text-[#1D2939]">
                    Predicted Price Trend
                  </h2>

                  <p className="mt-1 text-sm text-[#667085]">
                    Last known price followed by predicted prices.
                  </p>
                </div>

                <span className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#0F766E]">
                  PKR/KG
                </span>
              </div>

              <div className="h-64">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={chartData}
                      margin={{
                        top: 10,
                        right: 8,
                        left: -20,
                        bottom: 0,
                      }}
                    >
                      <defs>
                        <linearGradient
                          id="pricePredictionGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor={COLORS.chart}
                            stopOpacity={0.22}
                          />

                          <stop
                            offset="95%"
                            stopColor={COLORS.chart}
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>

                      <XAxis
                        dataKey="day"
                        axisLine={false}
                        tickLine={false}
                        minTickGap={18}
                        tick={{
                          fill: COLORS.textSecondary,
                          fontSize: 11,
                        }}
                      />

                      <YAxis
                        domain={[
                          "dataMin - 15",
                          "dataMax + 15",
                        ]}
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: COLORS.textSecondary,
                          fontSize: 10,
                        }}
                      />

                      <Tooltip content={<PriceTooltip />} />

                      <Area
                        type="monotone"
                        dataKey="price"
                        stroke={COLORS.chart}
                        strokeWidth={3}
                        fill="url(#pricePredictionGradient)"
                        dot={{
                          r: 4,
                          fill: COLORS.chartLight,
                          stroke: COLORS.surface,
                          strokeWidth: 2,
                        }}
                        activeDot={{
                          r: 6,
                          fill: COLORS.surface,
                          stroke: COLORS.chart,
                          strokeWidth: 3,
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-[#D0D5DD] bg-[#F9FAFB]">
                    <p className="px-6 text-center text-sm text-[#98A2B3]">
                      The forecast graph will appear here.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* SUMMARY CARDS */}

        {result && (
          <div className="mt-7 grid gap-4 md:grid-cols-4">
            <SummaryCard
              title="Up Days"
              value={result.summary?.up_days ?? 0}
              text="High-confidence upward signals"
              type="up"
            />

            <SummaryCard
              title="Down Days"
              value={result.summary?.down_days ?? 0}
              text="High-confidence downward signals"
              type="down"
            />

            <SummaryCard
              title="Uncertain Days"
              value={result.summary?.uncertain_days ?? 0}
              text="Signals below confidence level"
              type="uncertain"
            />

            <SummaryCard
              title="Confidence Rule"
              value={formatProbability(
                result.confidence_threshold
              )}
              text="API minimum confidence requirement"
              type="neutral"
            />
          </div>
        )}

        {/* DAILY FORECAST TABLE */}

        <div className="table-panel mt-7 rounded-[26px] border border-[#E5E7EB] bg-white p-5 sm:p-7">
          <div className="mb-6 flex flex-col gap-3 border-b border-[#EAECF0] pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#98A2B3]">
                Complete API Result
              </p>

              <h2 className="mt-1 text-xl font-bold text-[#1D2939]">
                Daily Forecast Details
              </h2>

              <p className="mt-1 text-sm text-[#667085]">
                View price, change, direction and confidence for every
                predicted day.
              </p>
            </div>

            {result && (
              <span className="w-fit rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#0F766E]">
                {result.forecast.length} Days
              </span>
            )}
          </div>

          {result ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] border-separate border-spacing-0">
                <thead>
                  <tr>
                    <TableHeader>Day</TableHeader>
                    <TableHeader>Date</TableHeader>
                    <TableHeader>Price</TableHeader>
                    <TableHeader>Change</TableHeader>
                    <TableHeader>Direction</TableHeader>
                    <TableHeader>Confidence</TableHeader>
                    <TableHeader>RSI / MACD</TableHeader>
                    <TableHeader>Events</TableHeader>
                  </tr>
                </thead>

                <tbody>
                  {result.forecast.map((item) => {
                    const direction = item.low_confidence
                      ? "UNCERTAIN"
                      : item.direction;

                    return (
                      <tr key={`${item.day}-${item.date}`}>
                        <TableCell>
                          <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#F3F4F6] px-2 text-xs font-black text-[#344054]">
                            {item.day}
                          </span>
                        </TableCell>

                        <TableCell>
                          <p className="font-bold text-[#344054]">
                            {formatLongDate(item.date)}
                          </p>
                        </TableCell>

                        <TableCell>
                          <p className="font-black text-[#1D2939]">
                            {formatPrice(item.price_pkr)}
                          </p>

                          <p className="mt-0.5 text-[11px] font-semibold text-[#98A2B3]">
                            PKR/KG
                          </p>
                        </TableCell>

                        <TableCell>
                          <p
                            className={`font-bold ${
                              Number(item.delta_pkr) >= 0
                                ? "text-[#047857]"
                                : "text-[#B42318]"
                            }`}
                          >
                            {formatSignedPrice(item.delta_pkr)} PKR
                          </p>

                          <p className="mt-0.5 text-[11px] font-semibold text-[#98A2B3]">
                            {formatPercent(item.delta_pct)}
                          </p>
                        </TableCell>

                        <TableCell>
                          <DirectionBadge direction={direction} />
                        </TableCell>

                        <TableCell>
                          <p className="font-black text-[#344054]">
                            {formatProbability(item.confidence)}
                          </p>

                          <p className="mt-0.5 text-[11px] font-semibold text-[#98A2B3]">
                            Up {formatProbability(item.prob_up)} · Down{" "}
                            {formatProbability(item.prob_down)}
                          </p>
                        </TableCell>

                        <TableCell>
                          <p className="font-bold text-[#344054]">
                            RSI {formatNumber(item.rsi14, 1)}
                          </p>

                          <p className="mt-0.5 text-[11px] font-semibold text-[#98A2B3]">
                            MACD {formatNumber(item.macd_hist, 2)}
                          </p>
                        </TableCell>

                        <TableCell>
                          <div className="flex max-w-[260px] flex-wrap gap-1.5">
                            {item.events?.length > 0 ? (
                              item.events.map((eventName, index) => (
                                <span
                                  key={`${eventName}-${index}`}
                                  className="rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1 text-[10px] font-bold text-[#667085]"
                                >
                                  {eventName}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs font-semibold text-[#98A2B3]">
                                No major event
                              </span>
                            )}
                          </div>
                        </TableCell>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex min-h-40 items-center justify-center rounded-2xl border border-dashed border-[#D0D5DD] bg-[#F9FAFB]">
              <p className="px-6 text-center text-sm text-[#98A2B3]">
                Forecast details will appear here after prediction.
              </p>
            </div>
          )}
        </div>

        {/* INFORMATION CARDS */}

        <div className="mt-7 grid gap-4 md:grid-cols-3">
          <InformationCard
            icon="L"
            title="LSTM Price Forecast"
            text="The LSTM model studies historical broiler prices to calculate future prices."
          />

          <InformationCard
            icon="X"
            title="XGBoost Direction"
            text="XGBoost predicts whether each upcoming day has an upward or downward direction."
          />

          <InformationCard
            icon="!"
            title="Confidence Detection"
            text="Predictions below the required confidence level are marked as uncertain."
          />
        </div>
      </div>

      <style>{pageStyles}</style>
    </div>
  );
}

/* =====================================================
   COMPONENTS
===================================================== */

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-[#344054]">
        {label}
      </label>

      {children}
    </div>
  );
}

function LoadingResult() {
  return (
    <div className="relative flex min-h-[235px] flex-col items-center justify-center text-center">
      <div className="page-loader" />

      <h2 className="mt-5 text-lg font-bold text-[#1D2939]">
        Loading model forecast
      </h2>

      <p className="mt-2 max-w-sm text-sm leading-6 text-[#667085]">
        The API is calculating future prices and market direction.
      </p>
    </div>
  );
}

function EmptyResult() {
  return (
    <div className="relative flex min-h-[235px] flex-col items-center justify-center text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-lg font-black text-[#0F766E]">
        AI
      </div>

      <h2 className="mt-5 text-lg font-bold text-[#1D2939]">
        No forecast generated
      </h2>

      <p className="mt-2 max-w-sm text-sm leading-6 text-[#667085]">
        Select the number of days and generate a prediction.
      </p>
    </div>
  );
}

function OutputDetail({ label, value }) {
  return (
    <div>
      <p className="text-xs font-semibold text-[#98A2B3]">
        {label}
      </p>

      <p className="mt-1 text-sm font-bold text-[#344054]">
        {value || "—"}
      </p>
    </div>
  );
}

function ResultCard({ title, value, unit, icon }) {
  return (
    <div className="result-small-card rounded-2xl border border-[#E5E7EB] bg-white p-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] font-black text-[#0F766E]">
        {icon}
      </div>

      <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.1em] text-[#98A2B3]">
        {title}
      </p>

      <p className="mt-1 text-2xl font-black text-[#1D2939]">
        {value}
      </p>

      <p className="mt-1 text-xs font-medium text-[#98A2B3]">
        {unit}
      </p>
    </div>
  );
}

function SummaryCard({ title, value, text, type }) {
  const styles = {
    up: "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]",
    down: "border-[#FECDCA] bg-[#FEF3F2] text-[#B42318]",
    uncertain:
      "border-[#FEDF89] bg-[#FFFAEB] text-[#B54708]",
    neutral:
      "border-[#D0D5DD] bg-[#F9FAFB] text-[#475467]",
  };

  return (
    <div className="information-card rounded-2xl border border-[#E5E7EB] bg-white p-5">
      <div
        className={`inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border px-3 text-lg font-black ${
          styles[type] || styles.neutral
        }`}
      >
        {value}
      </div>

      <h3 className="mt-4 font-bold text-[#1D2939]">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-[#667085]">
        {text}
      </p>
    </div>
  );
}

function InformationCard({ icon, title, text }) {
  return (
    <div className="information-card rounded-2xl border border-[#E5E7EB] bg-white p-5">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-sm font-black text-[#0F766E]">
        {icon}
      </div>

      <h3 className="mt-4 font-bold text-[#0F766E]">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-[#667085]">
        {text}
      </p>
    </div>
  );
}

function DirectionBadge({ direction }) {
  const badgeStyles = {
    UP: "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]",
    DOWN: "border-[#FECDCA] bg-[#FEF3F2] text-[#B42318]",
    UNCERTAIN:
      "border-[#FEDF89] bg-[#FFFAEB] text-[#B54708]",
  };

  const directionIcon = {
    UP: "↑",
    DOWN: "↓",
    UNCERTAIN: "?",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-extrabold ${
        badgeStyles[direction] || badgeStyles.UNCERTAIN
      }`}
    >
      <span>{directionIcon[direction] || "?"}</span>
      <span>{direction}</span>
    </span>
  );
}

function TableHeader({ children }) {
  return (
    <th className="border-b border-[#EAECF0] bg-[#F9FAFB] px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#98A2B3] first:rounded-tl-xl last:rounded-tr-xl">
      {children}
    </th>
  );
}

function TableCell({ children }) {
  return (
    <td className="border-b border-[#F2F4F7] px-4 py-4 align-top text-sm">
      {children}
    </td>
  );
}

function PriceTooltip({ active, payload }) {
  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0].payload;

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-[0_12px_30px_rgba(16,24,40,0.14)]">
      <p className="text-xs font-medium text-[#98A2B3]">
        {item.pointType}
      </p>

      <p className="mt-1 text-xs font-semibold text-[#667085]">
        {formatLongDate(item.fullDate)}
      </p>

      <p className="mt-2 font-extrabold text-[#0F766E]">
        {formatPrice(item.price)} PKR/KG
      </p>

      {item.confidence !== null && (
        <p className="mt-1 text-xs font-semibold text-[#667085]">
          {item.direction} · {formatProbability(item.confidence)}
        </p>
      )}
    </div>
  );
}

/* =====================================================
   FORMAT FUNCTIONS
===================================================== */

function formatPrice(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return number.toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatSignedPrice(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0";
  }

  const formatted = Math.abs(number).toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  return number >= 0 ? `+${formatted}` : `-${formatted}`;
}

function formatProbability(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return `${(number * 100).toFixed(1)}%`;
}

function formatPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0%";
  }

  const percentage = number * 100;

  return `${percentage >= 0 ? "+" : ""}${percentage.toFixed(2)}%`;
}

function formatNumber(value, decimals = 2) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return number.toFixed(decimals);
}

function formatShortDate(dateValue) {
  if (!dateValue) {
    return "";
  }

  const date = new Date(`${dateValue}T00:00:00`);

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatLongDate(dateValue) {
  if (!dateValue) {
    return "—";
  }

  const date = new Date(`${dateValue}T00:00:00`);

  return date.toLocaleDateString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getMarketStatus(netChange) {
  const value = Number(netChange);

  if (value > 2) {
    return "Expected Increase";
  }

  if (value < -2) {
    return "Expected Decrease";
  }

  return "Mostly Stable";
}

const inputClass =
  "modern-price-input mt-2 w-full rounded-xl border border-[#D0D5DD] bg-white px-4 py-3.5 text-[#101828] outline-none placeholder:text-[#98A2B3]";

/* =====================================================
   PAGE CSS
===================================================== */

const pageStyles = `
  .price-page-font {
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      Roboto,
      Helvetica,
      Arial,
      sans-serif;
  }

  .input-unit {
    position: absolute;
    right: 16px;
    top: 54%;
    transform: translateY(-50%);
    font-size: 11px;
    font-weight: 700;
    color: #98A2B3;
    pointer-events: none;
  }

  @keyframes pageEntrance {
    from {
      opacity: 0;
      transform: translateY(18px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes resultEntrance {
    0% {
      opacity: 0;
      transform: translateY(12px) scale(0.97);
    }

    55% {
      transform: translateY(-4px) scale(1.01);
    }

    100% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @keyframes loadingRotation {
    from {
      transform: rotate(0deg);
    }

    to {
      transform: rotate(360deg);
    }
  }

  @keyframes buttonProcessing {
    0% {
      box-shadow: 0 8px 22px rgba(15, 118, 110, 0.18);
    }

    50% {
      box-shadow: 0 14px 34px rgba(15, 118, 110, 0.32);
    }

    100% {
      box-shadow: 0 8px 22px rgba(15, 118, 110, 0.18);
    }
  }

  .page-entry {
    animation:
      pageEntrance
      0.55s
      cubic-bezier(0.22, 1, 0.36, 1)
      both;
  }

  .page-entry-delay {
    animation:
      pageEntrance
      0.62s
      0.08s
      cubic-bezier(0.22, 1, 0.36, 1)
      both;
  }

  .page-entry-delay-two {
    animation:
      pageEntrance
      0.62s
      0.16s
      cubic-bezier(0.22, 1, 0.36, 1)
      both;
  }

  .input-panel,
  .prediction-output,
  .chart-panel,
  .table-panel,
  .farm-account-card {
    box-shadow:
      0 1px 2px rgba(16, 24, 40, 0.04),
      0 12px 34px rgba(16, 24, 40, 0.07);
  }

  .secondary-dark-button {
    background: #1F2937;
    box-shadow: 0 7px 18px rgba(17, 24, 39, 0.16);

    transition:
      transform 0.22s ease,
      background 0.22s ease,
      box-shadow 0.22s ease;
  }

  .secondary-dark-button:hover {
    background: #111827;
    transform: translateY(-2px);
    box-shadow: 0 11px 24px rgba(17, 24, 39, 0.22);
  }

  .secondary-dark-button:active {
    transform: translateY(0) scale(0.98);
  }

  .primary-action-button {
    background:
      linear-gradient(
        135deg,
        #0F766E,
        #115E59
      );

    box-shadow: 0 8px 22px rgba(15, 118, 110, 0.22);

    transition:
      transform 0.24s ease,
      box-shadow 0.24s ease,
      filter 0.24s ease;
  }

  .primary-action-button:hover:not(:disabled) {
    transform: translateY(-3px);
    filter: brightness(1.04);
    box-shadow: 0 14px 34px rgba(15, 118, 110, 0.30);
  }

  .primary-action-button:active:not(:disabled) {
    transform: translateY(0) scale(0.985);
  }

  .primary-action-button:disabled {
    animation:
      buttonProcessing
      1.25s
      ease-in-out
      infinite;
  }

  .modern-price-input {
    transition:
      transform 0.22s ease,
      border-color 0.22s ease,
      box-shadow 0.22s ease;
  }

  .modern-price-input:hover {
    transform: translateY(-2px);
    border-color: #5EEAD4;
    box-shadow: 0 7px 18px rgba(15, 118, 110, 0.08);
  }

  .modern-price-input:focus {
    transform: translateY(-2px);
    border-color: #0F766E;

    box-shadow:
      0 0 0 4px #ECFDF5,
      0 8px 20px rgba(15, 118, 110, 0.12);
  }

  .quick-day-button {
    transition:
      transform 0.2s ease,
      border-color 0.2s ease,
      box-shadow 0.2s ease;
  }

  .quick-day-button:hover {
    transform: translateY(-2px);
    border-color: #5EEAD4;
    box-shadow: 0 6px 16px rgba(15, 118, 110, 0.08);
  }

  .forecast-range {
    appearance: none;
    height: 7px;
    border-radius: 9999px;
    background: #D1FAE5;
    outline: none;
    cursor: pointer;
  }

  .forecast-range::-webkit-slider-thumb {
    appearance: none;
    width: 21px;
    height: 21px;
    border-radius: 9999px;
    background: #0F766E;
    border: 4px solid #FFFFFF;
    box-shadow: 0 2px 8px rgba(15, 118, 110, 0.35);
  }

  .forecast-range::-moz-range-thumb {
    width: 21px;
    height: 21px;
    border-radius: 9999px;
    background: #0F766E;
    border: 4px solid #FFFFFF;
    box-shadow: 0 2px 8px rgba(15, 118, 110, 0.35);
  }

  .result-animation {
    animation:
      resultEntrance
      0.55s
      cubic-bezier(0.22, 1, 0.36, 1)
      both;
  }

  .result-small-card,
  .information-card {
    box-shadow:
      0 1px 2px rgba(16, 24, 40, 0.04),
      0 7px 20px rgba(16, 24, 40, 0.05);

    transition:
      transform 0.25s ease,
      border-color 0.25s ease,
      box-shadow 0.25s ease;
  }

  .result-small-card:hover,
  .information-card:hover {
    transform: translateY(-4px);
    border-color: #A7F3D0;

    box-shadow:
      0 4px 10px rgba(16, 24, 40, 0.07),
      0 14px 30px rgba(16, 24, 40, 0.08);
  }

  .prediction-output {
    transition:
      transform 0.3s ease,
      border-color 0.3s ease,
      box-shadow 0.3s ease;
  }

  .prediction-output:hover {
    transform: translateY(-3px);
    border-color: #6EE7B7;

    box-shadow:
      0 4px 12px rgba(16, 24, 40, 0.07),
      0 18px 38px rgba(15, 118, 110, 0.10);
  }

  .page-loader {
    width: 40px;
    height: 40px;
    border-radius: 9999px;
    border: 4px solid #ECFDF5;
    border-top-color: #0F766E;

    animation:
      loadingRotation
      0.8s
      linear
      infinite;
  }

  .button-loader {
    width: 17px;
    height: 17px;
    border-radius: 9999px;
    border: 2px solid rgba(255, 255, 255, 0.45);
    border-top-color: #FFFFFF;

    animation:
      loadingRotation
      0.7s
      linear
      infinite;
  }

  tbody tr {
    transition: background 0.2s ease;
  }

  tbody tr:hover {
    background: #FAFFFD;
  }
`;