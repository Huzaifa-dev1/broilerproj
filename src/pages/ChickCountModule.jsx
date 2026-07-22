import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  onAuthStateChanged,
  signOut,
} from "firebase/auth";

import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";

import { useNavigate } from "react-router-dom";

import {
  auth,
  db,
} from "../firebase/firebase";

const ROBOFLOW_ENDPOINT =
  "/roboflow/fam-world/workflows/detect-count-and-visualize";

const API_KEY = "DOzfEStuNNz83MvnY7KQ";

const HISTORY_LIMIT = 5;

function stripDataUrlPrefix(dataUrl) {
  const idx = dataUrl.indexOf(",");

  return idx >= 0
    ? dataUrl.slice(idx + 1)
    : dataUrl;
}

function findFirstCount(obj) {
  try {
    if (
      obj?.outputs?.[0]
        ?.count_objects != null
    ) {
      return obj.outputs[0]
        .count_objects;
    }
  } catch {}

  return null;
}

function getAnnotatedImageFromResult(
  obj
) {
  try {
    const out =
      obj?.outputs?.[0]
        ?.output_image;

    if (!out) {
      return null;
    }

    if (
      typeof out.value ===
        "string" &&
      out.value.startsWith(
        "data:image/"
      )
    ) {
      return out.value;
    }

    if (
      typeof out.value ===
        "string" &&
      out.type === "base64"
    ) {
      return `data:image/jpeg;base64,${out.value}`;
    }
  } catch {}

  return null;
}

function makeLabel(
  mode,
  fileName,
  url
) {
  if (mode === "upload") {
    return fileName
      ? `Upload: ${fileName}`
      : "Upload";
  }

  return url
    ? `URL: ${url}`
    : "URL";
}

export default function ChickCountModule() {
  const navigate = useNavigate();

  const [uid, setUid] =
    useState(null);

  const [mode, setMode] =
    useState("upload");

  const [file, setFile] =
    useState(null);

  const [imageUrl, setImageUrl] =
    useState("");

  const [preview, setPreview] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  const [
    authLoading,
    setAuthLoading,
  ] = useState(true);

  const [error, setError] =
    useState("");

  const [result, setResult] =
    useState(null);

  const [history, setHistory] =
    useState([]);

  const cameraInputRef =
    useRef(null);

  useEffect(() => {
    const unsub =
      onAuthStateChanged(
        auth,
        async (user) => {
          if (!user) {
            navigate("/auth", {
              state: {
                mode: "login",
              },
            });

            return;
          }

          setUid(user.uid);

          await loadHistory(
            user.uid
          );

          setAuthLoading(false);
        }
      );

    return () => unsub();
  }, [navigate]);

  const loadHistory = async (
    userId
  ) => {
    const q = query(
      collection(
        db,
        "users",
        userId,
        "chickCounts"
      ),
      orderBy(
        "createdAt",
        "desc"
      ),
      limit(HISTORY_LIMIT)
    );

    const snap =
      await getDocs(q);

    const data =
      snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));

    setHistory(data);
  };

  const count = useMemo(
    () =>
      result
        ? findFirstCount(result)
        : null,
    [result]
  );

  const annotatedImage =
    useMemo(
      () =>
        result
          ? getAnnotatedImageFromResult(
              result
            )
          : null,
      [result]
    );

  const onPickFile = (e) => {
    const f =
      e.target.files?.[0];

    setError("");
    setResult(null);
    setFile(f || null);

    if (!f) {
      setPreview("");
      return;
    }

    setPreview(
      URL.createObjectURL(f)
    );
  };

  const onPickFromCamera = (
    e
  ) => {
    const f =
      e.target.files?.[0];

    setError("");
    setResult(null);
    setFile(f || null);

    if (!f) {
      setPreview("");
      return;
    }

    setPreview(
      URL.createObjectURL(f)
    );

    e.target.value = "";
  };

  const saveRecordToFirebase =
    async (record) => {
      if (!uid) {
        return;
      }

      await addDoc(
        collection(
          db,
          "users",
          uid,
          "chickCounts"
        ),
        {
          ...record,
          createdAt:
            serverTimestamp(),
          updatedAt:
            serverTimestamp(),
          changeStatus:
            "created_by_user",
        }
      );

      await loadHistory(uid);
    };

  const runChickCount =
    async () => {
      setError("");
      setResult(null);

      if (!uid) {
        alert(
          "Please login again."
        );

        return;
      }

      try {
        setBusy(true);

        let inputsImage = null;
        let label = "";
        let inputPreview = "";

        if (mode === "url") {
          if (!imageUrl.trim()) {
            throw new Error(
              "Please paste an image URL."
            );
          }

          inputsImage = {
            type: "url",
            value:
              imageUrl.trim(),
          };

          label = makeLabel(
            "url",
            "",
            imageUrl.trim()
          );

          inputPreview =
            imageUrl.trim();
        } else {
          if (!file) {
            throw new Error(
              "Please upload an image first."
            );
          }

          const base64 =
            await new Promise(
              (
                resolve,
                reject
              ) => {
                const reader =
                  new FileReader();

                reader.onload =
                  () =>
                    resolve(
                      reader.result
                    );

                reader.onerror =
                  () =>
                    reject(
                      new Error(
                        "Failed to read image file."
                      )
                    );

                reader.readAsDataURL(
                  file
                );
              }
            );

          inputsImage = {
            type: "base64",
            value:
              stripDataUrlPrefix(
                String(base64)
              ),
          };

          label = makeLabel(
            "upload",
            file.name,
            ""
          );

          inputPreview =
            String(base64);
        }

        const response =
          await fetch(
            ROBOFLOW_ENDPOINT,
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body: JSON.stringify(
                {
                  api_key:
                    API_KEY,

                  inputs: {
                    image:
                      inputsImage,
                  },
                }
              ),
            }
          );

        const data =
          await response.json();

        if (!response.ok) {
          const msg =
            data?.message ||
            data?.error ||
            `Request failed (${response.status})`;

          throw new Error(msg);
        }

        setResult(data);

        const record = {
          mode,
          label,

          count:
            findFirstCount(
              data
            ),

          inputPreview,

          annotatedPreview:
            getAnnotatedImageFromResult(
              data
            ) || "",

          rawResponse: data,
        };

        await saveRecordToFirebase(
          record
        );
      } catch (err) {
        setError(
          err?.message ||
            "Something went wrong."
        );
      } finally {
        setBusy(false);
      }
    };

  const resetCurrent = () => {
    setFile(null);
    setImageUrl("");
    setPreview("");
    setResult(null);
    setError("");
  };

  const openRecord = (rec) => {
    setResult({
      __fromHistory: true,

      count_objects:
        rec.count,

      inputPreview:
        rec.inputPreview,

      annotatedPreview:
        rec.annotatedPreview,

      label: rec.label,
    });

    setError("");
    setBusy(false);
  };

  const historyCount =
    result?.__fromHistory
      ? result?.count_objects
      : count;

  const historyAnnotated =
    result?.__fromHistory
      ? result?.annotatedPreview
      : annotatedImage;

  const historyInputPreview =
    result?.__fromHistory
      ? result?.inputPreview
      : preview;

  if (authLoading) {
    return (
      <div className="chick-module-font min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="loading-spinner" />

          <p className="text-sm font-semibold text-[#667069]">
            Loading chick count
            module...
          </p>
        </div>

        <style>
          {pageStyles}
        </style>
      </div>
    );
  }

  return (
    <div className="chick-module-font relative min-h-screen overflow-hidden bg-white text-[#1e2721]">
      {/* LIGHT BACKGROUND EFFECTS */}

      <div className="pointer-events-none absolute -top-24 -right-20 h-[360px] w-[360px] rounded-full bg-[#e7f0e5] blur-[90px]" />

      <div className="pointer-events-none absolute top-[42%] -left-32 h-[330px] w-[330px] rounded-full bg-[#fff0dc] blur-[100px]" />

      <div className="pointer-events-none absolute bottom-0 right-[18%] h-[260px] w-[260px] rounded-full bg-[#eef1e5] blur-[100px]" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12">
        {/* BACK BUTTON */}

        <button
          onClick={() =>
            navigate(
              "/user/dashboard"
            )
          }
          className="modern-secondary-button mb-7 inline-flex items-center gap-2 rounded-xl border border-[#dfe5dc] bg-white px-4 py-2.5 text-sm font-semibold text-[#3f4942] shadow-[0_3px_12px_rgba(48,65,52,0.06)]"
        >
          <span className="text-base">
            ←
          </span>

          <span>
            Back to Dashboard
          </span>
        </button>

        {/* PAGE HEADER */}

        <header className="page-enter mb-9">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d8e6d8] bg-[#f1f6ef] px-3.5 py-2">
            <span className="h-2 w-2 rounded-full bg-[#53785b]" />

            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#486a50]">
              AI Poultry Monitoring
            </p>
          </div>

          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-[-0.04em] text-[#18211b] sm:text-4xl md:text-[42px]">
            Chick Count from
            Image
          </h1>

          <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[#68726b]">
            Upload a poultry image
            or use a direct image URL.
            The detection result and
            recent records are stored
            privately in your Firebase
            account.
          </p>
        </header>

        {/* MAIN WORKSPACE */}

        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[0.92fr_1.08fr]">
          {/* INPUT PANEL */}

          <section className="workspace-card page-enter-delay rounded-[26px] border border-[#e1e7df] bg-white p-5 sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-[#edf0ec] pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#758078]">
                  Step 1
                </p>

                <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-[#1d261f]">
                  Select an input
                  image
                </h2>

                <p className="mt-1 text-sm text-[#747d77]">
                  Upload, capture or
                  paste an image URL.
                </p>
              </div>

              <button
                onClick={
                  resetCurrent
                }
                className="modern-secondary-button rounded-xl border border-[#dfe5dc] bg-white px-3.5 py-2 text-sm font-semibold text-[#57615a]"
              >
                Reset
              </button>
            </div>

            {/* MODE BUTTONS */}

            <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-[#f3f5f2] p-1.5">
              <button
                onClick={() => {
                  setMode(
                    "upload"
                  );

                  setError("");
                  setResult(null);
                }}
                className={`mode-button rounded-xl px-4 py-3 text-sm font-bold ${
                  mode === "upload"
                    ? "mode-button-active"
                    : "text-[#667069]"
                }`}
              >
                Upload Image
              </button>

              <button
                onClick={() => {
                  setMode("url");

                  setError("");
                  setResult(null);
                }}
                className={`mode-button rounded-xl px-4 py-3 text-sm font-bold ${
                  mode === "url"
                    ? "mode-button-active"
                    : "text-[#667069]"
                }`}
              >
                Use Image URL
              </button>
            </div>

            {mode === "upload" ? (
              <div className="mt-6">
                {/* FILE INPUT CARD */}

                <label className="upload-drop-card block cursor-pointer rounded-[22px] border border-dashed border-[#bdcbbb] bg-[#f8faf7] p-5 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e9f1e7] text-2xl">
                    📷
                  </div>

                  <p className="mt-3 text-sm font-bold text-[#273129]">
                    Choose poultry
                    image
                  </p>

                  <p className="mt-1 text-xs leading-5 text-[#7a847c]">
                    Select JPG, PNG,
                    WEBP or another
                    supported image
                    format.
                  </p>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={
                      onPickFile
                    }
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() =>
                    cameraInputRef.current?.click()
                  }
                  className="modern-secondary-button mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#dfe5dc] bg-white px-4 py-3 text-sm font-bold text-[#465149]"
                >
                  <span>📸</span>

                  <span>
                    Use Camera
                  </span>
                </button>

                <input
                  ref={
                    cameraInputRef
                  }
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={
                    onPickFromCamera
                  }
                  className="hidden"
                />

                {/* INPUT PREVIEW */}

                <div className="preview-box mt-5 overflow-hidden rounded-[20px] border border-[#e2e7e1] bg-[#fafbf9]">
                  <div className="flex items-center justify-between border-b border-[#e8ece7] bg-white px-4 py-3">
                    <span className="text-sm font-semibold text-[#4d5850]">
                      Image preview
                    </span>

                    {file && (
                      <span className="max-w-[180px] truncate text-xs text-[#899189]">
                        {file.name}
                      </span>
                    )}
                  </div>

                  {preview ? (
                    <div className="image-result-enter bg-[#f5f7f4] p-3">
                      <img
                        src={
                          preview
                        }
                        alt="Preview"
                        className="h-[300px] w-full rounded-xl object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex min-h-[220px] flex-col items-center justify-center px-6 py-10 text-center">
                      <div className="text-3xl opacity-70">
                        🖼️
                      </div>

                      <p className="mt-3 text-sm font-semibold text-[#69736c]">
                        No image
                        selected
                      </p>

                      <p className="mt-1 text-xs text-[#919891]">
                        Your selected
                        image will
                        appear here.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-6">
                <label className="block text-sm font-semibold text-[#3f4942]">
                  Image URL
                </label>

                <div className="mt-2">
                  <input
                    value={imageUrl}
                    onChange={(e) =>
                      setImageUrl(
                        e.target.value
                      )
                    }
                    placeholder="https://example.com/chicks.jpg"
                    className="modern-input w-full rounded-xl border border-[#d9e0d8] bg-white px-4 py-3.5 text-[#202922] outline-none placeholder:text-[#9ba39c]"
                  />
                </div>

                <div className="mt-3 rounded-xl border border-[#eee2cf] bg-[#fff9f0] px-4 py-3">
                  <p className="text-xs leading-5 text-[#7b674d]">
                    Make sure the URL
                    opens directly as
                    an image in your
                    browser.
                  </p>
                </div>
              </div>
            )}

            {/* RUN BUTTON */}

            <button
              onClick={runChickCount}
              disabled={busy}
              className="primary-action-button mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <>
                  <span className="button-spinner" />

                  <span>
                    Processing...
                  </span>
                </>
              ) : (
                <>
                  <span>✨</span>

                  <span>
                    Run Chick Count
                  </span>
                </>
              )}
            </button>

            {/* ERROR */}

            {error && (
              <div className="error-enter mt-5 rounded-2xl border border-[#efc3be] bg-[#fff4f2] p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fce4e1]">
                    !
                  </div>

                  <div>
                    <div className="text-sm font-bold text-[#a83d34]">
                      Error
                    </div>

                    <div className="mt-1 text-sm leading-6 text-[#87534e]">
                      {error}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* OUTPUT PANEL */}

          <section className="output-panel page-enter-delay-two overflow-hidden rounded-[26px] border border-[#dce5da] bg-white">
            <div className="flex items-center justify-between border-b border-[#e7ece6] bg-[#fbfcfa] px-5 py-5 sm:px-7">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#758078]">
                  Step 2
                </p>

                <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-[#1d261f]">
                  Detection output
                </h2>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#edf4ea] text-xl">
                📊
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-7">
              {/* COUNT OUTPUT BOX */}

              <div
                key={
                  historyCount ??
                  "empty-count"
                }
                className="count-output-box result-count-enter relative overflow-hidden rounded-[22px] border border-[#d9e6d7] bg-[#f5f9f3] p-6"
              >
                <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#dfeadb] blur-3xl" />

                <div className="relative">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[#5c685f]">
                      Detected Count
                    </p>

                    <span className="rounded-full border border-[#d1e1cf] bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#52705a]">
                      AI Result
                    </span>
                  </div>

                  <div className="mt-4 flex items-end gap-3">
                    <p className="text-5xl font-extrabold tracking-[-0.05em] text-[#253d2b] sm:text-6xl">
                      {historyCount !==
                        null &&
                      historyCount !==
                        undefined
                        ? historyCount
                        : "—"}
                    </p>

                    <p className="mb-2 text-sm font-semibold text-[#738078]">
                      chicks detected
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-2 border-t border-[#dfe8dc] pt-4">
                    <span className="h-2 w-2 rounded-full bg-[#5f8a68]" />

                    <p className="text-xs text-[#718077]">
                      Saved to
                      Firebase under
                      your account.
                    </p>
                  </div>
                </div>
              </div>

              {/* INPUT RESULT */}

              <OutputImageBox
                title="Input Image Preview"
                image={
                  historyInputPreview
                }
                alt="Input Result"
                emptyText="No input preview."
                maxHeight="280px"
              />

              {/* ANNOTATED RESULT */}

              <OutputImageBox
                title="Visualized / Annotated Image"
                image={
                  historyAnnotated
                }
                alt="Annotated Result"
                emptyText="No annotated image found in response."
                maxHeight="360px"
              />

              {/* HISTORY */}

              <div className="overflow-hidden rounded-[20px] border border-[#e0e6df] bg-white">
                <div className="flex items-center justify-between border-b border-[#e9ede8] bg-[#fafbf9] px-4 py-3.5">
                  <div>
                    <p className="text-sm font-bold text-[#39443c]">
                      Recent Firebase
                      Records
                    </p>

                    <p className="mt-0.5 text-xs text-[#8a938b]">
                      Select a record
                      to view its
                      result.
                    </p>
                  </div>

                  <span className="rounded-full bg-[#edf2eb] px-3 py-1 text-xs font-bold text-[#607066]">
                    {history.length}/5
                  </span>
                </div>

                {history.length ===
                0 ? (
                  <div className="flex min-h-[130px] flex-col items-center justify-center p-5 text-center">
                    <div className="text-2xl">
                      📂
                    </div>

                    <p className="mt-2 text-sm font-semibold text-[#68736b]">
                      No records yet
                    </p>

                    <p className="mt-1 text-xs text-[#939a94]">
                      Run chick count
                      to save history.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 p-3">
                    {history.map(
                      (rec) => (
                        <button
                          key={
                            rec.id
                          }
                          onClick={() =>
                            openRecord(
                              rec
                            )
                          }
                          className="history-record w-full rounded-2xl border border-[#e2e7e1] bg-white p-3.5 text-left"
                        >
                          <div className="flex items-center gap-3">
                            <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-[#e0e6df] bg-[#f4f6f3]">
                              {rec.inputPreview ? (
                                <img
                                  src={
                                    rec.inputPreview
                                  }
                                  alt="thumb"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-lg">
                                  🖼️
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-bold text-[#354038]">
                                {
                                  rec.label
                                }
                              </div>

                              <div className="mt-1 text-xs text-[#899189]">
                                {rec.createdAt
                                  ?.toDate
                                  ? rec.createdAt
                                      .toDate()
                                      .toLocaleString()
                                  : "Just now"}
                              </div>
                            </div>

                            <div className="flex h-10 min-w-10 items-center justify-center rounded-xl bg-[#edf4ea] px-3 text-sm font-extrabold text-[#43604a]">
                              {rec.count ??
                                "—"}
                            </div>
                          </div>
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>

              {/* JSON */}

              <details className="overflow-hidden rounded-[20px] border border-[#e0e6df] bg-white">
                <summary className="cursor-pointer bg-[#fafbf9] px-4 py-4 text-sm font-bold text-[#455048] transition hover:bg-[#f4f6f3]">
                  Raw JSON Response
                </summary>

                <pre className="max-h-[280px] overflow-auto border-t border-[#e9ede8] bg-[#f7f8f6] p-4 text-xs leading-6 text-[#556059]">
                  {result &&
                  !result.__fromHistory
                    ? JSON.stringify(
                        result,
                        null,
                        2
                      )
                    : "—"}
                </pre>
              </details>
            </div>
          </section>
        </div>
      </div>

      <style>
        {pageStyles}
      </style>
    </div>
  );
}

function OutputImageBox({
  title,
  image,
  alt,
  emptyText,
  maxHeight,
}) {
  return (
    <div className="output-image-card overflow-hidden rounded-[20px] border border-[#e0e6df] bg-white">
      <div className="flex items-center justify-between border-b border-[#e9ede8] bg-[#fafbf9] px-4 py-3.5">
        <p className="text-sm font-bold text-[#455048]">
          {title}
        </p>

        <span className="h-2 w-2 rounded-full bg-[#819887]" />
      </div>

      {image ? (
        <div className="image-result-enter bg-[#f6f8f5] p-3">
          <img
            src={image}
            alt={alt}
            className="w-full rounded-xl object-contain"
            style={{
              maxHeight,
            }}
          />
        </div>
      ) : (
        <div className="flex min-h-[170px] flex-col items-center justify-center px-6 py-10 text-center">
          <div className="text-3xl opacity-60">
            🖼️
          </div>

          <p className="mt-3 text-sm font-semibold text-[#707a73]">
            {emptyText}
          </p>
        </div>
      )}
    </div>
  );
}

const pageStyles = `
  .chick-module-font {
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

  @keyframes pageEnter {
    from {
      opacity: 0;
      transform: translateY(18px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes resultCountEnter {
    0% {
      opacity: 0;
      transform: translateY(10px) scale(0.97);
    }

    55% {
      transform: translateY(-4px) scale(1.015);
    }

    100% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @keyframes imageResultEnter {
    from {
      opacity: 0;
      transform: scale(0.975);
      filter: blur(3px);
    }

    to {
      opacity: 1;
      transform: scale(1);
      filter: blur(0);
    }
  }

  @keyframes errorEnter {
    from {
      opacity: 0;
      transform: translateY(-8px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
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

  @keyframes buttonPulse {
    0% {
      box-shadow:
        0 8px 20px
        rgba(63, 96, 70, 0.18);
    }

    50% {
      box-shadow:
        0 12px 30px
        rgba(63, 96, 70, 0.30);
    }

    100% {
      box-shadow:
        0 8px 20px
        rgba(63, 96, 70, 0.18);
    }
  }

  .page-enter {
    animation:
      pageEnter
      0.55s
      cubic-bezier(
        0.22,
        1,
        0.36,
        1
      )
      both;
  }

  .page-enter-delay {
    animation:
      pageEnter
      0.65s
      0.08s
      cubic-bezier(
        0.22,
        1,
        0.36,
        1
      )
      both;
  }

  .page-enter-delay-two {
    animation:
      pageEnter
      0.65s
      0.16s
      cubic-bezier(
        0.22,
        1,
        0.36,
        1
      )
      both;
  }

  .workspace-card {
    box-shadow:
      0 1px 2px
        rgba(37, 49, 40, 0.04),
      0 14px 38px
        rgba(37, 49, 40, 0.08);

    backdrop-filter:
      blur(16px);
  }

  .output-panel {
    box-shadow:
      0 1px 2px
        rgba(37, 49, 40, 0.04),
      0 18px 45px
        rgba(37, 49, 40, 0.09);

    backdrop-filter:
      blur(16px);
  }

  .modern-secondary-button {
    transition:
      transform 0.22s ease,
      border-color 0.22s ease,
      background 0.22s ease,
      color 0.22s ease,
      box-shadow 0.22s ease;
  }

  .modern-secondary-button:hover {
    transform:
      translateY(-2px);
    border-color:
      #a9b9aa;
    background:
      #f8faf7;
    color:
      #2f4e36;
    box-shadow:
      0 7px 18px
      rgba(46, 66, 50, 0.10);
  }

  .modern-secondary-button:active {
    transform:
      translateY(0)
      scale(0.98);
  }

  .mode-button {
    transition:
      background 0.22s ease,
      color 0.22s ease,
      box-shadow 0.22s ease,
      transform 0.22s ease;
  }

  .mode-button:hover {
    transform:
      translateY(-1px);
  }

  .mode-button-active {
    background:
      #ffffff;
    color:
      #304d36;
    box-shadow:
      0 3px 12px
      rgba(44, 63, 48, 0.10);
  }

  .upload-drop-card {
    transition:
      transform 0.25s ease,
      border-color 0.25s ease,
      background 0.25s ease,
      box-shadow 0.25s ease;
  }

  .upload-drop-card:hover {
    transform:
      translateY(-3px);
    border-color:
      #86a089;
    background:
      #f4f8f2;
    box-shadow:
      0 12px 26px
      rgba(50, 74, 55, 0.10);
  }

  .upload-drop-card:active {
    transform:
      translateY(0)
      scale(0.99);
  }

  .modern-input {
    transition:
      transform 0.22s ease,
      border-color 0.22s ease,
      box-shadow 0.22s ease,
      background 0.22s ease;
  }

  .modern-input:hover {
    transform:
      translateY(-2px);
    border-color:
      #a9b9aa;
    box-shadow:
      0 7px 18px
      rgba(46, 66, 50, 0.08);
  }

  .modern-input:focus {
    transform:
      translateY(-2px);
    border-color:
      #62806a;
    background:
      #ffffff;
    box-shadow:
      0 0 0 4px
        #edf4ea,
      0 8px 20px
        rgba(56, 84, 62, 0.12);
  }

  .primary-action-button {
    background:
      linear-gradient(
        135deg,
        #365b3e,
        #567c5e
      );

    box-shadow:
      0 8px 20px
      rgba(63, 96, 70, 0.22);

    transition:
      transform 0.25s ease,
      box-shadow 0.25s ease,
      filter 0.25s ease;
  }

  .primary-action-button:hover:not(:disabled) {
    transform:
      translateY(-3px);
    filter:
      brightness(1.04);
    box-shadow:
      0 14px 30px
      rgba(63, 96, 70, 0.30);
  }

  .primary-action-button:active:not(:disabled) {
    transform:
      translateY(0)
      scale(0.985);
  }

  .primary-action-button:disabled {
    animation:
      buttonPulse
      1.3s
      ease-in-out
      infinite;
  }

  .preview-box,
  .output-image-card,
  .count-output-box {
    transition:
      transform 0.3s ease,
      border-color 0.3s ease,
      box-shadow 0.3s ease;
  }

  .preview-box:hover,
  .output-image-card:hover {
    transform:
      translateY(-2px);
    border-color:
      #bdcabc;
    box-shadow:
      0 10px 24px
      rgba(45, 63, 49, 0.08);
  }

  .count-output-box:hover {
    transform:
      translateY(-3px);
    border-color:
      #aebfac;
    box-shadow:
      0 14px 30px
      rgba(48, 74, 53, 0.11);
  }

  .history-record {
    transition:
      transform 0.22s ease,
      border-color 0.22s ease,
      background 0.22s ease,
      box-shadow 0.22s ease;
  }

  .history-record:hover {
    transform:
      translateY(-2px);
    border-color:
      #b5c4b5;
    background:
      #fafcf9;
    box-shadow:
      0 8px 20px
      rgba(44, 63, 48, 0.08);
  }

  .history-record:active {
    transform:
      translateY(0)
      scale(0.99);
  }

  .result-count-enter {
    animation:
      resultCountEnter
      0.55s
      cubic-bezier(
        0.22,
        1,
        0.36,
        1
      )
      both;
  }

  .image-result-enter {
    animation:
      imageResultEnter
      0.5s
      ease
      both;
  }

  .error-enter {
    animation:
      errorEnter
      0.35s
      ease
      both;
  }

  .loading-spinner {
    width: 40px;
    height: 40px;
    border-radius:
      9999px;
    border:
      4px solid
      #e4ece2;
    border-top-color:
      #4d7256;
    animation:
      loadingSpin
      0.8s
      linear
      infinite;
  }

  .button-spinner {
    width: 17px;
    height: 17px;
    border-radius:
      9999px;
    border:
      2px solid
      rgba(
        255,
        255,
        255,
        0.45
      );
    border-top-color:
      #ffffff;
    animation:
      loadingSpin
      0.7s
      linear
      infinite;
  }

  details summary {
    list-style:
      none;
  }

  details summary::-webkit-details-marker {
    display:
      none;
  }

  details summary::after {
    content:
      "+";
    float:
      right;
    color:
      #78827a;
    font-size:
      18px;
    line-height:
      1;
  }

  details[open]
  summary::after {
    content:
      "−";
  }
`;