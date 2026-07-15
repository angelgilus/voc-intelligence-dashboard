/* =========================================================
   SkyReach Airlines — VOC Data layer
   Uses fully synthetic demo records from voc_real_data.js.
   In a production deployment this layer maps 1:1 to a
   customer-conversation quality table in the data warehouse.
   ========================================================= */

(function (global) {
  // ---------- Reference dimensions ----------
  const COUNTRIES = [
    { code: "MX", name: "México",    flag: "🇲🇽" },
    { code: "CO", name: "Colombia",  flag: "🇨🇴" },
    { code: "BR", name: "Brasil",    flag: "🇧🇷" },
    { code: "AR", name: "Argentina", flag: "🇦🇷" },
    { code: "CL", name: "Chile",     flag: "🇨🇱" },
    { code: "PE", name: "Perú",      flag: "🇵🇪" },
    { code: "EC", name: "Ecuador",   flag: "🇪🇨" },
    { code: "CR", name: "Costa Rica",flag: "🇨🇷" },
    { code: "UY", name: "Uruguay",   flag: "🇺🇾" },
  ];

  // Tiers exactly as they come in the real data
  const TIERS = ["Tier 1", "Tier 2", "Tier 3", "SkyClub", "New Users - Tier 2", "Sin Tier / Otros"];

  // Inferred business verticals (forward-looking field)
  const VERTICALS = ["Flights", "SkyClub Membership", "Payments", "Account & App", "Baggage"];

  // Synthetic weekly booking volume per country (rough proportions for a LatAm airline network).
  // Used to compute a proportional friction rate ("contactos / 1k reservas") that doesn't
  // unfairly penalize big-volume countries.
  // In production this is replaced by a real query on the bookings table.
  const COUNTRY_BOOKINGS_WEEKLY = {
    MX: 420000,   // ~largest market
    CO: 310000,   // hub market
    BR: 270000,
    AR: 120000,
    CL: 72000,
    PE: 68000,
    EC: 24000,
    CR: 11000,
    UY: 9000,
  };

  // Sentiment polarity (3-state derived from USER_TONE)
  const SENTIMENTS = [
    { code: "negativo", label: "Negativo", color: "#0B5FFF" },
    { code: "neutral",  label: "Neutral",  color: "#8A8A99" },
    { code: "positivo", label: "Positivo", color: "#10A877" },
  ];

  // Real USER_TONE values (more granular than polarity)
  const USER_TONES = [
    { code: "Molesto o frustrado",     polarity: "negativo", icon: "😠" },
    { code: "Confundido o con dudas",  polarity: "neutral",  icon: "😕" },
    { code: "Neutral",                 polarity: "neutral",  icon: "😐" },
    { code: "Agradecido o satisfecho", polarity: "positivo", icon: "🙂" },
  ];

  // Resolution status — real categories from data
  const RESOLUTIONS = [
    { code: "Solucionado - Confirmado por el cliente",  color: "#10A877" },
    { code: "Solución Ofrecida - Sin confirmación",     color: "#FFC400" },
    { code: "Pendiente de acción externa",              color: "#FF8A00" },
    { code: "No Solucionado - Cliente insatisfecho",    color: "#0B5FFF" },
  ];

  // Real intents observed in sample
  const INTENTS = [
    "Consultar estado y demora del vuelo",
    "Gestionar cancelación de reserva",
    "Cancelar membresía SkyClub y solicitar reembolso",
    "Consultar sobre el estado de un reembolso",
    "Reclamar cobro indebido o no reconocido",
    "Reclamar por equipaje dañado o incompleto",
    "Reportar equipaje perdido o no entregado",
    "Reportar problema técnico con cuenta o app",
    "Consultar o reclamar por beneficios SkyClub",
  ];

  // Taxonomy (cascading L1 → L2 → L3) — built from real records + inference
  const TAXONOMY = {
    "Flight Status": {
      "Flight delayed":     ["Air-traffic delay", "Airport handling delay", "Weather delay", "General delay"],
      "Flight on schedule": ["Gate not yet posted", "General delay"],
    },
    "Adjustments of the booking": {
      "Want to cancel the booking":  ["Cancellation due to delay", "Passenger changed plans"],
      "Seat modification":           ["Seats split across cabin", "Seat downgrade"],
    },
    "Cancellations": {
      "Disagree with charge":      ["Unrecognized charge", "Charge after cancellation"],
    },
    "Baggage": {
      "Damaged, delayed, or lost baggage": ["Damaged baggage", "Missing items from baggage", "Lost baggage"],
    },
    "Disagree with charge": {
      "Refunds":          ["Refund pending", "Partial refund disputed"],
      "Payment details":  ["App vs charge mismatch", "Unexpected service fee"],
      "I was charged twice": ["Double charge / unexpected fee"],
    },
    "SkyClub Membership": {
      "Doubts with the membership charge": ["Auto-renewal", "Unexpected membership charge", "Benefit not applied"],
    },
    "Account & App": {
      "I cant complete a booking": ["Account locked", "Account technical failure", "Validation pending"],
    },
  };

  // ---------- Normalize the real records into the shape the UI expects ----------
  const raw = global.VOC_REAL_RECORDS || [];
  const TICKETS = raw.map(r => {
    const country = COUNTRIES.find(c => c.code === r.COUNTRY);
    // Order ID: if TICKET_ID is numeric-looking, reuse it; otherwise synthesize from hash
    const isNumericTicket = /^\d+$/.test(r._original_id || "");
    const orderId = isNumericTicket ? r._original_id
                  : ("OR-" + (Math.abs([...(r._original_id || r.TICKET_ID || "")].reduce((h, c) => ((h<<5) - h + c.charCodeAt(0))|0, 0)) % 100000000));
    return {
      ticket_id:           r.TICKET_ID,
      order_id:            orderId,
      url:                 `https://internal.skyreach.example/bookings/${orderId}`,
      url_lupe:            `https://internal.skyreach.example/quality/tickets/${r.TICKET_ID}`,
      date:                r.DATE,
      week:                r.WEEK,
      country:             r.COUNTRY,
      country_name:        country?.name || r.COUNTRY,
      country_flag:        country?.flag || "🏳️",
      segment_type:        r.TIER,
      user_type:           r.TIER === "Pro" ? "Pro" : "Standard",
      level_1:             r.LEVEL_1,
      level_2:             r.LEVEL_2,
      level_3:             r.LEVEL_3,
      contact_reason_l1:   r.CONTACT_REASON_L1,
      contact_reason_l2:   r.CONTACT_REASON_L2,
      contact_reason_l3:   r.CONTACT_REASON_L3,
      primary_issue:       r.PRIMARY_ISSUE,
      business_vertical:   r.BUSINESS_VERTICAL,
      owner_team:          r.OWNER_TEAM,
      user_tone:           r.USER_TONE,
      sentiment:           r.SENTIMENT_POLARITY,
      intent:              r.INTENT,
      summary:             r.SUMMARY,
      resolution_status:   r.RESOLUTION_STATUS,
      message:             r.FIRST_CLIENT_MESSAGE,
      user_name:           r.USER_NAME,
      survey_rating:       r.SURVEY_RATING,
      confidence_score:    r.CONFIDENCE_SCORE,
      service:             r.SERVICE,
      conversation:        r.CONVERSATION || [],
    };
  });

  // ---------- Aggregations ----------
  function aggregateFrictions(rows) {
    const map = new Map();
    rows.forEach(t => {
      const key = t.contact_reason_l3 || t.contact_reason_l2;
      if (!map.has(key)) map.set(key, {
        name: key,
        l1: t.contact_reason_l1, l2: t.contact_reason_l2, l3: t.contact_reason_l3,
        vertical: t.business_vertical, owner: t.owner_team,
        count: 0, neg: 0, neu: 0, pos: 0, rows: []
      });
      const f = map.get(key);
      f.count++;
      f[t.sentiment === "negativo" ? "neg" : t.sentiment === "neutral" ? "neu" : "pos"]++;
      f.rows.push(t);
    });
    return [...map.values()].sort((a, b) => b.count - a.count);
  }

  global.VOC_DATA = {
    COUNTRIES, TIERS, VERTICALS, SENTIMENTS, USER_TONES, RESOLUTIONS, INTENTS, TAXONOMY,
    COUNTRY_BOOKINGS_WEEKLY,
    TICKETS,
    aggregateFrictions,
  };
})(window);
