import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Modal, Pressable, ScrollView, Image, Platform, ActivityIndicator } from "react-native";
import { C, MONO, SANS } from "../theme";
import { dataToText, recapFilename } from "../recap";
import { buildRecapPdf, buildPromisesPdf } from "../export/recapPdf";
import { buildRecapImage } from "../export/recapImage";
import { shareFile, downloadFile } from "../platform/shareFile";
import { shareText } from "../platform/share";

/**
 * Share preview & format picker for session recaps and open promises.
 * PDF · Image · Text. Everything is generated on this device; nothing is uploaded.
 *
 * Files are pre-built when the sheet opens so the Share tap can call
 * navigator.share() synchronously (iOS Safari rejects stale user activations).
 */

const TABS = [
  { key: "pdf", label: "PDF" },
  { key: "image", label: "Image" },
  { key: "text", label: "Text" },
];

const fmtSize = (n) => {
  if (!n) return "";
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return Math.round(n / 1024) + " KB";
  return (n / (1024 * 1024)).toFixed(1) + " MB";
};

function makeFile(parts, name, type) {
  if (typeof File === "function") {
    try {
      return new File([parts], name, { type });
    } catch {
      /* fall through */
    }
  }
  const blob = new Blob([parts], { type });
  try {
    blob.name = name;
  } catch {
    /* ignore */
  }
  return blob;
}

function SheetButton({ label, onPress, primary, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 48,
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: primary ? C.steep : C.line,
        backgroundColor: primary ? C.steep : C.surface,
        alignItems: "center",
        justifyContent: "center",
        opacity: disabled ? 0.4 : pressed ? 0.78 : 1,
      })}
    >
      <Text style={{ fontFamily: SANS, fontSize: 15, fontWeight: "600", color: primary ? "#FFFFFF" : C.ink }}>
        {label}
      </Text>
    </Pressable>
  );
}

// ---------- miniature preview that mirrors the PDF layout ----------

function MiniPill({ letter, label, color }) {
  return (
    <View
      style={{
        alignSelf: "flex-start",
        backgroundColor: color,
        borderRadius: 9,
        paddingHorizontal: 7,
        paddingVertical: 2,
        marginTop: 7,
        marginBottom: 4,
      }}
    >
      <Text style={{ fontFamily: SANS, fontSize: 8.5, fontWeight: "700", letterSpacing: 0.8, color: "#FFFFFF" }}>
        {letter + "  ·  " + label.toUpperCase()}
      </Text>
    </View>
  );
}

function MiniCheck({ done }) {
  return (
    <View
      style={{
        width: 12,
        height: 12,
        borderRadius: 2,
        borderWidth: 1.2,
        borderColor: C.A,
        backgroundColor: done ? C.A : "transparent",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 7,
        marginTop: 2,
      }}
    >
      {done ? <Text style={{ color: "#FFFFFF", fontSize: 8, fontWeight: "700", lineHeight: 10 }}>✓</Text> : null}
    </View>
  );
}

function TeaDots() {
  return (
    <View style={{ flexDirection: "row", gap: 3, marginRight: 7 }}>
      {[C.T, C.E, C.A].map((c) => (
        <View key={c} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c }} />
      ))}
    </View>
  );
}

function PdfMiniature({ data }) {
  const promisesList = data.kind === "promises";
  const serif = Platform.select({ web: 'Georgia, "Times New Roman", serif', default: "Georgia" });
  return (
    <View
      accessibilityLabel="Preview of the PDF layout"
      style={{
        backgroundColor: C.porcelain,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: C.line,
        padding: 12,
      }}
    >
      <View
        style={{
          backgroundColor: C.honey,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: C.line,
          padding: 12,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <TeaDots />
          <Text
            style={{
              fontFamily: SANS,
              fontSize: 9,
              fontWeight: "700",
              letterSpacing: 1.4,
              color: data.isSolo ? C.warn : C.ink,
            }}
          >
            {String(data.eyebrow || "TEA TIME").toUpperCase()}
          </Text>
        </View>
        <Text style={{ fontFamily: SANS, fontSize: 10, color: C.soft, marginTop: 5 }}>{data.dateLabel}</Text>
        <Text style={{ fontFamily: serif, fontSize: 19, fontWeight: "700", color: C.ink, marginTop: 3 }}>
          {data.topic}
        </Text>
      </View>

      {!promisesList &&
        (data.turns || []).map((t, i) => (
          <View
            key={i}
            style={{
              marginTop: 10,
              backgroundColor: C.surface,
              borderRadius: 7,
              borderWidth: 1,
              borderColor: C.line,
              paddingVertical: 9,
              paddingLeft: 14,
              paddingRight: 10,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                position: "absolute",
                left: 2,
                top: 7,
                bottom: 7,
                width: 4,
                borderRadius: 2,
                backgroundColor: data.isSolo ? C.warn : i % 2 === 0 ? C.steep : C.T,
              }}
            />
            <Text
              style={{
                fontFamily: SANS,
                fontSize: 9.5,
                fontWeight: "700",
                letterSpacing: 1.2,
                color: data.isSolo ? C.warn : C.ink,
                borderBottomWidth: 1,
                borderBottomColor: C.line,
                paddingBottom: 4,
              }}
            >
              {String(t.who || "").toUpperCase()}
            </Text>
            {t.thoughts ? (
              <>
                <MiniPill letter="T" label="Thoughts" color={C.T} />
                <Text style={{ fontFamily: serif, fontSize: 12, lineHeight: 16.5, color: C.ink }}>{t.thoughts}</Text>
              </>
            ) : null}
            {t.emotions && t.emotions.length ? (
              <>
                <MiniPill letter="E" label="Emotions" color={C.E} />
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                  {t.emotions.map((e, j) => (
                    <View
                      key={j}
                      style={{ backgroundColor: C.Ebg, borderRadius: 9, paddingHorizontal: 7, paddingVertical: 2 }}
                    >
                      <Text style={{ fontFamily: SANS, fontSize: 10, color: C.E }}>{e}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
            {t.action || t.offered ? (
              <>
                <MiniPill letter="A" label="Actions" color={C.A} />
                {t.action ? (
                  <Text style={{ fontFamily: serif, fontSize: 12, lineHeight: 16.5, color: C.ink }}>
                    <Text style={{ fontFamily: SANS, fontSize: 10, fontWeight: "700", color: C.A }}>Action </Text>
                    {t.action}
                  </Text>
                ) : null}
                {t.offered ? (
                  <Text style={{ fontFamily: serif, fontSize: 12, lineHeight: 16.5, color: C.ink }}>
                    <Text style={{ fontFamily: SANS, fontSize: 10, fontWeight: "700", color: C.A }}>Offered </Text>
                    {t.offered}
                  </Text>
                ) : null}
              </>
            ) : null}
            {t.mirror ? (
              <Text style={{ fontFamily: serif, fontSize: 11.5, fontStyle: "italic", color: C.soft, marginTop: 5 }}>
                <Text style={{ fontFamily: SANS, fontSize: 10, fontWeight: "700", fontStyle: "normal" }}>Heard back as </Text>
                {t.mirror}
              </Text>
            ) : null}
            {t.withYou ? (
              <Text style={{ fontFamily: serif, fontSize: 11.5, fontStyle: "italic", color: C.soft, marginTop: 3 }}>
                <Text style={{ fontFamily: SANS, fontSize: 10, fontWeight: "700", fontStyle: "normal" }}>On your side </Text>
                {t.withYou}
              </Text>
            ) : null}
          </View>
        ))}

      {!promisesList && data.manual && data.turns && data.turns.length > 0 ? (
        <View style={{ marginTop: 8 }}>
          {data.minutes > 0 ? (
            <Text style={{ fontFamily: SANS, fontSize: 9, fontWeight: "700", letterSpacing: 1.1, color: C.soft, marginBottom: 4 }}>
              {`DURATION · ${data.minutes} MIN`}
            </Text>
          ) : null}
          {data.note ? (
            <View style={{ backgroundColor: C.porcelain, borderWidth: 1, borderColor: C.line, borderRadius: 7, padding: 8 }}>
              <Text style={{ fontFamily: SANS, fontSize: 8.5, fontWeight: "700", letterSpacing: 1.1, color: C.soft }}>TAKEAWAY</Text>
              <Text style={{ fontFamily: serif, fontSize: 11.5, lineHeight: 16, color: C.ink, marginTop: 3 }}>{data.note}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {!promisesList && data.manual && !(data.turns && data.turns.length > 0) ? (
        <View
          style={{
            marginTop: 10,
            backgroundColor: C.surface,
            borderRadius: 7,
            borderWidth: 1,
            borderColor: C.line,
            paddingVertical: 9,
            paddingLeft: 14,
            paddingRight: 10,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              position: "absolute",
              left: 2,
              top: 7,
              bottom: 7,
              width: 4,
              borderRadius: 2,
              backgroundColor: C.steep,
            }}
          />
          <Text
            style={{
              fontFamily: SANS,
              fontSize: 9.5,
              fontWeight: "700",
              letterSpacing: 1.2,
              color: C.ink,
              borderBottomWidth: 1,
              borderBottomColor: C.line,
              paddingBottom: 4,
            }}
          >
            {data.minutes > 0 ? `OFF-PHONE LOG · ${data.minutes} MIN` : "OFF-PHONE LOG"}
          </Text>
          {Array.isArray(data.feelings) && data.feelings.length ? (
            <>
              <MiniPill letter="E" label="Emotions" color={C.E} />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                {data.feelings.map((e, j) => (
                  <View
                    key={j}
                    style={{ backgroundColor: C.Ebg, borderRadius: 9, paddingHorizontal: 7, paddingVertical: 2 }}
                  >
                    <Text style={{ fontFamily: SANS, fontSize: 10, color: C.E }}>{e}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}
          {data.note ? (
            <Text style={{ fontFamily: serif, fontSize: 12, lineHeight: 16.5, color: C.ink, marginTop: 6 }}>
              {data.note}
            </Text>
          ) : null}
          {!data.note && !(Array.isArray(data.feelings) && data.feelings.length) ? (
            <Text style={{ fontFamily: serif, fontSize: 12, fontStyle: "italic", color: C.soft, marginTop: 6 }}>
              Logged off the phone — the focus stayed on the conversation.
            </Text>
          ) : null}
        </View>
      ) : null}

      {!promisesList && data.isSolo && data.headline ? (
        <View
          style={{
            marginTop: 10,
            backgroundColor: C.honey,
            borderRadius: 7,
            borderWidth: 1,
            borderColor: C.line,
            padding: 10,
          }}
        >
          <Text style={{ fontFamily: SANS, fontSize: 8.5, fontWeight: "700", letterSpacing: 1.2, color: C.warn }}>
            IF THEY ONLY HEAR ONE THING
          </Text>
          <Text style={{ fontFamily: serif, fontSize: 13, fontStyle: "italic", color: C.ink, marginTop: 4 }}>
            {data.headline}
          </Text>
        </View>
      ) : null}

      {(promisesList || (!data.isSolo && data.vows && data.vows.length)) ? (
        <>
          {!promisesList ? (
            <Text
              style={{
                fontFamily: SANS,
                fontSize: 9.5,
                fontWeight: "700",
                letterSpacing: 1.4,
                color: C.A,
                marginTop: 14,
                marginBottom: 6,
              }}
            >
              PROMISES
            </Text>
          ) : null}
          <View
            style={{
              marginTop: promisesList ? 10 : 0,
              backgroundColor: C.surface,
              borderRadius: 7,
              borderWidth: 1,
              borderColor: C.line,
              paddingVertical: 9,
              paddingLeft: 14,
              paddingRight: 10,
              overflow: "hidden",
            }}
          >
            <View
              style={{ position: "absolute", left: 2, top: 7, bottom: 7, width: 4, borderRadius: 2, backgroundColor: C.A }}
            />
            {promisesList && (!data.vows || !data.vows.length) ? (
              <Text style={{ fontFamily: serif, fontSize: 12, fontStyle: "italic", color: C.soft }}>
                No open promises right now.
              </Text>
            ) : null}
            {(data.vows || []).map((v, i) => (
              <View key={i} style={{ flexDirection: "row", marginTop: i ? 6 : 0 }}>
                <MiniCheck done={!!v.done} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: serif, fontSize: 12, lineHeight: 16.5, color: v.done ? C.soft : C.ink }}>
                    <Text style={{ fontFamily: SANS, fontSize: 9.5, fontWeight: "700", letterSpacing: 0.8, color: C.A }}>
                      {String(v.displayWho || "").toUpperCase()}{"   "}
                    </Text>
                    {v.text}
                  </Text>
                  {promisesList && (v.dateLabel || v.topic) ? (
                    <Text style={{ fontFamily: SANS, fontSize: 9.5, color: C.soft, marginTop: 1 }}>
                      {[v.dateLabel, v.topic].filter(Boolean).join("  ·  ")}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {!promisesList && !data.isSolo && data.appreciations && data.appreciations.length ? (
        <>
          <Text
            style={{
              fontFamily: SANS,
              fontSize: 9.5,
              fontWeight: "700",
              letterSpacing: 1.4,
              color: C.ink,
              marginTop: 14,
              marginBottom: 6,
            }}
          >
            APPRECIATIONS
          </Text>
          <View
            style={{
              backgroundColor: C.seafoam,
              borderRadius: 7,
              borderWidth: 1,
              borderColor: "#C9E9E2",
              padding: 10,
            }}
          >
            {data.appreciations.map((a, i) => (
              <Text
                key={i}
                style={{ fontFamily: serif, fontSize: 12, fontStyle: "italic", lineHeight: 16.5, color: C.ink, marginTop: i ? 4 : 0 }}
              >
                <Text style={{ fontFamily: SANS, fontSize: 9.5, fontWeight: "700", fontStyle: "normal", letterSpacing: 0.8, color: C.ink }}>
                  {String(a.displayWho || "").toUpperCase()}{"   "}
                </Text>
                {a.text}
              </Text>
            ))}
          </View>
        </>
      ) : null}

      <Text style={{ fontFamily: SANS, fontSize: 9, color: C.soft, textAlign: "center", marginTop: 12 }}>
        {data.footer}
      </Text>
    </View>
  );
}

export default function ShareRecapSheet({ visible, kind = "session", data, onClose }) {
  const isPromises = kind === "promises" || data?.kind === "promises";
  const [tab, setTab] = useState(isPromises ? "image" : "pdf");
  const [pdf, setPdf] = useState(null); // { file, pageCount, sizeBytes, error }
  const [img, setImg] = useState(null); // image result | { pending }
  const [status, setStatus] = useState(null); // { tone: "ok"|"error", text }
  const genToken = useRef(0);

  const text = useMemo(() => dataToText(data), [data]);
  const pdfName = useMemo(() => recapFilename(data, "pdf"), [data]);
  const pngName = useMemo(() => recapFilename(data, "png"), [data]);

  useEffect(() => {
    if (!visible || !data) return undefined;
    const token = ++genToken.current;
    setStatus(null);
    setTab(isPromises ? "image" : "pdf");

    // PDF: synchronous generation, wrapped as a File right away.
    try {
      const res = isPromises ? buildPromisesPdf(data) : buildRecapPdf(data);
      const file = makeFile(res.bytes, pdfName, "application/pdf");
      setPdf({ file, pageCount: res.pageCount, sizeBytes: res.sizeBytes });
    } catch (e) {
      setPdf({ error: e?.message || "Couldn't build the PDF." });
    }

    // PNG: async (canvas encoding), started immediately.
    setImg({ pending: true });
    Promise.resolve()
      .then(() => buildRecapImage(data))
      .then(async (r) => {
        if (genToken.current !== token) return;
        if (!r || r.unsupported) {
          setImg({ unsupported: true });
          setTab((t) => (t === "image" && isPromises ? "pdf" : t));
          return;
        }
        if (r.tooTall) {
          setImg({ tooTall: true });
          setTab((t) => (t === "image" ? "pdf" : t));
          return;
        }
        let file = null;
        if (r.blob) file = makeFile(r.blob, pngName, "image/png");
        else if (r.dataUrl) {
          const resp = await fetch(r.dataUrl);
          file = makeFile(await resp.blob(), pngName, "image/png");
        }
        if (genToken.current !== token) return;
        setImg({ ...r, file });
      })
      .catch(() => {
        if (genToken.current === token) setImg({ unsupported: true });
      });

    return () => {
      genToken.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, data]);

  // Web: Escape closes the sheet.
  useEffect(() => {
    if (!visible || Platform.OS !== "web" || typeof window === "undefined") return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, onClose]);

  if (!data) return null;

  const title = isPromises ? "Share open promises" : data.isSolo ? "Share solo prep" : "Share this recap";
  const privacy = isPromises
    ? "Built on your device — ready to share without sending anything to a server."
    : data.isSolo
    ? "Solo prep note — labeled private. Make sure you're ready to share this before sending."
    : "Review before sharing — everything is built on your device, nothing is sent to a server.";

  const imageUnavailable = img && (img.unsupported || img.tooTall);

  const handleShareFile = (file, shareTitle, savedVerb) => {
    if (!file) return;
    // Call shareFile synchronously within the tap handler.
    Promise.resolve(shareFile({ file, title: shareTitle })).then((res) => {
      if (!res) return;
      if (res.method === "cancelled") return;
      if (res.method === "download" || res.method === "saved") {
        setStatus({ tone: "ok", text: savedVerb + " " + (file.name || "") });
      } else if (!res.ok) {
        setStatus({ tone: "error", text: res.error || "Couldn't share right now. Try Download instead." });
      }
    });
  };

  const handleDownload = (file) => {
    if (!file) return;
    const res = downloadFile(file);
    Promise.resolve(res).then((r) => {
      if (r && r.ok === false) setStatus({ tone: "error", text: r.error || "Couldn't save the file." });
      else setStatus({ tone: "ok", text: "Saved " + (file.name || "") });
    });
  };

  const handleShareText = () => {
    Promise.resolve(shareText({ message: text, title: data.title || "TEA Time" })).then((res) => {
      if (!res) return;
      if (res.method === "clipboard") setStatus({ tone: "ok", text: "Copied to clipboard" });
      else if (!res.ok) setStatus({ tone: "error", text: res.error || "Couldn't share right now." });
    });
  };

  const handleCopyText = async () => {
    const res = await shareText({ message: text, title: data.title || "TEA Time" });
    // Prefer clipboard directly when available.
    if (res?.method === "clipboard") setStatus({ tone: "ok", text: "Copied to clipboard" });
    else if (res?.ok && res.method !== "cancelled") setStatus({ tone: "ok", text: "Shared" });
    else if (res && !res.ok) setStatus({ tone: "error", text: res.error || "Couldn't copy." });
  };

  const copyDirect = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setStatus({ tone: "ok", text: "Copied to clipboard" });
        return;
      }
    } catch {
      /* fall back */
    }
    if (Platform.OS === "web" && typeof document !== "undefined") {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        if (ok) {
          setStatus({ tone: "ok", text: "Copied to clipboard" });
          return;
        }
      } catch {
        /* ignore */
      }
    }
    handleCopyText();
  };

  const meta =
    tab === "pdf"
      ? pdf?.pageCount
        ? pdf.pageCount + (pdf.pageCount === 1 ? " page" : " pages") + " · " + fmtSize(pdf.sizeBytes)
        : pdf?.error
        ? ""
        : "Preparing PDF…"
      : tab === "image"
      ? img?.pending
        ? "Preparing image…"
        : img?.sizeBytes
        ? "PNG · " + img.width + " × " + img.height + " px · " + fmtSize(img.sizeBytes)
        : ""
      : "Plain text · " + text.length + " characters";

  const note =
    tab === "pdf"
      ? "Opens cleanly in Messages, Mail, and Print — text stays selectable."
      : tab === "image"
      ? "Shows right inside a text message — nicest for shorter recaps."
      : "Simple text for pasting into Notes or an email.";

  return (
    <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View
        accessibilityViewIsModal
        role={Platform.OS === "web" ? "dialog" : undefined}
        aria-modal={Platform.OS === "web" ? true : undefined}
        style={{
          flex: 1,
          backgroundColor: "rgba(20, 66, 64, 0.46)",
          justifyContent: "flex-end",
          alignItems: "center",
        }}
      >
        <Pressable
          accessibilityLabel="Close share preview"
          accessible={false}
          onPress={onClose}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        />
        <View
          style={{
            width: "100%",
            maxWidth: 560,
            maxHeight: "94%",
            backgroundColor: C.porcelain,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            borderWidth: 1,
            borderColor: C.line,
            paddingTop: 10,
            paddingHorizontal: 18,
            paddingBottom: Platform.OS === "ios" ? 30 : 18,
            shadowColor: "#000",
            shadowOpacity: 0.18,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: -4 },
          }}
        >
          <View style={{ alignItems: "center", marginBottom: 6 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line }} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text
              accessibilityRole="header"
              style={{ fontFamily: SANS, fontSize: 20, fontWeight: "700", letterSpacing: -0.4, color: C.ink, flex: 1 }}
            >
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={({ pressed }) => ({
                minWidth: 44,
                minHeight: 44,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text style={{ fontFamily: SANS, fontSize: 24, color: C.soft, lineHeight: 26 }}>×</Text>
            </Pressable>
          </View>

          {/* tabs */}
          <View
            accessibilityRole="tablist"
            style={{
              flexDirection: "row",
              backgroundColor: C.surface,
              borderWidth: 1,
              borderColor: C.line,
              borderRadius: 6,
              padding: 3,
              marginTop: 8,
            }}
          >
            {TABS.map((t) => {
              const active = tab === t.key;
              const disabled = t.key === "image" && img && img.unsupported;
              return (
                <Pressable
                  key={t.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active, disabled: !!disabled }}
                  onPress={disabled ? undefined : () => { setTab(t.key); setStatus(null); }}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    borderRadius: 12,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: active ? C.seafoam : "transparent",
                    opacity: disabled ? 0.4 : 1,
                  }}
                >
                  <Text style={{ fontFamily: SANS, fontSize: 14.5, fontWeight: "600", color: active ? C.ink : C.soft }}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* privacy banner */}
          <View
            style={{
              backgroundColor: C.honey,
              borderRadius: 6,
              paddingVertical: 9,
              paddingHorizontal: 12,
              marginTop: 10,
            }}
          >
            <Text style={{ fontFamily: SANS, fontSize: 13, lineHeight: 18, color: C.warn }}>{privacy}</Text>
          </View>

          <ScrollView
            style={{ marginTop: 10, flexGrow: 0, flexShrink: 1 }}
            contentContainerStyle={{ paddingBottom: 6 }}
            showsVerticalScrollIndicator
          >
            {tab === "pdf" ? (
              pdf?.error ? (
                <Text style={{ fontFamily: SANS, color: C.E, fontSize: 14 }}>{pdf.error}</Text>
              ) : (
                <PdfMiniature data={data} />
              )
            ) : null}

            {tab === "image" ? (
              img?.pending ? (
                <View style={{ paddingVertical: 40, alignItems: "center" }}>
                  <ActivityIndicator color={C.ink} />
                </View>
              ) : img?.tooTall ? (
                <View style={{ backgroundColor: C.honey, borderRadius: 6, padding: 14 }}>
                  <Text style={{ fontFamily: SANS, fontSize: 14, lineHeight: 20, color: C.warn }}>
                    This one is long enough that an image would be hard to read on a phone. The PDF keeps it
                    crisp across pages — switch to the PDF tab to share it.
                  </Text>
                </View>
              ) : img?.unsupported ? (
                <View style={{ backgroundColor: C.honey, borderRadius: 6, padding: 14 }}>
                  <Text style={{ fontFamily: SANS, fontSize: 14, lineHeight: 20, color: C.warn }}>
                    Images aren't available here. Use the PDF or Text tab instead.
                  </Text>
                </View>
              ) : img?.dataUrl ? (
                <View
                  style={{
                    backgroundColor: C.porcelain,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: C.line,
                    padding: 8,
                    alignItems: "center",
                  }}
                >
                  <Image
                    accessibilityLabel="Preview of the image that will be shared"
                    source={{ uri: img.dataUrl }}
                    resizeMode="contain"
                    style={{
                      width: "100%",
                      aspectRatio: img.width / img.height,
                      maxWidth: 480,
                    }}
                  />
                </View>
              ) : null
            ) : null}

            {tab === "text" ? (
              <View
                style={{
                  backgroundColor: C.surface,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: C.line,
                  padding: 14,
                }}
              >
                <Text selectable style={{ fontFamily: MONO, fontSize: 12.5, lineHeight: 19, color: C.ink }}>
                  {text}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
            <Text style={{ fontFamily: MONO, fontSize: 10.5, letterSpacing: 0.6, color: C.soft }}>{meta}</Text>
          </View>
          <Text style={{ fontFamily: SANS, fontSize: 12.5, color: C.soft, marginTop: 2 }}>{note}</Text>

          {status ? (
            <View
              accessibilityLiveRegion="polite"
              style={{
                marginTop: 10,
                borderRadius: 6,
                paddingVertical: 8,
                paddingHorizontal: 12,
                backgroundColor: status.tone === "error" ? C.Ebg : C.seafoam,
              }}
            >
              <Text style={{ fontFamily: SANS, fontSize: 13.5, color: status.tone === "error" ? C.E : C.A }}>
                {status.text}
              </Text>
            </View>
          ) : null}

          <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
            {tab === "pdf" ? (
              <>
                <SheetButton
                  label="Share PDF"
                  primary
                  disabled={!pdf?.file}
                  onPress={() => handleShareFile(pdf.file, data.title, "Saved")}
                />
                <SheetButton label="Download PDF" disabled={!pdf?.file} onPress={() => handleDownload(pdf.file)} />
              </>
            ) : null}
            {tab === "image" ? (
              imageUnavailable ? (
                <SheetButton label="Use PDF instead" primary onPress={() => setTab("pdf")} />
              ) : (
                <>
                  <SheetButton
                    label="Share image"
                    primary
                    disabled={!img?.file}
                    onPress={() => handleShareFile(img.file, data.title, "Saved")}
                  />
                  <SheetButton label="Save image" disabled={!img?.file} onPress={() => handleDownload(img.file)} />
                </>
              )
            ) : null}
            {tab === "text" ? (
              <>
                <SheetButton label="Share text" primary onPress={handleShareText} />
                <SheetButton label="Copy text" onPress={copyDirect} />
              </>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
