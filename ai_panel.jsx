/* eslint-disable */
// =========================================================
// AI Insights Panel — uses window.claude.complete
// =========================================================

const { useState: useStateAI, useEffect: useEffectAI, useRef: useRefAI } = React;

const PRESET_QUESTIONS = [
  "¿Cuál fue la principal fricción esta semana y por qué?",
  "¿Por qué los clientes Pro están molestos con órdenes demoradas?",
  "Resume las conversaciones negativas asociadas a demoras de vuelo.",
  "¿Qué % de clientes se quejó por demoras en el aeropuerto?",
  "¿Cuáles son los principales submotivos dentro de Orden Demorada?",
  "Dame un resumen exportable para Google Sheets de las top 5 fricciones.",
  "¿Qué acciones recomendarías al equipo de Operaciones?",
  "¿Hay patrones nuevos comparado con la semana pasada?",
];

function AIPanel({ open, onClose, tickets, filters, seedQuestion, onSeedConsumed }) {
  const [question, setQuestion] = useStateAI("");
  const [answer, setAnswer] = useStateAI(null);
  const [loading, setLoading] = useStateAI(false);
  const taRef = useRefAI(null);

  useEffectAI(() => {
    if (open && seedQuestion) {
      setQuestion(seedQuestion);
      // Auto-run
      setTimeout(() => askInternal(seedQuestion), 80);
      onSeedConsumed && onSeedConsumed();
    }
  }, [open, seedQuestion]);

  function buildContext() {
    const total = tickets.length;
    const neg = tickets.filter(t => t.sentiment === "negativo").length;
    const neu = tickets.filter(t => t.sentiment === "neutral").length;
    const pos = tickets.filter(t => t.sentiment === "positivo").length;
    const fr = VOC_DATA.aggregateFrictions(tickets).slice(0, 8);
    const byCountry = {};
    tickets.forEach(t => { byCountry[t.country_name] = (byCountry[t.country_name] || 0) + 1; });
    const byL1 = {};
    tickets.forEach(t => { byL1[t.contact_reason_l1] = (byL1[t.contact_reason_l1] || 0) + 1; });

    // Sample quotes
    const quotes = tickets.slice(0, 12).map(t => ({
      country: t.country_name, tier: t.segment_type,
      l1: t.contact_reason_l1, l2: t.contact_reason_l2, l3: t.contact_reason_l3,
      sentiment_polarity: t.sentiment, user_tone: t.user_tone, intent: t.intent,
      quote: t.message.slice(0, 240),
      summary: t.summary
    }));

    return {
      total_tickets: total,
      sentiment_distribution: {
        negativo_pct: Math.round((neg / total) * 100),
        neutral_pct: Math.round((neu / total) * 100),
        positivo_pct: Math.round((pos / total) * 100),
      },
      top_frictions: fr.map(f => ({
        name: f.name, l1: f.l1, l2: f.l2, l3: f.l3,
        vertical: f.vertical, owner: f.owner,
        count: f.count, pct: Math.round((f.count / total) * 100),
        negative_pct: Math.round((f.neg / f.count) * 100),
      })),
      by_country: byCountry,
      by_l1: byL1,
      filters_applied: filters,
      sample_conversations: quotes,
    };
  }

  async function askInternal(q) {
    if (!q.trim()) return;
    setLoading(true);
    setAnswer(null);
    const ctx = buildContext();
    const prompt = `Eres un analista de Voz del Cliente para SkyReach Airlines. Analiza el contexto JSON (data filtrada del dashboard) y responde la pregunta del usuario en español, de forma ejecutiva y accionable.

CONTEXTO DEL DASHBOARD (JSON):
${JSON.stringify(ctx, null, 2)}

PREGUNTA DEL USUARIO:
${q}

FORMATO DE RESPUESTA (Markdown estricto, máximo 350 palabras):
**Resumen ejecutivo**
(2-3 frases con la respuesta principal y números clave)

**Hallazgos principales**
- (bullet con dato, %, ejemplo o causa raíz)
- (bullet)
- (bullet)

**Clasificación afectada**
L1: ... · L2: ... · L3: ...

**Recomendaciones accionables**
1. (acción para equipo específico)
2. (acción)

No inventes datos: solo usa los del JSON. Si la pregunta no se puede responder con los datos, sé honesto y explica qué falta.`;

    try {
      const text = await window.claude.complete(prompt);
      setAnswer({ q, text });
    } catch (e) {
      setAnswer({ q, text: "**Error**\n\nNo pude conectarme con el modelo. Verifica tu conexión y vuelve a intentar.\n\n*Detalle: " + e.message + "*" });
    } finally {
      setLoading(false);
    }
  }

  function renderMarkdown(md) {
    // Very small markdown renderer (bold + bullets + numbered)
    const lines = md.split("\n");
    const out = [];
    let listType = null;
    let listItems = [];
    const flushList = () => {
      if (listItems.length) {
        if (listType === "ul") out.push(<ul key={out.length}>{listItems.map((li, i) => <li key={i}>{renderInline(li)}</li>)}</ul>);
        else out.push(<ol key={out.length} style={{ paddingLeft: 18, margin: 0 }}>{listItems.map((li, i) => <li key={i} style={{ marginBottom: 4 }}>{renderInline(li)}</li>)}</ol>);
      }
      listItems = []; listType = null;
    };
    const renderInline = (s) => {
      const parts = s.split(/(\*\*[^*]+\*\*)/);
      return parts.map((p, i) => p.startsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : <React.Fragment key={i}>{p}</React.Fragment>);
    };
    lines.forEach((ln, i) => {
      if (/^\s*-\s+/.test(ln)) {
        if (listType !== "ul") { flushList(); listType = "ul"; }
        listItems.push(ln.replace(/^\s*-\s+/, ""));
      } else if (/^\s*\d+\.\s+/.test(ln)) {
        if (listType !== "ol") { flushList(); listType = "ol"; }
        listItems.push(ln.replace(/^\s*\d+\.\s+/, ""));
      } else if (ln.trim() === "") {
        flushList();
      } else if (/^\*\*[^*]+\*\*$/.test(ln.trim())) {
        flushList();
        out.push(<h4 key={out.length}>{ln.replace(/\*\*/g, "")}</h4>);
      } else {
        flushList();
        out.push(<p key={out.length} style={{ margin: "4px 0", lineHeight: 1.55 }}>{renderInline(ln)}</p>);
      }
    });
    flushList();
    return out;
  }

  return (
    <>
      <div className={`backdrop ${open ? "open" : ""}`} onClick={onClose}/>
      <div className={`ai-panel ${open ? "open" : ""}`}>
        <div className="ai-head">
          <div className="ai-icon"><I.Sparkle size={16} stroke={2.2}/></div>
          <div style={{ flex: 1 }}>
            <h3>AI Insights</h3>
            <small>Analiza tus filtros actuales con IA · {tickets.length} conversaciones</small>
          </div>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><I.X size={16}/></button>
        </div>
        <div className="ai-body">
          {!answer && !loading && (
            <>
              <div style={{ fontSize: 12, color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".08em", fontWeight: 600 }}>
                Preguntas sugeridas
              </div>
              <div className="ai-prompts">
                {PRESET_QUESTIONS.map((p, i) => (
                  <button key={i} className="ai-prompt-btn" onClick={() => { setQuestion(p); askInternal(p); }}>
                    <span className="prompt-mark">›</span>
                    <span>{p}</span>
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--ink-4)", marginTop: 6, lineHeight: 1.5 }}>
                <strong>Tip:</strong> aplica filtros desde la barra superior y la IA analizará solo ese subconjunto.
                La respuesta incluye clasificación L1/L2/L3 y recomendaciones por equipo responsable.
              </div>
            </>
          )}

          {loading && (
            <div className="ai-answer">
              <div className="ai-q">"{question}"</div>
              <div className="ai-loading">
                <span className="pulse"/> Analizando {tickets.length} conversaciones…
              </div>
            </div>
          )}

          {answer && !loading && (
            <div className="ai-answer">
              <div className="ai-q">"{answer.q}"</div>
              <div style={{ fontSize: 13, color: "var(--ink-1)" }}>
                {renderMarkdown(answer.text)}
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 4, paddingTop: 10, borderTop: "1px solid var(--ink-6)" }}>
                <button className="btn btn-ghost" style={{ fontSize: 12, padding: "5px 10px" }} onClick={() => { setAnswer(null); setQuestion(""); }}>
                  Nueva pregunta
                </button>
                <button className="btn btn-ghost" style={{ fontSize: 12, padding: "5px 10px" }} onClick={() => {
                  navigator.clipboard?.writeText(answer.text);
                }}>
                  <I.Copy size={12} stroke={2}/> Copiar
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="ai-input-wrap">
          <div className="ai-input-box">
            <textarea
              ref={taRef}
              placeholder="Pregunta sobre las conversaciones filtradas…"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              rows={1}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  askInternal(question);
                }
              }}
            />
            <button className="ai-send" onClick={() => askInternal(question)} disabled={!question.trim() || loading}>
              <I.Send size={14} stroke={2.2}/>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

window.AIPanel = AIPanel;
