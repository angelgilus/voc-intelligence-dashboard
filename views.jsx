/* eslint-disable */
// =========================================================
// Views: Overview, TopFrictions, Sentiment, Conversations
// =========================================================

const { useState: useStateV, useEffect: useEffectV, useMemo: useMemoV, useRef: useRefV } = React;

// -------- Helper: filter tickets --------
function applyFilters(tickets, f) {
  return tickets.filter(t => {
    if (f.countries.length && !f.countries.includes(t.country)) return false;
    if (f.tiers.length && !f.tiers.includes(t.segment_type)) return false;
    if (f.l1.length && !f.l1.includes(t.contact_reason_l1)) return false;
    if (f.l2.length && !f.l2.includes(t.contact_reason_l2)) return false;
    if (f.l3.length && t.contact_reason_l3 && !f.l3.includes(t.contact_reason_l3)) return false;
    if (f.sentiment.length && !f.sentiment.includes(t.sentiment)) return false;
    if (f.intent.length && !f.intent.includes(t.intent)) return false;
    if (f.vertical.length && !f.vertical.includes(t.business_vertical)) return false;
    if (f.search) {
      const q = f.search.toLowerCase();
      const hay = `${t.message} ${t.summary} ${t.contact_reason_l2} ${t.contact_reason_l3 || ""} ${t.user_name}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.dateRange) {
      const d = new Date(t.date).getTime();
      if (f.dateRange.start && d < f.dateRange.start) return false;
      if (f.dateRange.end && d > f.dateRange.end) return false;
    }
    return true;
  });
}

function highlightText(text, query) {
  if (!query) return text;
  const safe = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${safe})`, "ig");
  const parts = text.split(re);
  return parts.map((p, i) =>
    re.test(p) ? <mark key={i}>{p}</mark> : <React.Fragment key={i}>{p}</React.Fragment>
  );
}

function ResolutionTag({ status }) {
  const def = VOC_DATA.RESOLUTIONS.find(r => r.code === status);
  const color = def?.color || "var(--ink-3)";
  // Shorten label for tag
  const short = status?.split(" - ")[0] || status;
  return (
    <span className="tag" style={{ background: color + "1F", color: color, fontWeight: 600 }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: color, display: "inline-block" }}/>
      {short}
    </span>
  );
}

// =========================================================
// 1. OVERVIEW (Resumen)
// =========================================================
function OverviewView({ tickets, allTickets, filters, onSelectFriction, onAskAI }) {
  const total = tickets.length;
  const neg = tickets.filter(t => t.sentiment === "negativo").length;
  const neu = tickets.filter(t => t.sentiment === "neutral").length;
  const pos = tickets.filter(t => t.sentiment === "positivo").length;
  const negPct = total ? Math.round((neg / total) * 100) : 0;

  // Week-over-week deltas: compare last 7 days vs prior 7 days
  const wow = useMemoV(() => {
    const now = Date.now();
    const last7 = tickets.filter(t => now - new Date(t.date).getTime() <= 7*86400000);
    const prev7 = tickets.filter(t => {
      const dt = now - new Date(t.date).getTime();
      return dt > 7*86400000 && dt <= 14*86400000;
    });
    const volDelta = prev7.length === 0 ? null : Math.round(((last7.length - prev7.length) / prev7.length) * 100);
    const negLast = last7.filter(t => t.sentiment === "negativo").length;
    const negPrev = prev7.filter(t => t.sentiment === "negativo").length;
    const negDelta = prev7.length === 0 || negPrev === 0 ? null : Math.round(((negLast - negPrev) / negPrev) * 100);
    return { volDelta, negDelta };
  }, [tickets]);

  const frictions = useMemoV(() => VOC_DATA.aggregateFrictions(tickets), [tickets]);
  const top4 = frictions.slice(0, 4);

  // Top L1
  const byL1 = useMemoV(() => {
    const m = new Map();
    tickets.forEach(t => m.set(t.contact_reason_l1, (m.get(t.contact_reason_l1) || 0) + 1));
    return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  }, [tickets]);

  // Top L2
  const byL2 = useMemoV(() => {
    const m = new Map();
    tickets.forEach(t => m.set(t.contact_reason_l2, (m.get(t.contact_reason_l2) || 0) + 1));
    return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [tickets]);

  // By country
  const byCountry = useMemoV(() => {
    const m = new Map();
    tickets.forEach(t => {
      if (!m.has(t.country)) m.set(t.country, { code: t.country, flag: t.country_flag, name: t.country_name, total: 0, neg: 0 });
      const c = m.get(t.country);
      c.total++; if (t.sentiment === "negativo") c.neg++;
    });
    return [...m.values()].sort((a, b) => b.neg - a.neg);
  }, [tickets]);

  // Sentiment trend (by date, last 14 days bucket)
  const trend = useMemoV(() => {
    const days = 14;
    const out = [];
    const today = new Date(); today.setHours(0, 0, 0, 0);
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayTickets = tickets.filter(t => t.date.slice(0, 10) === key);
      out.push({
        date: key,
        label: d.getDate() + "/" + (d.getMonth() + 1),
        neg: dayTickets.filter(t => t.sentiment === "negativo").length,
        neu: dayTickets.filter(t => t.sentiment === "neutral").length,
        pos: dayTickets.filter(t => t.sentiment === "positivo").length,
      });
    }
    return out;
  }, [tickets]);

  const byTier = useMemoV(() => {
    const m = new Map();
    tickets.forEach(t => {
      if (!m.has(t.segment_type)) m.set(t.segment_type, { tier: t.segment_type, total: 0, neg: 0 });
      const c = m.get(t.segment_type);
      c.total++;
      if (t.sentiment === "negativo") c.neg++;
    });
    return [...m.values()].sort((a, b) => b.total - a.total);
  }, [tickets]);

  const topCountry = byCountry[0];

  // ===== Country with most friction — proportional (contacts per 1k orders) =====
  const proportionalCountry = useMemoV(() => {
    if (!byCountry.length) return null;
    return byCountry.map(c => {
      const orders = VOC_DATA.COUNTRY_BOOKINGS_WEEKLY[c.code] || 1;
      const ratePerK = (c.neg / orders) * 1000;
      return { ...c, orders, ratePerK };
    }).sort((a, b) => b.ratePerK - a.ratePerK)[0];
  }, [byCountry]);

  // ===== Current-week summary (STABLE — does NOT use filtered tickets) =====
  const weekSummary = useMemoV(() => {
    const now = new Date();
    // Week starts Monday
    const dow = (now.getDay() + 6) % 7;
    const weekStart = new Date(now); weekStart.setDate(now.getDate() - dow); weekStart.setHours(0,0,0,0);
    const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 7);

    const weekRows = allTickets.filter(t => {
      const d = new Date(t.date);
      return d >= weekStart && d < weekEnd;
    });
    const wfrictions = VOC_DATA.aggregateFrictions(weekRows);
    const wByCountry = new Map();
    weekRows.forEach(t => {
      if (!wByCountry.has(t.country)) wByCountry.set(t.country, { name: t.country_name, flag: t.country_flag, total: 0, neg: 0 });
      const c = wByCountry.get(t.country);
      c.total++; if (t.sentiment === "negativo") c.neg++;
    });
    const wTopCountry = [...wByCountry.values()].sort((a, b) => b.neg - a.neg)[0];

    const wByTier = new Map();
    weekRows.forEach(t => {
      if (!wByTier.has(t.segment_type)) wByTier.set(t.segment_type, { tier: t.segment_type, total: 0, neg: 0 });
      const c = wByTier.get(t.segment_type);
      c.total++; if (t.sentiment === "negativo") c.neg++;
    });
    const wTopTier = [...wByTier.values()].sort((a, b) => b.neg - a.neg)[0];

    const negCount = weekRows.filter(t => t.sentiment === "negativo").length;

    const weekLabel = `${weekStart.toLocaleDateString("es-MX", { day: "2-digit", month: "short" })} – ${new Date(weekEnd - 1).toLocaleDateString("es-MX", { day: "2-digit", month: "short" })}`;

    return {
      weekRows, weekLabel, wfrictions, wTopCountry, wTopTier, negCount,
    };
  }, [allTickets]);

  return (
    <div>
      {/* KPIs */}
      <div className="kpi-grid">
        <KPI label="Conversaciones analizadas" value={total.toLocaleString("es-MX")}
             delta={wow.volDelta} icon={<I.MessageCircle size={14}/>} accent="#1A1A22"/>
        <KPI label="% Sentimiento negativo" value={`${negPct}%`}
             delta={wow.negDelta} deltaLabel="vs sem. anterior"
             icon={<I.Heart size={14}/>} accent="#0B5FFF"/>
        <KPI label="Fricción #1" value={top4[0]?.name || "—"}
             delta={null} deltaLabel={top4[0] ? `${top4[0].count} menciones · ${Math.round((top4[0].neg/top4[0].count)*100)}% neg` : ""}
             icon={<I.Flame size={14}/>} accent="#00B3D6"/>
        <KPI label={`País con más fricción`} value={topCountry ? topCountry.name : "—"}
             delta={null} deltaLabel={topCountry ? `${topCountry.neg} negativos · ${proportionalCountry ? proportionalCountry.ratePerK.toFixed(2) : "—"} por 1k pedidos` : ""}
             icon={<I.Globe size={14}/>} accent="#1668FF"/>
      </div>

      {/* Executive summary banner — CURRENT WEEK, stable */}
      <div className="card" style={{ marginBottom: 18, background: "linear-gradient(135deg, #FFF8F0, #FFFFFF)", border: "1px solid #FFE0CC" }}>
        <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, #0B5FFF, #00B3D6)", display: "grid", placeItems: "center", color: "#fff", flexShrink: 0 }}>
            <I.Sparkle size={18} stroke={2.2}/>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
              <h3 style={{ fontFamily: "var(--font-display)", fontSize: 14, margin: 0, fontWeight: 700 }}>Resumen ejecutivo · Semana actual</h3>
              <span style={{ fontSize: 11, color: "var(--ink-3)", fontWeight: 500 }}>{weekSummary.weekLabel}</span>
              <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--ink-4)", fontStyle: "italic" }}>
                Lectura semanal estable · no se recalcula con filtros
              </span>
            </div>
            {weekSummary.weekRows.length > 0 ? (
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.6 }}>
                Esta semana se analizaron <strong>{weekSummary.weekRows.length} conversaciones</strong>, de las cuales <strong>{weekSummary.negCount}</strong> ({Math.round((weekSummary.negCount / weekSummary.weekRows.length) * 100)}%) tuvieron sentimiento negativo.
                {" "}Las principales fricciones estuvieron relacionadas con{" "}
                {weekSummary.wfrictions.slice(0, 3).map((f, i, arr) => (
                  <React.Fragment key={i}>
                    <strong>{f.name.toLowerCase()}</strong>
                    {i < arr.length - 2 ? ", " : i === arr.length - 2 ? " y " : ""}
                  </React.Fragment>
                ))}.
                {weekSummary.wTopCountry && (<>
                  {" "}La mayor concentración de menciones negativas se observó en <strong>{weekSummary.wTopCountry.flag} {weekSummary.wTopCountry.name}</strong>
                  {weekSummary.wTopTier && <>, con foco en usuarios <strong>{weekSummary.wTopTier.tier}</strong></>}.
                </>)}
              </p>
            ) : (
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-3)" }}>Aún no hay conversaciones procesadas para la semana en curso.</p>
            )}
          </div>
        </div>
      </div>

      {/* Top 4 Frictions */}
      <div className="section-head">
        <h2><I.Flame size={16} className="icon" style={{ marginRight: 6, verticalAlign: "-3px", color: "var(--brand-primary)" }}/>Top 4 fricciones esta semana</h2>
        <span className="section-sub">Ordenadas por volumen de conversaciones · filtros aplicados</span>
      </div>

      <div className="friction-grid">
        {top4.map((f, i) => (
          <div key={i} className={`friction-card ${i === 0 ? "top-1" : ""}`} onClick={() => onSelectFriction(f)}>
            <h3 className="friction-title-num">
              <span className="rank-inline">{i + 1}.</span>
              <span>{f.name}</span>
            </h3>
            <div className="friction-meta">
              <span>{f.l1}</span>
              <span className="dot-sep">·</span>
              <span>{f.l2}</span>
              {f.l3 && <>
                <span className="dot-sep">·</span>
                <span>{f.l3}</span>
              </>}
            </div>
            <div className="metrics">
              <div>
                <div className="metric-big">{f.count}</div>
                <div className="metric-pct">menciones · {Math.round((f.count / total) * 100)}% del total</div>
              </div>
              <div style={{ flex: 1 }}>
                <SentBar neg={f.neg} neu={f.neu} pos={f.pos}/>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 11.5, color: "var(--ink-3)" }}>Owner: <strong style={{ color: "var(--ink-1)" }}>{f.owner}</strong></span>
              <span style={{ fontSize: 11.5, color: "var(--brand-primary)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 3 }}>
                Ver detalle <I.External size={12} stroke={2.2}/>
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Trend + Sentiment donut */}
      <div className="grid-2-1" style={{ marginTop: 18 }}>
        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Tendencia diaria de sentimiento</h3>
              <span className="card-sub">Últimos 14 días · conteo de tickets</span>
            </div>
            <div className="sent-legend">
              <span><span className="dot" style={{ background: "var(--neg)" }}/> Negativo</span>
              <span><span className="dot" style={{ background: "var(--ink-4)" }}/> Neutral</span>
              <span><span className="dot" style={{ background: "var(--pos)" }}/> Positivo</span>
            </div>
          </div>
          <TrendChart data={trend} height={180}/>
        </div>
        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Sentimiento total</h3>
          </div>
          <SentDonut neg={neg} neu={neu} pos={pos}/>
        </div>
      </div>

      {/* Categorías L1 / L2, países */}
      <div className="grid-2" style={{ marginTop: 14 }}>
        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Categorías L2 más frecuentes</h3>
            <span className="card-sub">Filtros aplicados</span>
          </div>
          <BarList items={byL2.map(b => ({ label: b.label, value: b.value }))} />
        </div>
        <CountryFrictionCard byCountry={byCountry}/>
      </div>

      {/* Tier breakdown */}
      <div className="card" style={{ marginTop: 14 }}>
        <div className="card-head">
          <h3 className="card-title">Distribución por Tier de usuario</h3>
          <span className="card-sub">% negativo por segmento</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${byTier.length}, 1fr)`, gap: 14 }}>
          {byTier.map((t, i) => (
            <div key={i} style={{ background: "var(--ink-8)", borderRadius: 10, padding: "14px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Tag kind={tierClass(t.tier)}>{t.tier}</Tag>
              </div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 800, marginTop: 8, letterSpacing: "-0.02em" }}>
                {t.total}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>
                {Math.round((t.neg / t.total) * 100)}% negativo
              </div>
              <div className="sent-bar mt-2" style={{ height: 5 }}>
                <div className="seg-neg" style={{ width: `${(t.neg / t.total) * 100}%` }}/>
                <div className="seg-neu" style={{ width: `${100 - (t.neg / t.total) * 100}%`, background: "var(--ink-6)" }}/>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CountryFrictionCard({ byCountry }) {
  const [mode, setMode] = useStateV("absolute"); // absolute | rate
  const items = byCountry.map(c => {
    const orders = VOC_DATA.COUNTRY_BOOKINGS_WEEKLY[c.code] || 1;
    const ratePerK = (c.neg / orders) * 1000;
    return { ...c, ratePerK, orders };
  });
  const sorted = mode === "rate"
    ? [...items].sort((a, b) => b.ratePerK - a.ratePerK)
    : [...items].sort((a, b) => b.neg - a.neg);

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h3 className="card-title">{mode === "rate" ? "Tasa de fricción por país" : "Conversaciones negativas por país"}</h3>
          <span className="card-sub">{mode === "rate" ? "Contactos negativos por cada 1.000 pedidos" : "Volumen absoluto · foco operativo"}</span>
        </div>
        <div className="seg-toggle">
          <button data-active={mode === "absolute"} onClick={() => setMode("absolute")}>Absoluto</button>
          <button data-active={mode === "rate"} onClick={() => setMode("rate")}>Por proporción</button>
        </div>
      </div>
      <BarList
        items={sorted.map(c => ({
          label: c.name,
          icon: <span style={{ fontSize: 15 }}>{c.flag}</span>,
          value: mode === "rate" ? Number(c.ratePerK.toFixed(2)) : c.neg,
          color: "var(--neg)"
        }))}
        labelFmt={mode === "rate" ? (v) => `${v.toFixed(2)} / 1k` : (v) => v}
      />
      {mode === "rate" && (
        <div style={{ fontSize: 11, color: "var(--ink-4)", marginTop: 10, lineHeight: 1.5, borderTop: "1px solid var(--ink-7)", paddingTop: 10 }}>
          La proporción usa el volumen semanal de pedidos por país (estimado). Permite ver si un país tiene más fricción <em>por unidad de pedido</em>, no solo más volumen absoluto.
        </div>
      )}
    </div>
  );
}

function aiOneLiner(f) {
  // Templates keyed to the L3 categories we infer from real data
  const tpl = {
    "Airport handling delay": "Patrón: la aeronave está lista pero el equipo de tierra sigue sin completar el handling. La fricción está aguas arriba, en la operación de aeropuerto.",
    "Air-traffic delay": "Patrón: reprogramaciones consecutivas reinician la hora estimada de salida. Pasajeros SkyClub sienten mayor impacto por esperar conexiones.",
    "Weather delay": "Aeronave lista pero retenida por condiciones climáticas. Foco en alertas tempranas y comunicación proactiva al pasajero.",
    "General delay": "Demora reportada sin causa única identificable. Profundizar con tendencia por hora del día y aeropuerto.",
    "Cancelación por demora": "Cliente cancela explícitamente por demora prolongada. Cobra fee de cancelación en algunos casos — fricción crítica.",
    "Missing items from baggage": "Objetos faltantes tras recoger el equipaje: el pasajero debe abrir reclamo y disputar responsabilidad.",
    "Damaged baggage": "Maleta entregada con daño físico. Foco en QA de manejo de equipaje en tierra.",
    "Producto en mal estado": "Producto recibido en condiciones deficientes (frío, vencido, dañado).",
    "Renovación automática": "Cargo de SkyReach Pro sin reconocimiento previo. Notificación pre-cobro faltante.",
    "Cobro de Pro no esperado": "Cliente percibe el cobro de Pro como indebido al ver su estado de cuenta.",
    "Reembolso pendiente": "Reembolso solicitado sin acreditación visible. Cliente pide alternativa en créditos.",
    "Adeudo no reconocido": "Pedido pagado y entregado pero la app muestra deuda. Bug en cierre de operación efectivo.",
    "Cobro doble / fee inesperado": "Cliente Pro disputa fees que no deberían cobrarse por su membresía.",
    "Diferencia entre app y cobro": "App muestra X, cobra Y. Bug crítico de pagos.",
    "Cuenta bloqueada": "Cliente sin poder pedir; bloqueo por actividad irregular sin canal claro de apelación.",
    "Falla técnica de cuenta": "Bug funcional impide realizar pedidos. Caso escalado, sin SLA visible al cliente.",
  };
  return tpl[f.name] || `${f.count} menciones · ${Math.round((f.neg / f.count) * 100)}% negativo · Owner sugerido: ${f.owner}.`;
}

// =========================================================
// 2. TOP FRICCIONES (expanded list)
// =========================================================
function FrictionsView({ tickets, onSelectFriction, onAskAI }) {
  const frictions = useMemoV(() => VOC_DATA.aggregateFrictions(tickets), [tickets]);
  const total = tickets.length;
  return (
    <div>
      <div className="section-head">
        <div>
          <h2><I.Flame size={16} className="icon" style={{ marginRight: 6, verticalAlign: "-3px", color: "var(--brand-primary)" }}/>Ranking completo de fricciones</h2>
          <span className="section-sub">{frictions.length} fricciones identificadas · ordenadas por volumen</span>
        </div>
        <button className="btn btn-ghost" onClick={() => onAskAI("Dame un resumen de las top 10 fricciones y recomendaciones por equipo responsable.")}>
          <I.Sparkle size={13}/> Resumir con IA
        </button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {frictions.map((f, i) => (
          <div key={i} className="card" style={{ padding: "14px 18px", cursor: "pointer" }} onClick={() => onSelectFriction(f)}>
            <div style={{ display: "grid", gridTemplateColumns: "32px 1fr 200px 200px 110px", gap: 18, alignItems: "center" }}>
              <div style={{
                width: 28, height: 28, borderRadius: 8,
                background: i === 0 ? "var(--brand-primary)" : i < 4 ? "var(--ink-1)" : "var(--ink-6)",
                color: i < 4 ? "#fff" : "var(--ink-2)",
                display: "grid", placeItems: "center",
                fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13,
              }}>{i + 1}</div>
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 700, color: "var(--ink-1)" }}>{f.name}</div>
                <div style={{ display: "flex", gap: 5, marginTop: 4, flexWrap: "wrap" }}>
                  <Tag kind="l1">{f.l1}</Tag>
                  <Tag kind="l2">{f.l2}</Tag>
                  <Tag kind="vert">{f.vertical}</Tag>
                </div>
              </div>
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>{f.count}</div>
                <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{Math.round((f.count / total) * 100)}% del total</div>
              </div>
              <div>
                <SentBar neg={f.neg} neu={f.neu} pos={f.pos}/>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, color: "var(--ink-3)" }}>Owner</div>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>{f.owner}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// =========================================================
// 3. SENTIMENT VIEW (heatmaps + trend)
// =========================================================
function SentimentView({ tickets, dateRange }) {
  const l1Set = [...new Set(tickets.map(t => t.contact_reason_l1))];
  const l2Set = [...new Set(tickets.map(t => t.contact_reason_l2))];
  const countries = [...new Set(tickets.map(t => t.country))].map(code => {
    const c = VOC_DATA.COUNTRIES.find(x => x.code === code);
    return { code, name: c.name, flag: c.flag };
  });
  const tiers = [...new Set(tickets.map(t => t.segment_type))];

  // Heatmap helpers
  const negCount = (country, l1) =>
    tickets.filter(t => t.country === country && t.contact_reason_l1 === l1 && t.sentiment === "negativo").length;
  const tierNeg = (tier, l1) =>
    tickets.filter(t => t.segment_type === tier && t.contact_reason_l1 === l1 && t.sentiment === "negativo").length;

  // Sentiment by L1 — stacked bar list
  const byL1 = l1Set.map(l1 => {
    const rows = tickets.filter(t => t.contact_reason_l1 === l1);
    return {
      label: l1,
      total: rows.length,
      neg: rows.filter(t => t.sentiment === "negativo").length,
      neu: rows.filter(t => t.sentiment === "neutral").length,
      pos: rows.filter(t => t.sentiment === "positivo").length,
    };
  }).sort((a, b) => b.neg - a.neg);

  // Sentiment by L2 — same
  const byL2 = l2Set.map(l2 => {
    const rows = tickets.filter(t => t.contact_reason_l2 === l2);
    return {
      label: l2,
      l1: rows[0]?.contact_reason_l1,
      total: rows.length,
      neg: rows.filter(t => t.sentiment === "negativo").length,
      neu: rows.filter(t => t.sentiment === "neutral").length,
      pos: rows.filter(t => t.sentiment === "positivo").length,
    };
  }).sort((a, b) => b.neg - a.neg).slice(0, 10);

  // Top fricciones (L3 / L2) negativas
  const topFrictions = VOC_DATA.aggregateFrictions(tickets).slice(0, 6);

  return (
    <div>
      <div className="section-head">
        <h2><I.Heart size={16} className="icon" style={{ marginRight: 6, verticalAlign: "-3px", color: "var(--brand-primary)" }}/>Análisis de sentimiento</h2>
        <span className="section-sub">Dónde se concentra el negativo · cómo evoluciona en el tiempo</span>
      </div>

      {/* Sentiment over time */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-head">
          <h3 className="card-title">Sentimiento en el tiempo</h3>
          <span className="card-sub">Volumen por día/semana · 3 series</span>
        </div>
        <SentimentTimeChart tickets={tickets} dateRange={dateRange}/>
      </div>

      {/* Country x L1 heatmap */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-head">
          <h3 className="card-title">Mapa de calor · País × Categoría L1 (negativas)</h3>
          <span className="card-sub">Intensidad de color = volumen de negativos</span>
        </div>
        <Heatmap
          rows={countries.map(c => ({ label: c.name, icon: <span style={{ fontSize: 14 }}>{c.flag}</span>, ...c }))}
          cols={l1Set.map(l => ({ label: l, l }))}
          getValue={(row, col) => negCount(row.code, col.l)}
        />
      </div>

      {/* Tier x L1 + Tono cliente */}
      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Tier × Categoría L1 (negativas)</h3>
            <span className="card-sub">Qué segmento concentra el dolor</span>
          </div>
          <Heatmap
            rows={tiers.map(t => ({ label: t, icon: <I.Tier size={13} stroke={2}/>, tier: t }))}
            cols={l1Set.map(l => ({ label: l, l }))}
            getValue={(row, col) => tierNeg(row.tier, col.l)}
          />
        </div>
        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Tono del cliente</h3>
            <span className="card-sub">Etiqueta granular generada por IA</span>
          </div>
          <ToneBreakdown tickets={tickets}/>
        </div>
      </div>

      {/* Sentiment by L1 + L2 */}
      <div className="grid-2" style={{ marginTop: 14 }}>
        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Sentimiento por L1</h3>
            <span className="card-sub">Distribución por categoría macro</span>
          </div>
          <SentBarsLegend/>
          <StackedSentBars items={byL1}/>
        </div>
        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Sentimiento por L2</h3>
            <span className="card-sub">Top 10 subcategorías</span>
          </div>
          <SentBarsLegend/>
          <StackedSentBars items={byL2}/>
        </div>
      </div>

      {/* By friction (L3 or L2) */}
      <div className="card" style={{ marginTop: 14 }}>
        <div className="card-head">
          <h3 className="card-title">Sentimiento por fricción</h3>
          <span className="card-sub">Submotivos (L3) con mayor concentración de negativo</span>
        </div>
        <SentBarsLegend/>
        <StackedSentBars items={topFrictions.map(f => ({ label: f.name, total: f.count, neg: f.neg, neu: f.neu, pos: f.pos, l1: f.l1 }))}/>
      </div>
    </div>
  );
}

// Small color legend used above stacked-sent bar lists
function SentBarsLegend() {
  const items = [
    { c: "var(--neg)", label: "Negativo" },
    { c: "var(--ink-4)", label: "Neutral" },
    { c: "var(--pos)", label: "Positivo" },
  ];
  return (
    <div style={{ display: "flex", gap: 14, marginBottom: 12, fontSize: 11.5, color: "var(--ink-3)" }}>
      {items.map((it, i) => (
        <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: it.c, display: "inline-block" }}/>
          {it.label}
        </span>
      ))}
      <span style={{ marginLeft: "auto", color: "var(--ink-4)" }}>% sobre menciones de la categoría</span>
    </div>
  );
}

// Stacked sentiment bars — one row per category, with inline % labels
function StackedSentBars({ items }) {
  const max = Math.max(...items.map(i => i.total), 1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {items.map((it, i) => {
        const w = (it.total / max) * 100;
        const pct = x => it.total ? Math.round((x / it.total) * 100) : 0;
        const pNeg = pct(it.neg), pNeu = pct(it.neu), pPos = pct(it.pos);
        return (
          <div key={i}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 12.5, color: "var(--ink-1)", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
                {it.label}
              </span>
              <span style={{ fontSize: 11, color: "var(--neg)", fontWeight: 700 }}>{pNeg}%</span>
              <span style={{ fontSize: 11, color: "var(--ink-4)" }}>{pNeu}%</span>
              <span style={{ fontSize: 11, color: "var(--pos)", fontWeight: 700 }}>{pPos}%</span>
              <span style={{ fontSize: 11, color: "var(--ink-3)", minWidth: 28, textAlign: "right" }}>{it.total}</span>
            </div>
            <div style={{ display: "flex", height: 10, borderRadius: 999, overflow: "hidden", background: "var(--ink-7)", width: `${w}%`, minWidth: 60 }}>
              <div style={{ width: `${it.total ? (it.neg / it.total) * 100 : 0}%`, background: "var(--neg)" }} title={`Negativo: ${it.neg} (${pNeg}%)`}/>
              <div style={{ width: `${it.total ? (it.neu / it.total) * 100 : 0}%`, background: "var(--ink-4)" }} title={`Neutral: ${it.neu} (${pNeu}%)`}/>
              <div style={{ width: `${it.total ? (it.pos / it.total) * 100 : 0}%`, background: "var(--pos)" }} title={`Positivo: ${it.pos} (${pPos}%)`}/>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Sentiment-over-time line chart
function SentimentTimeChart({ tickets, dateRange }) {
  let start, end;
  if (dateRange?.start && dateRange?.end) {
    start = new Date(dateRange.start); end = new Date(dateRange.end);
  } else if (tickets.length) {
    const ds = tickets.map(t => new Date(t.date).getTime());
    start = new Date(Math.min(...ds));
    end = new Date(Math.max(...ds));
  } else {
    return <div style={{ padding: 40, textAlign: "center", color: "var(--ink-3)" }}>Sin datos</div>;
  }
  start.setHours(0,0,0,0);
  end.setHours(23,59,59,999);
  const spanDays = Math.max(1, Math.round((end - start) / 86400000));
  const useWeekly = spanDays > 35;
  const bucketMs = useWeekly ? 7*86400000 : 86400000;

  const buckets = [];
  let cur = new Date(start);
  if (useWeekly) {
    const day = (cur.getDay() + 6) % 7;
    cur.setDate(cur.getDate() - day);
  }
  while (cur <= end) {
    const next = new Date(cur.getTime() + bucketMs);
    buckets.push({
      start: new Date(cur),
      end: new Date(next),
      label: `${cur.getDate()}/${cur.getMonth()+1}`,
      neg: 0, neu: 0, pos: 0,
    });
    cur = next;
  }
  tickets.forEach(t => {
    const ts = new Date(t.date).getTime();
    const b = buckets.find(bk => ts >= bk.start.getTime() && ts < bk.end.getTime());
    if (!b) return;
    if (t.sentiment === "negativo") b.neg++;
    else if (t.sentiment === "positivo") b.pos++;
    else b.neu++;
  });

  const W = 800, H = 220, pad = { l: 36, r: 16, t: 14, b: 30 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const max = Math.max(...buckets.map(b => b.neg + b.neu + b.pos), 1);
  const x = i => buckets.length === 1 ? pad.l + innerW/2 : pad.l + (i / (buckets.length - 1)) * innerW;
  const y = v => pad.t + innerH - (v / max) * innerH;

  const series = (key, color) => {
    let path = "";
    buckets.forEach((b, i) => path += (i === 0 ? "M" : "L") + x(i) + "," + y(b[key]));
    return <path d={path} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>;
  };
  const area = (key, color) => {
    let path = "M" + x(0) + "," + y(0);
    buckets.forEach((b, i) => path += "L" + x(i) + "," + y(b[key]));
    path += "L" + x(buckets.length - 1) + "," + y(0) + "Z";
    return <path d={path} fill={color} opacity="0.10"/>;
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 14, marginBottom: 8, fontSize: 11.5, color: "var(--ink-3)" }}>
        <span><span style={{ display: "inline-block", width: 14, height: 2, background: "var(--neg)", borderRadius: 1, verticalAlign: "middle", marginRight: 5 }}/>Negativo</span>
        <span><span style={{ display: "inline-block", width: 14, height: 2, background: "var(--ink-4)", borderRadius: 1, verticalAlign: "middle", marginRight: 5 }}/>Neutral</span>
        <span><span style={{ display: "inline-block", width: 14, height: 2, background: "var(--pos)", borderRadius: 1, verticalAlign: "middle", marginRight: 5 }}/>Positivo</span>
        <span style={{ marginLeft: "auto" }}>{useWeekly ? "Buckets semanales" : "Buckets diarios"} · {buckets.length} puntos</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: "100%", height: H, display: "block" }}>
        <g stroke="var(--ink-6)">
          {[0.25, 0.5, 0.75, 1].map((g, i) =>
            <line key={i} x1={pad.l} x2={W - pad.r} y1={pad.t + innerH * (1 - g)} y2={pad.t + innerH * (1 - g)}/>
          )}
        </g>
        {area("neg", "var(--neg)")}
        {series("neu", "var(--ink-4)")}
        {series("pos", "var(--pos)")}
        {series("neg", "var(--neg)")}
        {buckets.map((b, i) => <circle key={i} cx={x(i)} cy={y(b.neg)} r="3" fill="var(--neg)"/>)}
        <g fontSize="10" fill="var(--ink-4)">
          <text x={pad.l - 6} y={y(max) + 3} textAnchor="end">{max}</text>
          <text x={pad.l - 6} y={y(0)} textAnchor="end">0</text>
        </g>
        <g fontSize="10" fill="var(--ink-4)">
          {buckets.map((b, i) => {
            const step = Math.max(1, Math.ceil(buckets.length / 8));
            if (i % step !== 0 && i !== buckets.length - 1) return null;
            return <text key={i} x={x(i)} y={H - 10} textAnchor="middle">{b.label}</text>;
          })}
        </g>
      </svg>
    </div>
  );
}

function ToneBreakdown({ tickets }) {
  const tones = VOC_DATA.USER_TONES;
  const total = tickets.length || 1;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {tones.map((t, i) => {
        const count = tickets.filter(x => x.user_tone === t.code).length;
        const pct = (count / total) * 100;
        const color = t.polarity === "negativo" ? "var(--neg)" : t.polarity === "positivo" ? "var(--pos)" : "var(--ink-4)";
        return (
          <div key={i}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
              <span style={{ fontSize: 18 }}>{t.icon}</span>
              <span style={{ fontSize: 13, color: "var(--ink-1)", fontWeight: 500 }}>{t.code}</span>
              <span style={{ marginLeft: "auto", fontVariantNumeric: "tabular-nums", fontWeight: 700, color: "var(--ink-1)" }}>{count}</span>
              <span style={{ fontSize: 11.5, color: "var(--ink-3)", minWidth: 36, textAlign: "right" }}>{Math.round(pct)}%</span>
            </div>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${pct}%`, background: color }}/>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ResolutionGrid({ tickets }) {
  const total = tickets.length || 1;
  const items = VOC_DATA.RESOLUTIONS.map(r => ({
    label: r.code,
    color: r.color,
    value: tickets.filter(t => t.resolution_status === r.code).length,
  })).filter(i => i.value > 0);
  const max = Math.max(...items.map(i => i.value), 1);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
      {items.map((it, i) => (
        <div key={i} style={{
          padding: "14px 16px", borderRadius: 10,
          background: "var(--paper)",
          border: "1px solid var(--ink-6)",
          position: "relative", overflow: "hidden",
        }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: it.color }}/>
          <div style={{ paddingLeft: 8 }}>
            <div style={{ fontSize: 11.5, color: "var(--ink-3)", lineHeight: 1.3 }}>{it.label}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 6 }}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em", color: it.color }}>{it.value}</span>
              <span style={{ fontSize: 11.5, color: "var(--ink-4)" }}>{Math.round((it.value / total) * 100)}%</span>
            </div>
            <div className="bar-track" style={{ height: 5, marginTop: 6 }}>
              <div className="bar-fill" style={{ width: `${(it.value / max) * 100}%`, background: it.color }}/>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// =========================================================
// 4. CONVERSATIONS EXPLORER
// =========================================================
function ConversationsView({ tickets, search, onOpen, topFrictions, frictionFilter, onFrictionFilter }) {
  return (
    <div>
      <div className="section-head">
        <div>
          <h2><I.MessageCircle size={16} className="icon" style={{ marginRight: 6, verticalAlign: "-3px", color: "var(--brand-primary)" }}/>Explorador de conversaciones</h2>
          <span className="section-sub">{tickets.length} conversaciones · ordenadas por más recientes</span>
        </div>
      </div>

      {/* Top 4 fricción quick filter */}
      {topFrictions && topFrictions.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 14 }}>
          <span style={{ fontSize: 11.5, color: "var(--ink-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em", marginRight: 4 }}>
            Top fricciones de la semana
          </span>
          <button
            className="friction-pill"
            data-active={!frictionFilter}
            onClick={() => onFrictionFilter(null)}
          >
            Todas
            <span className="pill-count">{tickets.length}</span>
          </button>
          {topFrictions.slice(0, 4).map((f, i) => {
            const active = frictionFilter === f.name;
            return (
              <button
                key={i}
                className="friction-pill"
                data-active={active}
                onClick={() => onFrictionFilter(active ? null : f.name)}
                title={`${f.l1} · ${f.l2}${f.l3 ? " · " + f.l3 : ""}`}
              >
                <span className="pill-rank">{i + 1}</span>
                {f.name}
                <span className="pill-count">{f.count}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="conv-list">
        {tickets.map(t => (
          <div key={t.ticket_id} className="conv-row" onClick={() => onOpen(t)}>
            <div>
              <div className="top">
                <span style={{ fontSize: 14 }}>{t.country_flag}</span>
                <Tag kind={tierClass(t.segment_type)}>{t.segment_type}</Tag>
                <Tag kind="vert">{t.business_vertical}</Tag>
                <SentPill sentiment={t.sentiment}/>
                <span style={{ fontSize: 11, color: "var(--ink-3)" }}>· {t.user_tone}</span>
                <span style={{ marginLeft: "auto" }} className="ticket-id">{t.ticket_id}</span>
              </div>
              <div className="quote" style={{ marginTop: 6 }}>
                <strong>{t.user_name}:</strong> "{highlightText(t.message, search)}"
              </div>
              <div style={{ fontSize: 12, color: "var(--ink-3)", marginTop: 6, lineHeight: 1.5 }}>
                <strong>Resumen IA: </strong>{highlightText(t.summary, search)}
              </div>
              <div className="tags">
                <Tag kind="l1">L1 · {t.contact_reason_l1}</Tag>
                <Tag kind="l2">L2 · {t.contact_reason_l2}</Tag>
                {t.contact_reason_l3 && <Tag kind="l3">L3 · {t.contact_reason_l3}</Tag>}
                <Tag>Intent · {t.intent}</Tag>
                <ResolutionTag status={t.resolution_status}/>
              </div>
            </div>
            <div className="meta-side">
              <div style={{ fontSize: 11, color: "var(--ink-3)" }}>{new Date(t.date).toLocaleString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
              <div style={{ fontSize: 11, color: "var(--ink-3)" }}>{t.service}</div>
              <div className="ticket-id">★ {t.survey_rating || "—"} · conf {t.confidence_score}%</div>
            </div>
          </div>
        ))}
        {tickets.length === 0 && (
          <div className="card" style={{ textAlign: "center", padding: 40, color: "var(--ink-3)" }}>
            Sin conversaciones que coincidan con los filtros actuales.
          </div>
        )}
      </div>
    </div>
  );
}

// =========================================================
// Conversation Modal
// =========================================================

// Build per-message timestamps (synthetic). Real data only has DATE for the whole conversation.
// We seed from ticket.date and add realistic increments (30s to 3min between turns).
function buildMessageTimestamps(ticket) {
  const start = new Date(ticket.date).getTime();
  const out = [];
  let cursor = start;
  ticket.conversation.forEach((m, i) => {
    if (i === 0) {
      cursor = start;
    } else {
      // 25s – 180s between turns; longer for agent first responses
      const delta = 25000 + Math.floor((i * 137 + (m.text?.length || 0) * 11) % 155000);
      cursor += delta;
    }
    out.push(cursor);
  });
  return out;
}

function IdsDropdown({ ticket }) {
  const [open, setOpen] = useStateV(false);
  const ref = useRefV(null);
  const [copied, setCopied] = useStateV(null);

  useEffectV(() => {
    if (!open) return;
    function onDown(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function copy(value, key) {
    navigator.clipboard?.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1400);
  }

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 8,
          padding: "10px 12px", borderRadius: 10,
          background: open ? "var(--ink-1)" : "var(--ink-8)",
          color: open ? "#fff" : "var(--ink-1)",
          border: "1px solid " + (open ? "var(--ink-1)" : "var(--ink-6)"),
          fontSize: 12.5, fontWeight: 600,
          transition: "background .12s",
        }}
      >
        <I.Tag size={14} stroke={2.2}/>
        Identificadores y enlaces
        <I.ChevronDown size={13} stroke={2.4} style={{ marginLeft: "auto", transform: open ? "rotate(180deg)" : "none", transition: "transform .15s" }}/>
      </button>
      {open && (
        <div style={{
          marginTop: 6,
          background: "var(--paper)", border: "1px solid var(--ink-6)",
          borderRadius: 12, boxShadow: "var(--shadow-2)",
          padding: 8, fontSize: 12.5,
          display: "flex", flexDirection: "column", gap: 2,
        }}>
          {[
            { key: "ticket", label: "Ticket ID", value: ticket.ticket_id, copyable: true, mono: true },
            { key: "order",  label: "Order ID",  value: ticket.order_id,  copyable: true, mono: true },
          ].map(item => (
            <div key={item.key} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", borderRadius: 7 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 10.5, color: "var(--ink-4)", textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 600 }}>{item.label}</div>
                <div style={{ fontFamily: item.mono ? "var(--font-mono)" : "inherit", fontSize: 12, color: "var(--ink-1)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {item.value || "—"}
                </div>
              </div>
              {item.copyable && (
                <button
                  onClick={() => copy(item.value, item.key)}
                  style={{ color: copied === item.key ? "var(--pos)" : "var(--ink-3)", padding: "4px", borderRadius: 6 }}
                  title="Copiar"
                >
                  {copied === item.key ? <I.Check size={13} stroke={2.5}/> : <I.Copy size={13} stroke={2}/>}
                </button>
              )}
            </div>
          ))}

          <div style={{ height: 1, background: "var(--ink-7)", margin: "4px 8px" }}/>

          <a
            href={ticket.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "8px", borderRadius: 7,
              color: "var(--ink-1)", textDecoration: "none",
              fontSize: 12.5, fontWeight: 500,
              transition: "background .1s",
            }}
            onMouseEnter={e => e.currentTarget.style.background = "var(--ink-8)"}
            onMouseLeave={e => e.currentTarget.style.background = ""}
          >
            <span style={{ width: 22, height: 22, borderRadius: 6, background: "var(--info-soft)", color: "var(--info)", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <I.External size={11} stroke={2.4}/>
            </span>
            <span style={{ flex: 1 }}>
              <span style={{ display: "block", fontWeight: 600 }}>Abrir en Connect</span>
              <span style={{ display: "block", fontSize: 10.5, color: "var(--ink-3)" }}>Ver orden completa con datos operativos</span>
            </span>
          </a>
          <a
            href={ticket.url_lupe}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "8px", borderRadius: 7,
              color: "var(--ink-1)", textDecoration: "none",
              fontSize: 12.5, fontWeight: 500,
            }}
            onMouseEnter={e => e.currentTarget.style.background = "var(--ink-8)"}
            onMouseLeave={e => e.currentTarget.style.background = ""}
          >
            <span style={{ width: 22, height: 22, borderRadius: 6, background: "#FFE0CC", color: "#B45A00", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <I.External size={11} stroke={2.4}/>
            </span>
            <span style={{ flex: 1 }}>
              <span style={{ display: "block", fontWeight: 600 }}>Abrir en Lupe</span>
              <span style={{ display: "block", fontSize: 10.5, color: "var(--ink-3)" }}>Ver ticket en herramienta de soporte</span>
            </span>
          </a>

          <div style={{ height: 1, background: "var(--ink-7)", margin: "4px 8px" }}/>

          <div style={{ padding: "7px 8px" }}>
            <div style={{ fontSize: 10.5, color: "var(--ink-4)", textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 600, marginBottom: 4 }}>Resolución</div>
            <ResolutionTag status={ticket.resolution_status}/>
          </div>
        </div>
      )}
    </div>
  );
}

function ConvModal({ ticket, onClose, onPrev, onNext, position }) {
  // position = { index, total }
  useEffectV(() => {
    if (!ticket) return;
    function onKey(e) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && onPrev) onPrev();
      else if (e.key === "ArrowRight" && onNext) onNext();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [ticket, onPrev, onNext, onClose]);

  if (!ticket) return null;
  const timestamps = buildMessageTimestamps(ticket);
  const fmtTime = ts => new Date(ts).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });

  const canPrev = position && position.index > 0;
  const canNext = position && position.index < position.total - 1;

  return (
    <div className={`conv-modal-backdrop open`} onClick={onClose}>
      {/* Floating nav arrows OUTSIDE the modal */}
      {onPrev && (
        <button
          className="conv-nav-arrow conv-nav-prev"
          onClick={e => { e.stopPropagation(); onPrev(); }}
          disabled={!canPrev}
          title="Conversación anterior (←)"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </button>
      )}
      {onNext && (
        <button
          className="conv-nav-arrow conv-nav-next"
          onClick={e => { e.stopPropagation(); onNext(); }}
          disabled={!canNext}
          title="Conversación siguiente (→)"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
        </button>
      )}

      <div className="conv-modal" onClick={e => e.stopPropagation()}>
        <div className="conv-modal-head">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
              <span style={{ fontSize: 18 }}>{ticket.country_flag}</span>
              <span style={{ fontSize: 12.5, color: "var(--ink-2)", fontWeight: 600 }}>{ticket.country_name}</span>
              <span style={{ width: 3, height: 3, borderRadius: "50%", background: "var(--ink-5)" }}/>
              <Tag kind={tierClass(ticket.segment_type)}>{ticket.segment_type}</Tag>
              <SentPill sentiment={ticket.sentiment}/>
              {position && (
                <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--ink-4)", fontFamily: "var(--font-mono)" }}>
                  {position.index + 1} / {position.total}
                </span>
              )}
            </div>
            <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700 }}>{ticket.user_name} · {ticket.primary_issue}</h3>
            <div style={{ display: "flex", gap: 5, marginTop: 6, flexWrap: "wrap" }}>
              <Tag kind="l1">{ticket.contact_reason_l1}</Tag>
              <Tag kind="l2">{ticket.contact_reason_l2}</Tag>
              {ticket.contact_reason_l3 && <Tag kind="l3">{ticket.contact_reason_l3}</Tag>}
              <Tag kind="vert">{ticket.business_vertical}</Tag>
            </div>
          </div>
          <button className="btn btn-icon" onClick={onClose} title="Cerrar (Esc)"><I.X size={16}/></button>
        </div>
        <div className="conv-modal-body">
          <div>
            <h4 style={{ fontFamily: "var(--font-display)", fontSize: 13, margin: "0 0 10px", color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".08em" }}>Conversación</h4>
            <div className="chat">
              {ticket.conversation.map((m, i) => {
                const role = m.who === "Client" ? "user" : m.who === "Agent" ? "agent" : "bot";
                const label = m.who === "Client" ? ticket.user_name : m.who === "Agent" ? "Agente humano" : "AI Agent (bot)";
                const prev = ticket.conversation[i - 1];
                const sameAsPrev = prev && prev.who === m.who;
                return (
                  <div key={i} className={`bubble-row bubble-row-${role}`}>
                    {!sameAsPrev && <div className="bubble-who">{label}</div>}
                    <div className={`bubble ${role}`}>{m.text}</div>
                    <div className="bubble-time">{fmtTime(timestamps[i])}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div>
            <h4 style={{ fontFamily: "var(--font-display)", fontSize: 13, margin: "0 0 10px", color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".08em" }}>Metadata IA</h4>
            <div className="meta-list">
              <div>
                <div className="label">Tono del cliente</div>
                <div className="value">{ticket.user_tone}</div>
              </div>
              <div>
                <div className="label">Resumen</div>
                <div className="value" style={{ fontWeight: 400, fontSize: 13, lineHeight: 1.5 }}>{ticket.summary}</div>
              </div>
              <div>
                <div className="label">Intención detectada</div>
                <div className="value">{ticket.intent}</div>
              </div>
              <div>
                <div className="label">Owner team sugerido</div>
                <div className="value">{ticket.owner_team}</div>
              </div>
              <div>
                <div className="label">Vertical (inferido)</div>
                <div className="value">{ticket.business_vertical}</div>
              </div>
              <div>
                <div className="label">Canal · Rating</div>
                <div className="value" style={{ fontSize: 13 }}>{ticket.service} · ★ {ticket.survey_rating}</div>
              </div>
              <div>
                <div className="label">Fecha y hora</div>
                <div className="value" style={{ fontSize: 13 }}>{new Date(ticket.date).toLocaleString("es-MX", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
              </div>
              <div style={{ marginTop: 6 }}>
                <IdsDropdown ticket={ticket}/>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, {
  applyFilters, highlightText, aiOneLiner,
  OverviewView, FrictionsView, SentimentView, ConversationsView, ConvModal,
  ResolutionTag,
});
