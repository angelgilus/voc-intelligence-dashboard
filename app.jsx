/* eslint-disable */
// =========================================================
// SkyReach VOC Intelligence — main App shell
// =========================================================

const { useState: useStateApp, useEffect: useEffectApp, useRef: useRefApp, useMemo: useMemoApp } = React;

const TABS = [
  { id: "overview",     label: "Resumen",          icon: I.Layout,    },
  { id: "conversations",label: "Conversaciones",   icon: I.MessageCircle, },
  { id: "sentiment",    label: "Sentimiento",      icon: I.Heart,     },
  { id: "frictions",    label: "Top fricciones",   icon: I.Flame,     },
];

function FilterChip({ label, value, onClear, onClick, active }) {
  return (
    <button className={`filter-chip ${active ? "active" : ""}`} onClick={onClick}>
      <span className="chip-label">{label}</span>
      {value && <span className="chip-value">{value}</span>}
      <I.ChevronDown size={12} stroke={2.2}/>
      {value && (
        <span className="chip-clear" onClick={e => { e.stopPropagation(); onClear && onClear(); }}>
          <I.X size={10} stroke={2.5}/>
        </span>
      )}
    </button>
  );
}

function MultiSelectDropdown({ options, selected, onChange, renderOption, sectionLabel, onClose }) {
  const ref = useRefApp(null);
  useEffectApp(() => {
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  function toggle(val) {
    onChange(selected.includes(val) ? selected.filter(v => v !== val) : [...selected, val]);
  }

  return (
    <div ref={ref} className="dropdown" onClick={e => e.stopPropagation()}>
      {sectionLabel && <div className="dropdown-section">{sectionLabel}</div>}
      {options.map((o, i) => {
        const val = typeof o === "object" ? o.value : o;
        const isSel = selected.includes(val);
        return (
          <button key={i} className={`dropdown-item ${isSel ? "selected" : ""}`} onClick={() => toggle(val)}>
            {renderOption ? renderOption(o, isSel) : (typeof o === "object" ? o.label : o)}
            {isSel && <I.Check size={14} stroke={2.4} className="icon" style={{ marginLeft: "auto" }}/>}
          </button>
        );
      })}
      {selected.length > 0 && (
        <>
          <div style={{ height: 1, background: "var(--ink-6)", margin: "6px 0" }}/>
          <button className="dropdown-item" onClick={() => onChange([])} style={{ color: "var(--brand-primary)", fontWeight: 600 }}>
            Limpiar selección
          </button>
        </>
      )}
    </div>
  );
}

function FilterBar({ filters, setFilters, tab }) {
  const [openChip, setOpenChip] = useStateApp(null);
  const showSearch = tab !== "overview";

  const setField = (k, v) => setFilters(f => ({ ...f, [k]: v }));

  function chipValueLabel(arr, single = "1 seleccionado", multi = "seleccionados") {
    if (!arr.length) return null;
    if (arr.length === 1) return arr[0];
    return `${arr.length} ${arr.length === 1 ? single : multi}`;
  }

  const allL2 = useMemoApp(() => {
    const out = new Set();
    Object.values(VOC_DATA.TAXONOMY).forEach(l2map => Object.keys(l2map).forEach(l2 => out.add(l2)));
    return [...out];
  }, []);
  const allL3 = useMemoApp(() => {
    const out = new Set();
    Object.values(VOC_DATA.TAXONOMY).forEach(l2map => Object.values(l2map).forEach(arr => arr.forEach(l3 => out.add(l3))));
    return [...out];
  }, []);

  return (
    <div className="filterbar">
      {showSearch && (
        <div className="searchbox">
          <I.Search size={14} stroke={2.2} className="icon" style={{ color: "var(--ink-4)" }}/>
          <input
            placeholder="Buscar: demora, equipaje, reembolso…"
            value={filters.search}
            onChange={e => setField("search", e.target.value)}
          />
          {filters.search && (
            <button onClick={() => setField("search", "")} style={{ color: "var(--ink-4)" }}>
              <I.X size={13} stroke={2.4}/>
            </button>
          )}
        </div>
      )}

      <DateFilter value={filters.dateRange} onChange={(r) => setField("dateRange", r)}/>

      <div style={{ position: "relative" }}>
        <FilterChip
          label="País"
          value={filters.countries.length ? (filters.countries.length === 1 ? VOC_DATA.COUNTRIES.find(c => c.code === filters.countries[0])?.flag + " " + VOC_DATA.COUNTRIES.find(c => c.code === filters.countries[0])?.name : `${filters.countries.length} países`) : null}
          active={openChip === "country"}
          onClick={() => setOpenChip(openChip === "country" ? null : "country")}
          onClear={() => setField("countries", [])}
        />
        {openChip === "country" && (
          <MultiSelectDropdown
            sectionLabel="Países"
            options={VOC_DATA.COUNTRIES.map(c => ({ value: c.code, label: c.name, flag: c.flag }))}
            selected={filters.countries}
            onChange={v => setField("countries", v)}
            renderOption={(o, isSel) => (
              <>
                <span className="flag">{o.flag}</span>
                <span style={{ flex: 1 }}>{o.label}</span>
              </>
            )}
            onClose={() => setOpenChip(null)}
          />
        )}
      </div>

      <div style={{ position: "relative" }}>
        <FilterChip
          label="Tier"
          value={chipValueLabel(filters.tiers)}
          active={openChip === "tier"}
          onClick={() => setOpenChip(openChip === "tier" ? null : "tier")}
          onClear={() => setField("tiers", [])}
        />
        {openChip === "tier" && (
          <MultiSelectDropdown
            sectionLabel="Tier de usuario"
            options={VOC_DATA.TIERS}
            selected={filters.tiers}
            onChange={v => setField("tiers", v)}
            onClose={() => setOpenChip(null)}
          />
        )}
      </div>

      <div style={{ position: "relative" }}>
        <FilterChip
          label="L1"
          value={chipValueLabel(filters.l1)}
          active={openChip === "l1"}
          onClick={() => setOpenChip(openChip === "l1" ? null : "l1")}
          onClear={() => setField("l1", [])}
        />
        {openChip === "l1" && (
          <MultiSelectDropdown
            sectionLabel="Categoría L1"
            options={Object.keys(VOC_DATA.TAXONOMY)}
            selected={filters.l1}
            onChange={v => setField("l1", v)}
            onClose={() => setOpenChip(null)}
          />
        )}
      </div>

      <div style={{ position: "relative" }}>
        <FilterChip
          label="L2"
          value={chipValueLabel(filters.l2)}
          active={openChip === "l2"}
          onClick={() => setOpenChip(openChip === "l2" ? null : "l2")}
          onClear={() => setField("l2", [])}
        />
        {openChip === "l2" && (
          <MultiSelectDropdown
            sectionLabel="Categoría L2"
            options={allL2}
            selected={filters.l2}
            onChange={v => setField("l2", v)}
            onClose={() => setOpenChip(null)}
          />
        )}
      </div>

      <div style={{ position: "relative" }}>
        <FilterChip
          label="L3"
          value={chipValueLabel(filters.l3)}
          active={openChip === "l3"}
          onClick={() => setOpenChip(openChip === "l3" ? null : "l3")}
          onClear={() => setField("l3", [])}
        />
        {openChip === "l3" && (
          <MultiSelectDropdown
            sectionLabel="Submotivo L3"
            options={allL3}
            selected={filters.l3}
            onChange={v => setField("l3", v)}
            onClose={() => setOpenChip(null)}
          />
        )}
      </div>

      <div style={{ position: "relative" }}>
        <FilterChip
          label="Sentimiento"
          value={chipValueLabel(filters.sentiment)}
          active={openChip === "sentiment"}
          onClick={() => setOpenChip(openChip === "sentiment" ? null : "sentiment")}
          onClear={() => setField("sentiment", [])}
        />
        {openChip === "sentiment" && (
          <MultiSelectDropdown
            options={VOC_DATA.SENTIMENTS.map(s => ({ value: s.code, label: s.label, color: s.color }))}
            selected={filters.sentiment}
            onChange={v => setField("sentiment", v)}
            renderOption={(o) => (<><span style={{ width: 8, height: 8, borderRadius: "50%", background: o.color, display: "inline-block" }}/><span>{o.label}</span></>)}
            onClose={() => setOpenChip(null)}
          />
        )}
      </div>

      <div style={{ position: "relative" }}>
        <FilterChip
          label="Intención"
          value={chipValueLabel(filters.intent)}
          active={openChip === "intent"}
          onClick={() => setOpenChip(openChip === "intent" ? null : "intent")}
          onClear={() => setField("intent", [])}
        />
        {openChip === "intent" && (
          <MultiSelectDropdown
            options={VOC_DATA.INTENTS}
            selected={filters.intent}
            onChange={v => setField("intent", v)}
            onClose={() => setOpenChip(null)}
          />
        )}
      </div>

      <div style={{ position: "relative" }}>
        <FilterChip
          label="Vertical"
          value={chipValueLabel(filters.vertical)}
          active={openChip === "vertical"}
          onClick={() => setOpenChip(openChip === "vertical" ? null : "vertical")}
          onClear={() => setField("vertical", [])}
        />
        {openChip === "vertical" && (
          <MultiSelectDropdown
            options={VOC_DATA.VERTICALS}
            selected={filters.vertical}
            onChange={v => setField("vertical", v)}
            onClose={() => setOpenChip(null)}
          />
        )}
      </div>

      <div style={{ flex: 1 }}/>
      {(filters.countries.length || filters.tiers.length || filters.l1.length || filters.l2.length || filters.l3.length || filters.sentiment.length || filters.intent.length || filters.vertical.length || filters.search || filters.dateRange) ? (
        <button className="btn" style={{ fontSize: 12, padding: "6px 11px" }} onClick={() => {
          setFilters({ ...emptyFilters() });
        }}>
          <I.X size={12} stroke={2.2}/> Limpiar filtros
        </button>
      ) : null}
    </div>
  );
}

function emptyFilters() {
  return {
    countries: [], tiers: [], l1: [], l2: [], l3: [],
    sentiment: [], intent: [], vertical: [],
    search: "", dateRange: null,
  };
}

// =========================================================
// Date Range Filter
// =========================================================
function startOf(date, unit) {
  const d = new Date(date);
  d.setHours(0,0,0,0);
  if (unit === "day") return d;
  if (unit === "week") {
    const day = (d.getDay() + 6) % 7; // Monday = 0
    d.setDate(d.getDate() - day);
    return d;
  }
  if (unit === "month") { d.setDate(1); return d; }
  if (unit === "year")  { d.setMonth(0, 1); return d; }
  return d;
}
function endOf(date, unit) {
  const d = startOf(date, unit);
  if (unit === "day")   d.setDate(d.getDate() + 1);
  if (unit === "week")  d.setDate(d.getDate() + 7);
  if (unit === "month") d.setMonth(d.getMonth() + 1);
  if (unit === "year")  d.setFullYear(d.getFullYear() + 1);
  d.setMilliseconds(d.getMilliseconds() - 1);
  return d;
}
function fmtDate(d) {
  return new Date(d).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "2-digit" });
}
function fmtDateShort(d) {
  return new Date(d).toLocaleDateString("es-MX", { day: "2-digit", month: "short" });
}
function toInputDate(d) {
  const dt = new Date(d);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
function buildPresets() {
  const today = new Date();
  const presets = [
    { id: "today", label: "Hoy", get: () => ({ start: startOf(today, "day").getTime(), end: endOf(today, "day").getTime() }) },
    { id: "yesterday", label: "Ayer", get: () => {
      const y = new Date(today); y.setDate(y.getDate() - 1);
      return { start: startOf(y, "day").getTime(), end: endOf(y, "day").getTime() };
    } },
    { id: "7d", label: "Últimos 7 días", get: () => {
      const s = new Date(today); s.setDate(s.getDate() - 6);
      return { start: startOf(s, "day").getTime(), end: endOf(today, "day").getTime() };
    } },
    { id: "14d", label: "Últimos 14 días", get: () => {
      const s = new Date(today); s.setDate(s.getDate() - 13);
      return { start: startOf(s, "day").getTime(), end: endOf(today, "day").getTime() };
    } },
    { id: "30d", label: "Últimos 30 días", get: () => {
      const s = new Date(today); s.setDate(s.getDate() - 29);
      return { start: startOf(s, "day").getTime(), end: endOf(today, "day").getTime() };
    } },
    { id: "this_week", label: "Esta semana", get: () => ({ start: startOf(today, "week").getTime(), end: endOf(today, "week").getTime() }) },
    { id: "last_week", label: "Semana pasada", get: () => {
      const s = startOf(today, "week"); s.setDate(s.getDate() - 7);
      const e = endOf(s, "week");
      return { start: s.getTime(), end: e.getTime() };
    } },
    { id: "this_month", label: "Este mes", get: () => ({ start: startOf(today, "month").getTime(), end: endOf(today, "month").getTime() }) },
    { id: "last_month", label: "Mes pasado", get: () => {
      const s = startOf(today, "month"); s.setMonth(s.getMonth() - 1);
      const e = endOf(s, "month");
      return { start: s.getTime(), end: e.getTime() };
    } },
    { id: "ytd", label: "Año a la fecha", get: () => ({ start: startOf(today, "year").getTime(), end: endOf(today, "day").getTime() }) },
  ];
  return presets;
}

function DateFilter({ value, onChange }) {
  const [open, setOpen] = useStateApp(false);
  const [customStart, setCustomStart] = useStateApp(value?.start ? toInputDate(value.start) : "");
  const [customEnd, setCustomEnd] = useStateApp(value?.end ? toInputDate(value.end) : "");
  const ref = useRefApp(null);
  useEffectApp(() => {
    function onDown(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    if (open) document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const presets = useMemoApp(() => buildPresets(), []);
  const activePresetId = value?.presetId;

  function applyPreset(p) {
    const r = p.get();
    onChange({ ...r, presetId: p.id, label: p.label });
    setOpen(false);
  }
  function applyCustom() {
    if (!customStart || !customEnd) return;
    const start = new Date(customStart); start.setHours(0,0,0,0);
    const end = new Date(customEnd);   end.setHours(23,59,59,999);
    onChange({
      start: start.getTime(),
      end: end.getTime(),
      presetId: "custom",
      label: `${fmtDateShort(start)} – ${fmtDateShort(end)}`
    });
    setOpen(false);
  }

  const chipValue = value?.label || null;

  return (
    <div style={{ position: "relative" }} ref={ref}>
      <button className={`filter-chip ${open ? "active" : ""} ${value ? "active" : ""}`} onClick={() => setOpen(o => !o)}>
        <I.Calendar size={13} stroke={2.1}/>
        <span className="chip-label">Periodo</span>
        {chipValue && <span className="chip-value">{chipValue}</span>}
        <I.ChevronDown size={12} stroke={2.2}/>
        {value && (
          <span className="chip-clear" onClick={e => { e.stopPropagation(); onChange(null); }}>
            <I.X size={10} stroke={2.5}/>
          </span>
        )}
      </button>
      {open && (
        <div className="dropdown" style={{ width: 360, maxHeight: "none", padding: 0 }} onClick={e => e.stopPropagation()}>
          <div style={{ display: "grid", gridTemplateColumns: "150px 1fr" }}>
            <div style={{ borderRight: "1px solid var(--ink-6)", padding: 6 }}>
              <div className="dropdown-section" style={{ padding: "8px 8px 4px" }}>Rangos rápidos</div>
              {presets.map(p => (
                <button key={p.id}
                        className={`dropdown-item ${activePresetId === p.id ? "selected" : ""}`}
                        onClick={() => applyPreset(p)}>
                  <span style={{ fontSize: 12.5 }}>{p.label}</span>
                </button>
              ))}
            </div>
            <div style={{ padding: 12 }}>
              <div className="dropdown-section" style={{ padding: "4px 0 8px" }}>Rango personalizado</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <label style={{ fontSize: 11.5, color: "var(--ink-3)" }}>
                  <div style={{ marginBottom: 4 }}>Desde</div>
                  <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)}
                         style={{ width: "100%", padding: "7px 9px", borderRadius: 8, border: "1px solid var(--ink-5)", fontFamily: "inherit", fontSize: 12.5 }}/>
                </label>
                <label style={{ fontSize: 11.5, color: "var(--ink-3)" }}>
                  <div style={{ marginBottom: 4 }}>Hasta</div>
                  <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)}
                         style={{ width: "100%", padding: "7px 9px", borderRadius: 8, border: "1px solid var(--ink-5)", fontFamily: "inherit", fontSize: 12.5 }}/>
                </label>
                <button className="btn btn-primary" style={{ justifyContent: "center" }}
                        disabled={!customStart || !customEnd}
                        onClick={applyCustom}>
                  Aplicar rango
                </button>
                {value && (
                  <button className="btn btn-ghost" style={{ justifyContent: "center", fontSize: 12 }}
                          onClick={() => { onChange(null); setOpen(false); }}>
                    Limpiar
                  </button>
                )}
                <div style={{ fontSize: 11, color: "var(--ink-4)", lineHeight: 1.45 }}>
                  Tip: usa los rangos rápidos para días específicos (<em>Ayer</em>), semanas (<em>Esta semana</em>), o meses (<em>Mes pasado</em>). Para "desde febrero hasta hoy" usa el rango personalizado.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Header({ tab, setTab, onAskAI, onExport, periodLabel }) {
  const showAskAI = tab !== "overview";
  return (
    <div className="header">
      <div className="header-inner">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h1 className="page-title">VOC Intelligence</h1>
            <span style={{ background: "var(--brand-soft)", color: "var(--brand-deep)", padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, letterSpacing: ".04em" }}>BETA</span>
          </div>
          <div className="page-sub">{periodLabel}</div>
        </div>

        <div style={{ marginLeft: 24 }}>
          <div className="tabs">
            {TABS.map(t => (
              <button key={t.id} className={`tab ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <t.icon size={14} stroke={tab === t.id ? 2.2 : 1.9}/>
                  {t.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="h-spacer"/>

        <button className="btn btn-ghost" onClick={onExport}>
          <I.Sheet size={14}/> Exportar a Sheets
        </button>
      </div>
    </div>
  );
}

function Sidebar({ tickets, openConversations, openSentiment, tab, setTab }) {
  // Quick agg
  const fr = VOC_DATA.aggregateFrictions(tickets);
  const top3 = fr.slice(0, 3);
  const neg = tickets.filter(t => t.sentiment === "negativo").length;

  return (
    <div className="sidebar">
      <div className="sidebar-inner">
        <div className="brand">
          <div className="brand-mark">R</div>
          <div className="brand-text">
            <strong>SkyReach</strong>
            <span>VOC Intelligence</span>
          </div>
        </div>

        <div className="nav">
          <div className="nav-label">Análisis</div>
          {TABS.map(t => (
            <button key={t.id} className={`nav-item ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
              <t.icon size={15} stroke={tab === t.id ? 2.2 : 1.9}/>
              {t.label}
              {t.id === "conversations" && <span className="badge">{tickets.length}</span>}
            </button>
          ))}

        </div>

        <div className="sidebar-foot">
          <div className="user-chip">
            <div className="avatar">DM</div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Daniela M.</span>
              <small>CX Analytics · MX</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExportModal({ open, onClose, tickets, filters, context }) {
  const [step, setStep] = useStateApp("preview"); // preview | exporting | done
  useEffectApp(() => { if (open) setStep("preview"); }, [open]);

  if (!open) return null;

  const friction = context?.friction;
  const frictions = friction ? [friction] : VOC_DATA.aggregateFrictions(tickets).slice(0, 10);
  const title = friction ? `Exportar fricción "${friction.name}"` : "Exportar a Google Sheets";
  const subtitle = friction
    ? `${tickets.length} conversaciones · ${friction.l1} / ${friction.l2}${friction.l3 ? " / " + friction.l3 : ""}`
    : `${tickets.length} conversaciones · ${frictions.length} fricciones · filtros aplicados`;

  function doExport() {
    setStep("exporting");
    setTimeout(() => setStep("done"), 1400);
  }

  return (
    <div className={`conv-modal-backdrop open`} onClick={onClose}>
      <div className="conv-modal" style={{ width: "min(720px, 92vw)" }} onClick={e => e.stopPropagation()}>
        <div className="conv-modal-head">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: "#0F9D58", display: "grid", placeItems: "center", color: "#fff" }}>
                <I.Sheet size={14} stroke={2.2}/>
              </div>
              <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 700 }}>{title}</h3>
            </div>
            <div style={{ color: "var(--ink-3)", fontSize: 12.5 }}>
              {subtitle}
            </div>
          </div>
          <button className="btn btn-icon" onClick={onClose}><I.X size={16}/></button>
        </div>
        <div style={{ padding: "20px 24px 24px", overflowY: "auto" }}>
          {step === "preview" && (
            <>
              <div style={{ fontSize: 13, color: "var(--ink-2)", marginBottom: 14 }}>
                {friction
                  ? "Se exportarán las conversaciones de esta fricción + su tendencia + tabla detallada."
                  : "Se exportarán las siguientes hojas. Puedes deseleccionar lo que no necesites."}
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                {(friction ? [
                  { name: "Resumen de la fricción", desc: `KPIs y metadata de "${friction.name}"`, rows: 8 },
                  { name: "Tendencia en el tiempo", desc: "Volumen total y negativo por día/semana", rows: 30 },
                  { name: "Conversaciones", desc: "Tabla detallada con transcript, tags, resolución", rows: tickets.length },
                ] : [
                  { name: "Resumen ejecutivo", desc: "KPIs principales y filtros aplicados", rows: 12 },
                  { name: "Top fricciones", desc: "Volumen, %, sentimiento, L1/L2/L3, owner, AI summary", rows: frictions.length },
                  { name: "Conversaciones", desc: "Tabla detallada con ticket_id, fechas, tags, transcript", rows: tickets.length },
                  { name: "Tendencia agregada", desc: "Volumen y sentimiento por día", rows: 30 },
                ]).map((s, i) => (
                  <label key={i} style={{
                    display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
                    background: "var(--ink-8)", borderRadius: 10, cursor: "pointer", border: "1px solid var(--ink-6)"
                  }}>
                    <input type="checkbox" defaultChecked style={{ accentColor: "var(--brand-primary)" }}/>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{s.name}</div>
                      <div style={{ fontSize: 12, color: "var(--ink-3)", marginTop: 2 }}>{s.desc}</div>
                    </div>
                    <span className="tag">{s.rows} filas</span>
                  </label>
                ))}
              </div>
              <div style={{ background: "#FFF8F0", border: "1px solid #FFE0CC", borderRadius: 10, padding: "12px 14px", marginTop: 14, fontSize: 12.5 }}>
                <strong>Nota:</strong> en el prototipo esta exportación se simula. En producción se integra con el data warehouse → Google Sheets API
                (la capa de datos ya está parametrizada para reemplazar el archivo local por una query directa a la tabla de calidad de conversaciones en el data warehouse).
              </div>
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
                <button className="btn" onClick={onClose}>Cancelar</button>
                <button className="btn btn-primary" onClick={doExport}>
                  <I.Sheet size={14}/> Exportar a Google Sheets
                </button>
              </div>
            </>
          )}
          {step === "exporting" && (
            <div style={{ padding: "30px 0", textAlign: "center" }}>
              <div className="ai-loading" style={{ justifyContent: "center", marginBottom: 10 }}>
                <span className="pulse"/> Generando hoja de cálculo…
              </div>
              <div style={{ fontSize: 12.5, color: "var(--ink-3)" }}>
                Compilando {tickets.length} filas · aplicando formato · agregando insights IA
              </div>
            </div>
          )}
          {step === "done" && (
            <div style={{ padding: "20px 0", textAlign: "center" }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--pos-soft)", color: "var(--pos)", display: "inline-grid", placeItems: "center", marginBottom: 12 }}>
                <I.Check size={26} stroke={2.4}/>
              </div>
              <h4 style={{ fontFamily: "var(--font-display)", margin: 0, fontSize: 17 }}>Exportación completada</h4>
              <div style={{ fontSize: 13, color: "var(--ink-3)", marginTop: 6 }}>
                Tu hoja "SkyReach VOC · Semana actual" está lista en Google Drive.
              </div>
              <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 18 }}>
                <button className="btn btn-ghost" onClick={onClose}>Cerrar</button>
                <button className="btn btn-primary">
                  <I.External size={14} stroke={2.2}/> Abrir en Google Sheets
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// =========================================================
// Friction Trend Chart — single friction over time
// =========================================================
function FrictionTrendChart({ rows, dateRange }) {
  // Pick range
  let start, end;
  if (dateRange?.start && dateRange?.end) {
    start = new Date(dateRange.start); end = new Date(dateRange.end);
  } else if (rows.length) {
    const ds = rows.map(r => new Date(r.date).getTime());
    start = new Date(Math.min(...ds));
    end = new Date(Math.max(...ds));
  } else {
    return <div style={{ padding: 40, textAlign: "center", color: "var(--ink-3)", fontSize: 13 }}>Sin datos en el rango seleccionado</div>;
  }
  start.setHours(0,0,0,0);
  end.setHours(23,59,59,999);
  const spanDays = Math.max(1, Math.round((end - start) / 86400000));
  const useWeekly = spanDays > 35;
  const bucketMs = useWeekly ? 7*86400000 : 86400000;

  const buckets = [];
  let cur = new Date(start);
  if (useWeekly) {
    // Snap to Monday
    const day = (cur.getDay() + 6) % 7;
    cur.setDate(cur.getDate() - day);
  }
  while (cur <= end) {
    const next = new Date(cur.getTime() + bucketMs);
    buckets.push({
      start: new Date(cur),
      end:   new Date(next),
      label: useWeekly ? `${cur.getDate()}/${cur.getMonth()+1}` : `${cur.getDate()}/${cur.getMonth()+1}`,
      total: 0, neg: 0, neu: 0, pos: 0,
    });
    cur = next;
  }

  rows.forEach(r => {
    const t = new Date(r.date).getTime();
    const b = buckets.find(bk => t >= bk.start.getTime() && t < bk.end.getTime());
    if (!b) return;
    b.total++;
    if (r.sentiment === "negativo") b.neg++;
    else if (r.sentiment === "positivo") b.pos++;
    else b.neu++;
  });

  const max = Math.max(...buckets.map(b => b.total), 1);
  const W = 800, H = 200, pad = { l: 36, r: 16, t: 14, b: 28 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const x = (i) => buckets.length === 1 ? pad.l + innerW / 2 : pad.l + (i / (buckets.length - 1)) * innerW;
  const y = (v) => pad.t + innerH - (v / max) * innerH;

  // Build paths
  let totalPath = "";
  let totalAreaPath = "";
  buckets.forEach((b, i) => {
    totalPath += (i === 0 ? "M" : "L") + x(i) + "," + y(b.total);
  });
  totalAreaPath = "M" + x(0) + "," + y(0);
  buckets.forEach((b, i) => totalAreaPath += "L" + x(i) + "," + y(b.total));
  totalAreaPath += "L" + x(buckets.length - 1) + "," + y(0) + "Z";

  const peakIdx = buckets.reduce((mx, b, i) => b.total > buckets[mx].total ? i : mx, 0);
  const lastIdx = buckets.length - 1;

  // Sparkline trend indicator
  const half = Math.floor(buckets.length / 2);
  const earlySum = buckets.slice(0, half).reduce((s, b) => s + b.total, 0);
  const lateSum = buckets.slice(half).reduce((s, b) => s + b.total, 0);
  const trendDelta = earlySum > 0 ? Math.round(((lateSum - earlySum) / earlySum) * 100) : null;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10, fontSize: 11.5, color: "var(--ink-3)" }}>
        <span><span style={{ display: "inline-block", width: 14, height: 2, background: "var(--brand-primary)", borderRadius: 1, verticalAlign: "middle", marginRight: 5 }}/>Menciones</span>
        <span style={{ marginLeft: "auto", fontSize: 11 }}>{useWeekly ? "Buckets semanales" : "Buckets diarios"} · {buckets.length} puntos</span>
        {trendDelta != null && (
          <span style={{
            background: trendDelta > 0 ? "var(--neg-soft)" : "var(--pos-soft)",
            color: trendDelta > 0 ? "var(--neg)" : "var(--pos)",
            padding: "2px 8px", borderRadius: 999, fontWeight: 700, fontSize: 11,
          }}>
            {trendDelta > 0 ? "↑" : trendDelta < 0 ? "↓" : "→"} {Math.abs(trendDelta)}% 2da mitad vs 1ra
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: "100%", height: H, display: "block" }}>
        {/* Grid */}
        <g stroke="var(--ink-6)">
          {[0.25, 0.5, 0.75, 1].map((g, i) =>
            <line key={i} x1={pad.l} x2={W - pad.r} y1={pad.t + innerH * (1 - g)} y2={pad.t + innerH * (1 - g)}/>
          )}
        </g>
        {/* Total area */}
        <path d={totalAreaPath} fill="var(--brand-primary)" opacity="0.10"/>
        {/* Total line */}
        <path d={totalPath} fill="none" stroke="var(--brand-primary)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
        {/* Dots */}
        {buckets.map((b, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(b.total)} r={i === peakIdx ? 5 : 3} fill={i === peakIdx ? "var(--brand-deep)" : "var(--brand-primary)"}/>
          </g>
        ))}
        {/* Y axis labels */}
        <g fontSize="10" fill="var(--ink-4)">
          <text x={pad.l - 6} y={y(max) + 3} textAnchor="end">{max}</text>
          <text x={pad.l - 6} y={y(max/2) + 3} textAnchor="end">{Math.round(max/2)}</text>
          <text x={pad.l - 6} y={y(0)} textAnchor="end">0</text>
        </g>
        {/* X axis labels */}
        <g fontSize="10" fill="var(--ink-4)">
          {buckets.map((b, i) => {
            const step = Math.max(1, Math.ceil(buckets.length / 8));
            if (i % step !== 0 && i !== lastIdx) return null;
            return <text key={i} x={x(i)} y={H - 8} textAnchor="middle">{b.label}</text>;
          })}
        </g>
        {/* Peak callout */}
        {buckets[peakIdx].total > 0 && (
          <g>
            <line x1={x(peakIdx)} x2={x(peakIdx)} y1={y(buckets[peakIdx].total) - 8} y2={pad.t} stroke="var(--brand-primary)" strokeDasharray="2 3" strokeWidth="1" opacity="0.5"/>
            <text x={x(peakIdx)} y={pad.t - 2} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--brand-primary)">
              Pico · {buckets[peakIdx].total}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

// =========================================================
// Friction Detail Panel — slides up modal
// =========================================================
function FrictionDetail({ friction, dateRange, onClose, onAskAI, onExport }) {
  if (!friction) return null;
  const negRows = friction.rows.filter(t => t.sentiment === "negativo");
  const examples = negRows.length ? negRows.slice(0, 5) : friction.rows.slice(0, 5);
  const totalAll = friction.count;
  // Total in current filtered context (denominator for % of total). We pass via prop if available, else use friction.count.

  return (
    <div className={`conv-modal-backdrop open`} onClick={onClose}>
      <div className="conv-modal" style={{ width: "min(960px, 94vw)", maxHeight: "90vh" }} onClick={e => e.stopPropagation()}>
        <div className="conv-modal-head">
          <div>
            <div className="rank" style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, fontSize: 11, color: "var(--ink-4)", letterSpacing: ".1em", textTransform: "uppercase", fontWeight: 700 }}>
              Fricción · {friction.l1} · {friction.vertical}
            </div>
            <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>{friction.name}</h3>
            <div style={{ display: "flex", gap: 5, marginTop: 8, flexWrap: "wrap" }}>
              <Tag kind="l1">L1 · {friction.l1}</Tag>
              <Tag kind="l2">L2 · {friction.l2}</Tag>
              {friction.l3 && <Tag kind="l3">L3 · {friction.l3}</Tag>}
              <Tag kind="vert">{friction.vertical}</Tag>
              <Tag>Owner · {friction.owner}</Tag>
            </div>
          </div>
          <button className="btn btn-icon" onClick={onClose}><I.X size={16}/></button>
        </div>
        <div style={{ padding: "20px 24px 24px", overflowY: "auto" }}>
          {/* Stats */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 14, marginBottom: 18 }}>
            <div style={{ background: "var(--ink-8)", borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, color: "var(--ink-3)" }}>Conversaciones</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em" }}>{friction.count}</div>
            </div>
            <div style={{ background: "var(--ink-8)", borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, color: "var(--ink-3)" }}>Negativas</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em", color: "var(--neg)" }}>
                {friction.neg}
              </div>
              <div style={{ fontSize: 11, color: "var(--ink-3)", marginTop: 2 }}>{Math.round((friction.neg / friction.count) * 100)}% de la fricción</div>
            </div>
            <div style={{ background: "var(--ink-8)", borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, color: "var(--ink-3)" }}>Distribución</div>
              <div style={{ marginTop: 10 }}>
                <SentBar neg={friction.neg} neu={friction.neu} pos={friction.pos}/>
              </div>
            </div>
            <div style={{ background: "var(--ink-8)", borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, color: "var(--ink-3)" }}>Tono predominante</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700, marginTop: 6, lineHeight: 1.2 }}>
                {dominantTone(friction.rows)}
              </div>
            </div>
          </div>

          {/* AI one-liner */}
          <div className="ai-line" style={{ marginBottom: 18 }}>
            <span className="ai-mark">AI</span>
            <div>
              <strong>Resumen de la fricción · </strong>
              {aiOneLiner(friction)}
            </div>
          </div>

          {/* Trend chart */}
          <div style={{ background: "var(--paper)", border: "1px solid var(--ink-6)", borderRadius: 12, padding: "16px 18px", marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 6 }}>
              <h4 style={{ fontFamily: "var(--font-display)", fontSize: 14, margin: 0, fontWeight: 700 }}>
                <I.TrendUp size={14} stroke={2.2} className="icon" style={{ marginRight: 6, verticalAlign: "-2px", color: "var(--brand-primary)" }}/>
                Tendencia en el tiempo
              </h4>
              <span style={{ fontSize: 12, color: "var(--ink-3)" }}>
                Menciones · respeta filtros activos
              </span>
            </div>
            <FrictionTrendChart rows={friction.rows} dateRange={dateRange}/>
          </div>

          {/* Negative conversations */}
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 10 }}>
            <h4 style={{ fontFamily: "var(--font-display)", fontSize: 13, margin: 0, color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".08em" }}>
              {negRows.length ? `Menciones negativas (${negRows.length})` : "Ejemplos representativos"}
            </h4>
            {negRows.length > 5 && (
              <span style={{ fontSize: 12, color: "var(--ink-3)" }}>Mostrando 5 de {negRows.length}</span>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 18 }}>
            {examples.map((t, i) => (
              <div key={i} style={{ background: "var(--paper)", border: "1px solid var(--ink-6)", borderRadius: 10, padding: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: "var(--ink-3)", marginBottom: 6, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 14 }}>{t.country_flag}</span>
                  <strong style={{ color: "var(--ink-1)", fontSize: 12.5 }}>{t.user_name}</strong>
                  <Tag kind={tierClass(t.segment_type)}>{t.segment_type}</Tag>
                  <SentPill sentiment={t.sentiment}/>
                  <span style={{ fontSize: 11, color: "var(--ink-3)" }}>· {t.user_tone}</span>
                  <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--ink-4)" }}>{new Date(t.date).toLocaleDateString("es-MX", { day: "2-digit", month: "short" })}</span>
                </div>
                <div style={{ fontSize: 13, color: "var(--ink-1)", lineHeight: 1.5 }}>"{t.message}"</div>
                <div style={{ fontSize: 11.5, color: "var(--ink-3)", marginTop: 6, lineHeight: 1.45 }}>
                  <strong>Resumen IA: </strong>{t.summary}
                </div>
              </div>
            ))}
          </div>

          {/* Footer actions */}
          <div style={{ display: "flex", gap: 8, justifyContent: "space-between", alignItems: "center", paddingTop: 14, borderTop: "1px solid var(--ink-6)" }}>
            <div style={{ fontSize: 12, color: "var(--ink-3)" }}>
              Owner sugerido: <strong style={{ color: "var(--ink-1)" }}>{friction.owner}</strong>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-primary" onClick={() => onExport && onExport(friction)}>
                <I.Sheet size={14}/> Exportar a Google Sheets
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function dominantTone(rows) {
  const m = new Map();
  rows.forEach(r => m.set(r.user_tone, (m.get(r.user_tone) || 0) + 1));
  const [tone] = [...m.entries()].sort((a, b) => b[1] - a[1])[0] || [];
  return tone || "—";
}

function getRecommendations() { return []; } // removed by request — friction detail no longer shows recommendations

// =========================================================
// APP root
// =========================================================
function App() {
  const [tab, setTab] = useStateApp("overview");
  const [filters, setFilters] = useStateApp(emptyFilters());
  const [aiOpen, setAIOpen] = useStateApp(false);
  const [aiSeed, setAISeed] = useStateApp(null);
  const [convModal, setConvModal] = useStateApp(null);
  const [frictionModal, setFrictionModal] = useStateApp(null);
  const [exportOpen, setExportOpen] = useStateApp(false);
  const [exportContext, setExportContext] = useStateApp(null); // { friction } if friction-specific
  const [toast, setToast] = useStateApp(null);

  const allTickets = VOC_DATA.TICKETS;
  const [frictionFilter, setFrictionFilter] = useStateApp(null); // friction name (L3 or L2)

  const tickets = useMemoApp(() => {
    let filtered = applyFilters(allTickets, filters);
    if (frictionFilter) {
      filtered = filtered.filter(t => (t.contact_reason_l3 || t.contact_reason_l2) === frictionFilter);
    }
    // Sort by date desc
    return filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [allTickets, filters, frictionFilter]);

  // Pre-compute top frictions of the CURRENT WEEK (stable, not affected by other filters)
  const weekTopFrictions = useMemoApp(() => {
    const now = new Date();
    const dow = (now.getDay() + 6) % 7;
    const weekStart = new Date(now); weekStart.setDate(now.getDate() - dow); weekStart.setHours(0,0,0,0);
    const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 7);
    const weekRows = allTickets.filter(t => {
      const d = new Date(t.date);
      return d >= weekStart && d < weekEnd;
    });
    return VOC_DATA.aggregateFrictions(weekRows).slice(0, 4);
  }, [allTickets]);

  const periodLabel = useMemoApp(() => {
    if (filters.dateRange?.label) {
      return `${filters.dateRange.label} · ${tickets.length} tickets`;
    }
    if (!tickets.length) return "Sin tickets en filtros";
    const dates = tickets.map(t => new Date(t.date));
    const min = new Date(Math.min(...dates));
    const max = new Date(Math.max(...dates));
    const fmt = d => d.toLocaleDateString("es-MX", { day: "2-digit", month: "short" });
    return `${fmt(min)} – ${fmt(max)} · ${tickets.length} tickets`;
  }, [tickets, filters.dateRange]);

  function openAI(q) {
    if (q) setAISeed(q);
    setAIOpen(true);
  }

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }

  return (
    <div className="app">
      <Sidebar tickets={tickets} tab={tab} setTab={setTab}/>
      <Header tab={tab} setTab={setTab} onAskAI={() => openAI()} onExport={() => setExportOpen(true)} periodLabel={periodLabel}/>
      <div className="main">
        <FilterBar filters={filters} setFilters={setFilters} tab={tab}/>
        <div style={{ marginTop: 18 }}>
          {tab === "overview" && (
            <OverviewView
              tickets={tickets}
              allTickets={allTickets}
              filters={filters}
              onSelectFriction={setFrictionModal}
              onAskAI={openAI}
            />
          )}
          {tab === "frictions" && (
            <FrictionsView tickets={tickets} onSelectFriction={setFrictionModal} onAskAI={openAI}/>
          )}
          {tab === "sentiment" && (
            <SentimentView tickets={tickets} dateRange={filters.dateRange}/>
          )}
          {tab === "conversations" && (
            <ConversationsView
              tickets={tickets}
              search={filters.search}
              onOpen={setConvModal}
              topFrictions={weekTopFrictions}
              frictionFilter={frictionFilter}
              onFrictionFilter={setFrictionFilter}
            />
          )}
        </div>
      </div>

      {/* Modals + panels */}
      <ConvModal
        ticket={convModal}
        onClose={() => setConvModal(null)}
        onPrev={() => {
          const i = tickets.findIndex(t => t.ticket_id === convModal?.ticket_id);
          if (i > 0) setConvModal(tickets[i - 1]);
        }}
        onNext={() => {
          const i = tickets.findIndex(t => t.ticket_id === convModal?.ticket_id);
          if (i >= 0 && i < tickets.length - 1) setConvModal(tickets[i + 1]);
        }}
        position={convModal ? (() => {
          const i = tickets.findIndex(t => t.ticket_id === convModal.ticket_id);
          return i >= 0 ? { index: i, total: tickets.length } : null;
        })() : null}
      />
      <FrictionDetail
        friction={frictionModal}
        dateRange={filters.dateRange}
        onClose={() => setFrictionModal(null)}
        onAskAI={(q) => { setFrictionModal(null); openAI(q); }}
        onExport={(friction) => { setExportContext({ friction }); setExportOpen(true); }}
      />
      <ExportModal
        open={exportOpen}
        onClose={() => { setExportOpen(false); setExportContext(null); }}
        tickets={exportContext?.friction ? exportContext.friction.rows : tickets}
        filters={filters}
        context={exportContext}
      />
      <AIPanel
        open={aiOpen}
        onClose={() => setAIOpen(false)}
        tickets={tickets}
        filters={filters}
        seedQuestion={aiSeed}
        onSeedConsumed={() => setAISeed(null)}
      />

      {/* Toast */}
      {toast && (
        <div className="toast show">
          <span className="check"><I.Check size={12} stroke={3}/></span>
          {toast}
        </div>
      )}
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App/>);
