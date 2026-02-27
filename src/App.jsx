import { useState, useEffect, useCallback, useMemo, useReducer } from "react";

// ═══════════════════════════════════════════════════════════════
// CONSTANTS & CONFIG
// ═══════════════════════════════════════════════════════════════
const ROUTES = [
  { id: "pickling", label: "Pickling",  icon: "🔥", color: "#D97706", bg: "#FFFBEB" },
  { id: "annealing",label: "Annealing", icon: "♨️", color: "#2563EB", bg: "#EFF6FF" },
  { id: "drawing",  label: "Drawing",  icon: "🔩", color: "#7C3AED", bg: "#F5F3FF" },
];

const SHIFTS = [
  { id: "morning",  label: "Morning Shift",   time: "06:00 – 14:00" },
  { id: "afternoon",label: "Afternoon Shift", time: "14:00 – 22:00" },
  { id: "night",    label: "Night Shift",     time: "22:00 – 06:00" },
];

// Checksheet sections — what operator must fill per shift
const PRODUCTION_ITEMS = {
  pickling: [
    { key: "acid_concentration",  label: "Acid Concentration Check",     unit: "%",  type: "number", placeholder: "e.g. 18.5" },
    { key: "bath_temperature",    label: "Pickling Bath Temperature",    unit: "°C", type: "number", placeholder: "e.g. 75" },
    { key: "line_speed",          label: "Line Speed",                   unit: "m/min", type: "number", placeholder: "e.g. 45" },
    { key: "coils_processed",     label: "Coils Processed (qty)",        unit: "coil",  type: "number", placeholder: "e.g. 12" },
    { key: "material_input_ton",  label: "Material Input",               unit: "ton",   type: "number", placeholder: "e.g. 84.5" },
    { key: "material_output_ton", label: "Material Output",              unit: "ton",   type: "number", placeholder: "e.g. 82.0" },
    { key: "scrap_ton",           label: "Scrap / Reject",               unit: "ton",   type: "number", placeholder: "e.g. 2.5" },
    { key: "downtime_minutes",    label: "Total Downtime",               unit: "min",   type: "number", placeholder: "e.g. 30" },
    { key: "downtime_reason",     label: "Downtime Reason",              unit: "",      type: "text",   placeholder: "Describe cause" },
    { key: "rinse_water_ph",      label: "Rinse Water pH",               unit: "pH",    type: "number", placeholder: "e.g. 6.8" },
    { key: "inhibitor_added",     label: "Inhibitor Added",              unit: "L",     type: "number", placeholder: "e.g. 5" },
    { key: "production_notes",    label: "Production Notes / Remarks",   unit: "",      type: "textarea", placeholder: "Any abnormalities, product holds, quality issues…" },
  ],
  annealing: [
    { key: "furnace_temp_zone1",  label: "Furnace Temp Zone 1",          unit: "°C", type: "number", placeholder: "e.g. 720" },
    { key: "furnace_temp_zone2",  label: "Furnace Temp Zone 2",          unit: "°C", type: "number", placeholder: "e.g. 750" },
    { key: "furnace_temp_zone3",  label: "Furnace Temp Zone 3",          unit: "°C", type: "number", placeholder: "e.g. 740" },
    { key: "atmosphere_h2",       label: "H₂ Atmosphere",                unit: "%",  type: "number", placeholder: "e.g. 5" },
    { key: "atmosphere_n2",       label: "N₂ Atmosphere",                unit: "%",  type: "number", placeholder: "e.g. 95" },
    { key: "coils_processed",     label: "Coils Processed (qty)",        unit: "coil", type: "number", placeholder: "e.g. 8" },
    { key: "material_input_ton",  label: "Material Input",               unit: "ton",  type: "number", placeholder: "e.g. 56.0" },
    { key: "material_output_ton", label: "Material Output",              unit: "ton",  type: "number", placeholder: "e.g. 55.5" },
    { key: "dew_point",           label: "Dew Point",                    unit: "°C",   type: "number", placeholder: "e.g. -40" },
    { key: "cooling_rate",        label: "Cooling Rate",                 unit: "°C/hr",type: "number", placeholder: "e.g. 50" },
    { key: "downtime_minutes",    label: "Total Downtime",               unit: "min",  type: "number", placeholder: "e.g. 0" },
    { key: "downtime_reason",     label: "Downtime Reason",              unit: "",     type: "text",   placeholder: "Describe cause" },
    { key: "production_notes",    label: "Production Notes / Remarks",   unit: "",     type: "textarea", placeholder: "Any abnormalities…" },
  ],
  drawing: [
    { key: "die_size_mm",         label: "Die Size Used",                unit: "mm",   type: "number", placeholder: "e.g. 5.50" },
    { key: "drawing_speed",       label: "Drawing Speed",                unit: "m/min",type: "number", placeholder: "e.g. 120" },
    { key: "lubricant_level",     label: "Lubricant Level",              unit: "%",    type: "number", placeholder: "e.g. 80" },
    { key: "coils_processed",     label: "Coils Processed (qty)",        unit: "coil", type: "number", placeholder: "e.g. 15" },
    { key: "material_input_ton",  label: "Material Input",               unit: "ton",  type: "number", placeholder: "e.g. 48.0" },
    { key: "material_output_ton", label: "Material Output",              unit: "ton",  type: "number", placeholder: "e.g. 46.5" },
    { key: "scrap_ton",           label: "Scrap / Reject",               unit: "ton",  type: "number", placeholder: "e.g. 1.5" },
    { key: "wire_breaks",         label: "Wire Break Count",             unit: "times",type: "number", placeholder: "e.g. 2" },
    { key: "die_change_count",    label: "Die Change Count",             unit: "times",type: "number", placeholder: "e.g. 3" },
    { key: "downtime_minutes",    label: "Total Downtime",               unit: "min",  type: "number", placeholder: "e.g. 45" },
    { key: "downtime_reason",     label: "Downtime Reason",              unit: "",     type: "text",   placeholder: "Describe cause" },
    { key: "production_notes",    label: "Production Notes / Remarks",   unit: "",     type: "textarea", placeholder: "Any abnormalities…" },
  ],
};

const K3_ITEMS = [
  { key: "area_clean",          label: "Work area cleaned before shift start",            type: "check" },
  { key: "area_clean_end",      label: "Work area cleaned and tidied at shift end",       type: "check" },
  { key: "ppe_worn",            label: "PPE worn throughout shift (helmet, gloves, boots, vest)", type: "check" },
  { key: "chemical_spill",      label: "No chemical spill / leakage observed",            type: "check" },
  { key: "fire_ext_checked",    label: "Fire extinguisher inspected and accessible",      type: "check" },
  { key: "emergency_exit_clear",label: "Emergency exit free from obstruction",            type: "check" },
  { key: "waste_disposed",      label: "Hazardous waste disposed per SOP",               type: "check" },
  { key: "near_miss",           label: "Near-miss / safety incident occurred this shift", type: "check", inverted: true },
  { key: "near_miss_desc",      label: "If yes above — describe incident",               type: "text",  placeholder: "Describe near-miss or incident…", conditional: "near_miss" },
  { key: "noise_level_ok",      label: "Noise level within acceptable range",             type: "check" },
  { key: "lighting_ok",         label: "Lighting adequate throughout work area",          type: "check" },
  { key: "k3_notes",            label: "K3 / HSE Notes",                                 type: "textarea", placeholder: "Any safety observations, hazard reports…" },
];

const EQUIPMENT_ITEMS = [
  { key: "eq_visual_ok",        label: "Equipment visual inspection — no visible damage", type: "check" },
  { key: "eq_lubrication",      label: "Lubrication / oil level checked and adequate",    type: "check" },
  { key: "eq_cooling",          label: "Cooling system functional",                       type: "check" },
  { key: "eq_emergency_stop",   label: "Emergency stop button tested and functional",     type: "check" },
  { key: "eq_guard_intact",     label: "Machine guards and safety covers intact",         type: "check" },
  { key: "eq_abnormal",         label: "Abnormal noise / vibration / smell detected",     type: "check", inverted: true },
  { key: "eq_abnormal_desc",    label: "If yes above — describe",                        type: "text",  placeholder: "Describe abnormality…", conditional: "eq_abnormal" },
  { key: "maintenance_request", label: "Maintenance request raised this shift",           type: "check", inverted: true },
  { key: "maintenance_desc",    label: "If yes — maintenance request details",            type: "textarea", placeholder: "Describe issue and action taken…", conditional: "maintenance_request" },
];

const HANDOVER_ITEMS = [
  { key: "prev_shift_issues",   label: "Issues received from previous shift",             type: "textarea", placeholder: "Note any carry-over issues…" },
  { key: "next_shift_handover", label: "Handover notes for next shift operator",          type: "textarea", placeholder: "Pending jobs, special instructions, alerts…" },
  { key: "tools_returned",      label: "All tools and equipment returned/accounted for",  type: "check" },
  { key: "documents_filed",     label: "All production documents filed properly",         type: "check" },
  { key: "operator_signature_confirm", label: "I confirm all entries above are accurate and truthful", type: "check" },
];

// ═══════════════════════════════════════════════════════════════
// ID GENERATION
// ═══════════════════════════════════════════════════════════════
const generateChecksheetId = (operatorName, route, shift) => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
  const timeStr = date.toTimeString().slice(0, 5).replace(":", "");
  const namePart = operatorName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 3);
  const routePart = route.toUpperCase().slice(0, 3);
  const shiftPart = shift.toUpperCase().slice(0, 3);
  return `CS-${routePart}-${shiftPart}-${namePart}-${dateStr}-${timeStr}`;
};

// ═══════════════════════════════════════════════════════════════
// MOCK DATA STORE
// ═══════════════════════════════════════════════════════════════
const USERS = [
  { id:"u1", email:"operator1@steel.com", password:"op123",   name:"Ahmad Fauzi",    role:"operator",  route:"pickling",  avatar:"AF" },
  { id:"u2", email:"operator2@steel.com", password:"op123",   name:"Budi Santoso",   role:"operator",  route:"annealing", avatar:"BS" },
  { id:"u3", email:"operator3@steel.com", password:"op123",   name:"Citra Wahyu",    role:"operator",  route:"drawing",   avatar:"CW" },
  { id:"u4", email:"leader@steel.com",    password:"lead123", name:"Dian Pratama",   role:"leader",    route:"all",       avatar:"DP" },
  { id:"u5", email:"spv@steel.com",       password:"spv123",  name:"Eko Susanto",    role:"spv",       route:"all",       avatar:"ES" },
  { id:"u6", email:"manager@steel.com",   password:"mgr123",  name:"Fira Handayani", role:"manager",   route:"all",       avatar:"FH" },
  { id:"u7", email:"admin@steel.com",     password:"adm123",  name:"Admin System",   role:"admin",     route:"all",       avatar:"AS" },
];

const ROLE_LABELS = { operator:"Operator", leader:"Team Leader", spv:"Supervisor", manager:"Manager", admin:"Admin" };
const ROLE_COLORS = { operator:"#2563EB", leader:"#059669", spv:"#D97706", manager:"#7C3AED", admin:"#DC2626" };

// Approval flow: operator submits → leader → spv → manager → approved/stored
const APPROVAL_FLOW = ["leader","spv","manager"];

let CHECKSHEETS = [];

// Seed some sample data
const seedData = () => {
  const routes = ["pickling","annealing","drawing"];
  const shifts  = ["morning","afternoon","night"];
  const operators = [USERS[0], USERS[1], USERS[2]];
  const statuses = ["approved","pending_leader","pending_spv","pending_manager","rejected"];

  for (let i = 0; i < 25; i++) {
    const op = operators[i % 3];
    const route = routes[i % 3];
    const shift = shifts[i % 3];
    const date = new Date(Date.now() - i * 24 * 3600000 * 1.2);
    const status = statuses[i % 5];
    const id = `CS-${route.toUpperCase().slice(0,3)}-${shift.toUpperCase().slice(0,3)}-${op.avatar}-${date.toISOString().slice(0,10).replace(/-/g,"")}-0800`;

    const approvals = {};
    if (status === "approved" || status === "pending_manager" || status === "pending_spv") {
      approvals.leader = { by: "Dian Pratama", at: new Date(date.getTime() + 3600000).toISOString(), note: "Looks good", action: "approved" };
    }
    if (status === "approved" || status === "pending_manager") {
      approvals.spv = { by: "Eko Susanto", at: new Date(date.getTime() + 7200000).toISOString(), note: "Verified", action: "approved" };
    }
    if (status === "approved") {
      approvals.manager = { by: "Fira Handayani", at: new Date(date.getTime() + 10800000).toISOString(), note: "Approved for record", action: "approved" };
    }
    if (status === "rejected") {
      approvals.leader = { by: "Dian Pratama", at: new Date(date.getTime() + 1800000).toISOString(), note: "Downtime data inconsistent — please correct", action: "rejected" };
    }

    CHECKSHEETS.push({
      id, route, shift, operatorId: op.id, operatorName: op.name,
      date: date.toISOString().slice(0, 10),
      shiftStart: "06:00", shiftEnd: "14:00",
      status,
      submittedAt: date.toISOString(),
      approvals,
      rejectionNote: status === "rejected" ? "Downtime data inconsistent — please correct" : "",
      production: { coils_processed: 10 + i, material_input_ton: 60 + i * 0.5, material_output_ton: 58 + i * 0.5, downtime_minutes: i * 3 },
      k3: { area_clean: true, ppe_worn: true, near_miss: false, fire_ext_checked: true },
      equipment: { eq_visual_ok: true, eq_lubrication: true, eq_emergency_stop: true },
      handover: { tools_returned: true, documents_filed: true, operator_signature_confirm: true },
    });
  }
};
seedData();

// ═══════════════════════════════════════════════════════════════
// STATE MACHINES
// ═══════════════════════════════════════════════════════════════

// AUTH: idle → loading → authenticated | error
const authReducer = (s, a) => {
  switch(a.type) {
    case "START":   return { ...s, loading: true, error: null };
    case "OK":      return { loading: false, user: a.user, error: null };
    case "FAIL":    return { ...s, loading: false, error: a.error };
    case "LOGOUT":  return { loading: false, user: null, error: null };
    case "RECOVER": return { ...s, loading: false, recovered: true };
    default: return s;
  }
};

// CHECKSHEET FORM: idle → filling → submitting → submitted | error
// If rejected: correcting → submitting → submitted
const formReducer = (s, a) => {
  switch(a.type) {
    case "SET_FIELD":   return { ...s, data: { ...s.data, [a.section]: { ...s.data[a.section], [a.key]: a.value } } };
    case "SET_META":    return { ...s, meta: { ...s.meta, [a.key]: a.value } };
    case "SUBMITTING":  return { ...s, status: "submitting", error: null };
    case "SUBMITTED":   return { ...s, status: "submitted", savedId: a.id };
    case "ERROR":       return { ...s, status: "error", error: a.error };
    case "RESET":       return initFormState();
    default: return s;
  }
};

const initFormState = () => ({
  status: "idle",
  error: null,
  savedId: null,
  meta: { route: "", shift: "", shiftDate: new Date().toISOString().slice(0,10), shiftStart: "", shiftEnd: "" },
  data: { production: {}, k3: {}, equipment: {}, handover: {} },
});

// ═══════════════════════════════════════════════════════════════
// CSS — Clean industrial light theme
// ═══════════════════════════════════════════════════════════════
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

*,*::before,*::after { box-sizing: border-box; margin: 0; padding: 0; }
:root {
  --bg:      #F1F5F9;
  --bg2:     #FFFFFF;
  --bg3:     #F8FAFC;
  --bg4:     #E2E8F0;
  --border:  #E2E8F0;
  --border2: #CBD5E1;
  --txt:     #0F172A;
  --txt2:    #475569;
  --txt3:    #94A3B8;
  --accent:  #1E40AF;
  --accent2: #2563EB;
  --green:   #166534;
  --green-bg:#DCFCE7;
  --green-bd:#86EFAC;
  --yellow:  #92400E;
  --yellow-bg:#FEF3C7;
  --yellow-bd:#FCD34D;
  --red:     #991B1B;
  --red-bg:  #FEE2E2;
  --red-bd:  #FCA5A5;
  --blue-bg: #DBEAFE;
  --blue-bd: #93C5FD;
  --purple:  #5B21B6;
  --purple-bg:#EDE9FE;
  --mono: 'JetBrains Mono', monospace;
  --sans: 'Plus Jakarta Sans', sans-serif;
  --r: 8px; --r2: 12px; --r3: 18px;
  --shadow: 0 1px 3px rgba(0,0,0,.08), 0 1px 2px rgba(0,0,0,.06);
  --shadow2: 0 4px 16px rgba(0,0,0,.10), 0 2px 6px rgba(0,0,0,.06);
  --shadow3: 0 20px 60px rgba(0,0,0,.15);
}

html, body { height: 100%; }
#root { height: 100%; font-family: var(--sans); background: var(--bg); color: var(--txt); font-size: 14px; }

/* ── SHELL ── */
.shell { display: flex; height: 100vh; overflow: hidden; }

/* ── SIDEBAR ── */
.sidebar {
  width: 240px; flex-shrink: 0;
  background: var(--txt);
  display: flex; flex-direction: column;
  padding: 0; overflow: hidden;
}
.sb-logo {
  padding: 20px 20px 18px;
  border-bottom: 1px solid rgba(255,255,255,.08);
  display: flex; align-items: center; gap: 10px;
}
.sb-logo-icon {
  width: 34px; height: 34px; background: var(--accent2);
  border-radius: 8px; display: flex; align-items: center;
  justify-content: center; font-size: 17px; flex-shrink: 0;
}
.sb-logo-text { font-family: var(--mono); font-size: 10px; font-weight: 700;
  letter-spacing: .14em; color: rgba(255,255,255,.9); line-height: 1.3; }
.sb-user-section {
  padding: 14px 16px;
  border-bottom: 1px solid rgba(255,255,255,.06);
}
.sb-user-card {
  background: rgba(255,255,255,.06); border-radius: var(--r);
  padding: 10px 12px; display: flex; align-items: center; gap: 10px;
}
.sb-avatar {
  width: 34px; height: 34px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 11px; font-weight: 700; font-family: var(--mono);
  flex-shrink: 0; color: #fff;
}
.sb-uname { font-size: 12.5px; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sb-urole { font-size: 10.5px; color: rgba(255,255,255,.5); margin-top: 1px; font-family: var(--mono); }
.sb-nav { flex: 1; padding: 12px 0; overflow-y: auto; }
.sb-section-label {
  padding: 8px 20px 4px;
  font-size: 9.5px; font-weight: 700; letter-spacing: .14em;
  color: rgba(255,255,255,.3); text-transform: uppercase; font-family: var(--mono);
}
.sb-item {
  display: flex; align-items: center; gap: 10px;
  padding: 9px 20px; cursor: pointer; font-size: 13px; font-weight: 500;
  color: rgba(255,255,255,.55); transition: all .15s;
  border-left: 3px solid transparent; margin: 1px 0;
}
.sb-item:hover { color: rgba(255,255,255,.85); background: rgba(255,255,255,.05); }
.sb-item.active { color: #fff; border-left-color: var(--accent2); background: rgba(37,99,235,.2); }
.sb-item-icon { font-size: 15px; width: 20px; text-align: center; flex-shrink: 0; }
.sb-item-badge {
  margin-left: auto; background: var(--accent2); color: #fff;
  font-size: 9.5px; font-family: var(--mono); font-weight: 700;
  padding: 1px 6px; border-radius: 10px;
}
.sb-footer {
  padding: 14px 16px; border-top: 1px solid rgba(255,255,255,.08);
  display: flex; gap: 8px;
}
.sb-logout-btn {
  flex: 1; background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.1);
  border-radius: var(--r); color: rgba(255,255,255,.6); font-size: 12px;
  font-family: var(--sans); cursor: pointer; padding: 8px; display: flex;
  align-items: center; justify-content: center; gap: 6px; transition: all .15s; font-weight: 600;
}
.sb-logout-btn:hover { background: rgba(239,68,68,.2); border-color: rgba(239,68,68,.3); color: #FCA5A5; }

/* ── MAIN CONTENT ── */
.content { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
.topbar {
  background: var(--bg2); border-bottom: 1px solid var(--border);
  padding: 14px 28px; display: flex; align-items: center; gap: 14px;
  flex-shrink: 0; box-shadow: var(--shadow);
}
.topbar-title { font-size: 17px; font-weight: 800; }
.topbar-sub { font-size: 11.5px; color: var(--txt2); margin-top: 2px; }
.page-body { flex: 1; overflow-y: auto; padding: 24px 28px; background: var(--bg); }

/* ── CARDS ── */
.card { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--r2); box-shadow: var(--shadow); }
.card-hd { padding: 16px 20px; border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 12px; }
.card-title { font-size: 14px; font-weight: 700; }
.card-body { padding: 20px; }
.card-ft { padding: 14px 20px; border-top: 1px solid var(--border); display: flex; align-items: center; gap: 10px; }

/* ── SECTION BLOCKS (for checksheet sections) ── */
.cs-section {
  border: 1.5px solid var(--border); border-radius: var(--r2);
  margin-bottom: 20px; overflow: hidden;
}
.cs-section-hd {
  padding: 13px 18px; background: var(--bg3);
  border-bottom: 1.5px solid var(--border);
  display: flex; align-items: center; gap: 10px; cursor: pointer;
}
.cs-section-icon { font-size: 18px; }
.cs-section-title { font-size: 13.5px; font-weight: 700; flex: 1; }
.cs-section-body { padding: 18px; }
.cs-section-toggle { font-size: 13px; color: var(--txt3); transition: transform .2s; }
.cs-section-toggle.open { transform: rotate(180deg); }

/* ── FORM ELEMENTS ── */
.fg { margin-bottom: 14px; }
.fl { display: block; font-size: 11px; font-weight: 700; color: var(--txt2);
  margin-bottom: 5px; text-transform: uppercase; letter-spacing: .07em; font-family: var(--mono); }
.fi {
  width: 100%; padding: 9px 12px; background: var(--bg2);
  border: 1.5px solid var(--border2); border-radius: var(--r);
  color: var(--txt); font-size: 13.5px; font-family: var(--sans);
  outline: none; transition: border-color .15s, box-shadow .15s;
}
.fi:focus { border-color: var(--accent2); box-shadow: 0 0 0 3px rgba(37,99,235,.1); }
.fi.err { border-color: var(--red); }
.fi::placeholder { color: var(--txt3); }
.fi-unit { position: relative; }
.fi-unit .fi { padding-right: 52px; }
.fi-unit-label {
  position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
  font-size: 11px; font-family: var(--mono); color: var(--txt3); pointer-events: none;
}
.fsel {
  width: 100%; padding: 9px 12px; background: var(--bg2);
  border: 1.5px solid var(--border2); border-radius: var(--r);
  color: var(--txt); font-size: 13.5px; appearance: none; cursor: pointer;
  outline: none; font-family: var(--sans); transition: border-color .15s;
}
.fsel:focus { border-color: var(--accent2); }
.fe { font-size: 11px; color: var(--red); margin-top: 4px; }
.fh { font-size: 11px; color: var(--txt3); margin-top: 4px; font-family: var(--mono); }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }

/* ── CHECKBOX ITEM ── */
.check-item {
  display: flex; align-items: flex-start; gap: 12px;
  padding: 11px 14px; border-radius: var(--r);
  border: 1.5px solid var(--border); background: var(--bg3);
  cursor: pointer; transition: all .15s; margin-bottom: 8px;
}
.check-item:hover { border-color: var(--border2); background: var(--bg2); }
.check-item.checked { border-color: var(--green-bd); background: var(--green-bg); }
.check-item.checked-bad { border-color: var(--red-bd); background: var(--red-bg); }
.check-box {
  width: 20px; height: 20px; border-radius: 5px; border: 2px solid var(--border2);
  background: var(--bg2); display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; margin-top: 1px; transition: all .15s;
}
.check-box.checked { background: #166534; border-color: #166534; color: #fff; }
.check-box.checked-bad { background: var(--red); border-color: var(--red); color: #fff; }
.check-label { font-size: 13px; font-weight: 500; line-height: 1.4; flex: 1; }

/* ── APPROVAL CHAIN VISUAL ── */
.approval-chain { display: flex; align-items: center; gap: 0; }
.approval-node {
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  min-width: 100px;
}
.approval-circle {
  width: 44px; height: 44px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; border: 2px solid var(--border2); background: var(--bg3);
  transition: all .2s;
}
.approval-circle.done { background: var(--green-bg); border-color: var(--green-bd); }
.approval-circle.active { background: var(--yellow-bg); border-color: var(--yellow-bd); box-shadow: 0 0 0 4px rgba(252,211,77,.25); }
.approval-circle.rejected { background: var(--red-bg); border-color: var(--red-bd); }
.approval-label { font-size: 10.5px; font-weight: 700; color: var(--txt2); text-align: center; font-family: var(--mono); }
.approval-line { flex: 1; height: 2px; background: var(--border2); margin-bottom: 24px; min-width: 30px; }
.approval-line.done { background: var(--green-bd); }

/* ── BUTTONS ── */
.btn {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 9px 18px; border-radius: var(--r); font-size: 13px;
  font-weight: 700; cursor: pointer; border: none;
  font-family: var(--sans); transition: all .15s;
}
.btn-primary { background: var(--accent); color: #fff; box-shadow: 0 2px 6px rgba(30,64,175,.25); }
.btn-primary:hover { background: var(--accent2); box-shadow: 0 4px 12px rgba(37,99,235,.3); }
.btn-success { background: #166534; color: #fff; }
.btn-success:hover { background: #14532D; }
.btn-danger { background: var(--red-bg); color: var(--red); border: 1.5px solid var(--red-bd); }
.btn-danger:hover { background: #FECACA; }
.btn-secondary { background: var(--bg3); color: var(--txt); border: 1.5px solid var(--border2); }
.btn-secondary:hover { background: var(--bg4); }
.btn-ghost { background: none; color: var(--txt2); border: 1px solid transparent; }
.btn-ghost:hover { background: var(--bg3); color: var(--txt); }
.btn-warn { background: var(--yellow-bg); color: var(--yellow); border: 1.5px solid var(--yellow-bd); }
.btn-warn:hover { background: #FDE68A; }
.btn-sm { padding: 6px 12px; font-size: 12px; }
.btn-xs { padding: 4px 9px; font-size: 11px; }
.btn:disabled { opacity: .4; cursor: not-allowed; box-shadow: none; }

/* ── BADGES ── */
.badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 9px; border-radius: 20px;
  font-size: 10.5px; font-weight: 700; font-family: var(--mono); letter-spacing: .04em;
}
.b-approved     { background: var(--green-bg); color: var(--green); border: 1px solid var(--green-bd); }
.b-rejected     { background: var(--red-bg);   color: var(--red);   border: 1px solid var(--red-bd);   }
.b-pending_leader  { background: #DBEAFE; color: #1E40AF; border: 1px solid #93C5FD; }
.b-pending_spv     { background: var(--yellow-bg); color: var(--yellow); border: 1px solid var(--yellow-bd); }
.b-pending_manager { background: var(--purple-bg); color: var(--purple); border: 1px solid #C4B5FD; }
.b-draft        { background: var(--bg4); color: var(--txt2); border: 1px solid var(--border2); }
.b-correcting   { background: #FEF3C7; color: #92400E; border: 1px solid #FCD34D; }
.b-operator  { background: #DBEAFE; color: #1E40AF; }
.b-leader    { background: var(--green-bg); color: var(--green); }
.b-spv       { background: var(--yellow-bg); color: var(--yellow); }
.b-manager   { background: var(--purple-bg); color: var(--purple); }
.b-admin     { background: var(--red-bg); color: var(--red); }

/* ── STATUS DISPLAY ── */
.status-map { pending_leader:"🔵 Awaiting Leader", pending_spv:"🟡 Awaiting SPV", pending_manager:"🟣 Awaiting Manager", approved:"✅ Approved", rejected:"❌ Rejected", draft:"📝 Draft" }

/* ── TABLE ── */
.tbl-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
th {
  padding: 10px 14px; text-align: left; font-size: 10px; font-weight: 700;
  letter-spacing: .09em; text-transform: uppercase; color: var(--txt2);
  border-bottom: 2px solid var(--border); font-family: var(--mono);
  background: var(--bg3); white-space: nowrap;
}
td { padding: 11px 14px; border-bottom: 1px solid var(--border); vertical-align: middle; }
tr:last-child td { border-bottom: none; }
tbody tr { cursor: pointer; transition: background .1s; }
tbody tr:hover td { background: var(--bg3); }

/* ── FILTER BAR ── */
.filter-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
.search-wrap { position: relative; flex: 1; min-width: 200px; }
.search-wrap .si { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--txt3); font-size: 14px; pointer-events: none; }
.search-wrap .fi { padding-left: 35px; }

/* ── PAGINATION ── */
.pagination { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 14px 20px; border-top: 1px solid var(--border); }
.pg-btn {
  width: 32px; height: 32px; border-radius: var(--r); border: 1.5px solid var(--border2);
  background: var(--bg2); color: var(--txt2); font-size: 12px; font-family: var(--mono);
  cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all .15s;
}
.pg-btn:hover { border-color: var(--accent2); color: var(--accent); }
.pg-btn.active { background: var(--accent); border-color: var(--accent); color: #fff; }
.pg-btn:disabled { opacity: .3; cursor: not-allowed; }

/* ── ALERTS ── */
.alert { padding: 12px 16px; border-radius: var(--r); font-size: 12.5px; border: 1px solid; line-height: 1.55; }
.a-info    { background: #EFF6FF; border-color: var(--blue-bd); color: #1E40AF; }
.a-success { background: var(--green-bg); border-color: var(--green-bd); color: var(--green); }
.a-error   { background: var(--red-bg);   border-color: var(--red-bd);   color: var(--red);   }
.a-warn    { background: var(--yellow-bg);border-color: var(--yellow-bd);color: var(--yellow); }

/* ── STATS ── */
.stat-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 14px; margin-bottom: 24px; }
.stat-card {
  background: var(--bg2); border: 1px solid var(--border);
  border-radius: var(--r2); padding: 18px 20px; box-shadow: var(--shadow);
  border-left: 4px solid transparent;
}
.stat-val { font-size: 28px; font-weight: 800; font-family: var(--mono); line-height: 1; margin-bottom: 5px; }
.stat-lbl { font-size: 11px; color: var(--txt2); font-weight: 600; text-transform: uppercase; letter-spacing: .06em; }
.stat-delta { font-size: 11px; margin-top: 6px; font-weight: 600; }

/* ── TOAST ── */
.toast-stack { position: fixed; bottom: 24px; right: 24px; z-index: 9999; display: flex; flex-direction: column; gap: 8px; }
.toast {
  background: #fff; border: 1px solid var(--border); border-radius: var(--r2);
  padding: 13px 16px; font-size: 13px; display: flex; align-items: flex-start; gap: 10px;
  box-shadow: var(--shadow2); animation: toastIn .2s ease; min-width: 280px; max-width: 380px;
}
.toast-ok  { border-left: 4px solid #166534; }
.toast-err { border-left: 4px solid var(--red); }
.toast-info{ border-left: 4px solid var(--accent2); }
@keyframes toastIn { from { opacity:0; transform:translateX(20px); } to { opacity:1; transform:translateX(0); } }

/* ── SPINNER ── */
.spin {
  width: 16px; height: 16px; border: 2px solid var(--border2);
  border-top-color: var(--accent2); border-radius: 50%;
  animation: rot .55s linear infinite; display: inline-block;
}
@keyframes rot { to { transform: rotate(360deg); } }

/* ── MODAL ── */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(15,23,42,.5);
  z-index: 500; display: flex; align-items: center; justify-content: center; padding: 20px;
}
.modal-box {
  background: var(--bg2); border: 1px solid var(--border);
  border-radius: var(--r3); width: 640px; max-width: 100%;
  max-height: 88vh; overflow-y: auto; box-shadow: var(--shadow3);
}

/* ── APPROVAL REVIEW PANEL ── */
.review-section { margin-bottom: 18px; }
.review-label { font-size: 10.5px; font-weight: 700; color: var(--txt2); letter-spacing: .08em; text-transform: uppercase; font-family: var(--mono); margin-bottom: 8px; display: block; }
.review-row { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: var(--r); background: var(--bg3); margin-bottom: 6px; }
.review-key { font-size: 12px; color: var(--txt2); flex: 1; }
.review-val { font-size: 12.5px; font-weight: 600; font-family: var(--mono); }
.approval-action-box { background: var(--yellow-bg); border: 1.5px solid var(--yellow-bd); border-radius: var(--r2); padding: 16px; margin-top: 18px; }
.approval-action-title { font-weight: 700; font-size: 13px; color: var(--yellow); margin-bottom: 10px; }

/* ── AUTH ── */
.auth-shell {
  width: 100vw; height: 100vh; position: fixed; top: 0; left: 0;
  display: flex; align-items: center; justify-content: center;
  background: var(--bg); overflow-y: auto;
}
.auth-bg {
  position: fixed; inset: 0; pointer-events: none;
  background-image: linear-gradient(var(--border) 1px, transparent 1px),
    linear-gradient(90deg, var(--border) 1px, transparent 1px);
  background-size: 44px 44px;
}
.auth-card {
  background: #fff; border: 1.5px solid var(--border);
  border-radius: 20px; padding: 44px 40px;
  width: 460px; max-width: calc(100vw - 32px);
  position: relative; z-index: 1; box-shadow: var(--shadow2); margin: 24px;
}
.auth-logo { display: flex; align-items: center; gap: 11px; margin-bottom: 32px; }
.auth-logo-icon {
  width: 40px; height: 40px; background: var(--accent); border-radius: 10px;
  display: flex; align-items: center; justify-content: center; font-size: 20px;
}
.auth-logo-text { font-family: var(--mono); font-size: 11px; font-weight: 700; letter-spacing: .15em; color: var(--accent); }
.auth-h1 { font-size: 26px; font-weight: 800; margin-bottom: 6px; }
.auth-sub { font-size: 13px; color: var(--txt2); margin-bottom: 28px; line-height: 1.55; }
.auth-link { color: var(--accent2); cursor: pointer; font-weight: 700; }
.auth-link:hover { text-decoration: underline; }
.auth-divider { text-align: center; color: var(--txt3); font-size: 11px; margin: 16px 0; font-family: var(--mono); }
.demo-box {
  background: #EFF6FF; border: 1.5px solid var(--blue-bd);
  border-radius: var(--r); padding: 12px 14px;
  font-size: 11px; color: #1E40AF; line-height: 1.9;
  font-family: var(--mono); margin-top: 16px;
}

/* ── CHIPS / IDs ── */
.id-chip {
  font-family: var(--mono); font-size: 10.5px; background: var(--bg3);
  border: 1.5px solid var(--border2); border-radius: 5px;
  padding: 2px 8px; color: var(--txt2); white-space: nowrap; display: inline-block;
}
.route-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 3px 10px; border-radius: 20px;
  font-size: 11px; font-weight: 700; font-family: var(--mono);
}

/* ── MISC ── */
.mono { font-family: var(--mono) !important; }
.flex { display: flex; } .items-center { align-items: center; }
.gap6 { gap: 6px; } .gap10 { gap: 10px; } .gap14 { gap: 14px; } .gap20 { gap: 20px; }
.jb { justify-content: space-between; } .ml-auto { margin-left: auto; }
.w-full { width: 100%; } .bold { font-weight: 700; }
.txt2 { color: var(--txt2); } .txt3 { color: var(--txt3); }
.accent { color: var(--accent2); } .green { color: var(--green); }
.red { color: var(--red); } .yellow { color: var(--yellow); }
.mb8{margin-bottom:8px} .mb12{margin-bottom:12px} .mb16{margin-bottom:16px}
.mb20{margin-bottom:20px} .mb24{margin-bottom:24px}
.mt8{margin-top:8px} .mt12{margin-top:12px} .mt16{margin-top:16px} .mt20{margin-top:20px}
.sep { border: none; border-top: 1px solid var(--border); margin: 20px 0; }
.empty-state { text-align: center; padding: 52px 20px; }
.empty-icon { font-size: 44px; margin-bottom: 14px; opacity: .35; }
.empty-title { font-size: 16px; font-weight: 700; margin-bottom: 8px; }
.empty-sub { font-size: 13px; color: var(--txt2); }

@media(max-width:900px){
  .sidebar { display: none; }
  .stat-grid { grid-template-columns: repeat(2,1fr); }
  .grid2, .grid3 { grid-template-columns: 1fr; }
}
`;

// ═══════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════
const statusLabel = (s) => ({
  approved: "✅ Approved", rejected: "❌ Rejected",
  pending_leader: "🔵 Pending Leader", pending_spv: "🟡 Pending SPV",
  pending_manager: "🟣 Pending Manager", draft: "📝 Draft", correcting: "✏️ Correcting",
}[s] || s);

const routeInfo = (id) => ROUTES.find(r => r.id === id) || ROUTES[0];

const useToasts = () => {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((msg, type = "ok") => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000);
  }, []);
  const remove = useCallback(id => setToasts(t => t.filter(x => x.id !== id)), []);
  return { toasts, push, remove };
};

const Spinner = () => <span className="spin" />;

const ToastStack = ({ toasts, remove }) => (
  <div className="toast-stack">
    {toasts.map(t => (
      <div key={t.id} className={`toast toast-${t.type}`} onClick={() => remove(t.id)} style={{cursor:"pointer"}}>
        <span style={{fontSize:16}}>{t.type==="ok"?"✓":t.type==="err"?"✗":"ℹ"}</span>
        <span style={{flex:1, fontSize:13}}>{t.msg}</span>
      </div>
    ))}
  </div>
);

const Empty = ({ icon="📄", title, sub, cta }) => (
  <div className="empty-state">
    <div className="empty-icon">{icon}</div>
    <div className="empty-title">{title}</div>
    <div className="empty-sub">{sub}</div>
    {cta && <div style={{marginTop:18}}>{cta}</div>}
  </div>
);

// Who can approve at which step
const canApprove = (user, sheet) => {
  if (!user || !sheet) return false;
  if (sheet.status === "pending_leader"  && user.role === "leader")  return true;
  if (sheet.status === "pending_spv"     && user.role === "spv")     return true;
  if (sheet.status === "pending_manager" && user.role === "manager") return true;
  return false;
};

const canView = (user, sheet) => {
  if (!user || !sheet) return false;
  if (user.role === "operator") return sheet.operatorId === user.id;
  return true; // leader, spv, manager, admin see all
};

// ═══════════════════════════════════════════════════════════════
// AUTH PAGE
// ═══════════════════════════════════════════════════════════════
const AuthPage = ({ onAuth }) => {
  const [mode, setMode] = useState("login");
  const [state, dispatch] = useReducer(authReducer, { loading: false, user: null, error: null });
  const [f, setF] = useState({ email: "", password: "", name: "", confirm: "", role: "operator", route: "pickling" });
  const [errs, setErrs] = useState({});

  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!f.email || !/\S+@\S+/.test(f.email)) e.email = "Valid email required";
    if (mode !== "recover" && f.password.length < 5) e.password = "Min 5 characters";
    if (mode === "register") {
      if (!f.name.trim()) e.name = "Name required";
      if (f.password !== f.confirm) e.confirm = "Passwords do not match";
    }
    setErrs(e); return !Object.keys(e).length;
  };

  const submit = async () => {
    if (!validate()) return;
    dispatch({ type: "START" });
    await new Promise(r => setTimeout(r, 700));
    if (mode === "recover") { dispatch({ type: "RECOVER" }); return; }
    if (mode === "login") {
      const u = USERS.find(u => u.email === f.email && u.password === f.password);
      if (u) { dispatch({ type: "OK", user: u }); onAuth(u); }
      else dispatch({ type: "FAIL", error: "Invalid email or password" });
    } else {
      const nu = { id: "u"+Date.now(), email: f.email, password: f.password, name: f.name, role: f.role, route: f.role==="operator" ? f.route : "all", avatar: f.name.split(" ").map(n=>n[0]).join("").toUpperCase().slice(0,2) };
      USERS.push(nu);
      dispatch({ type: "OK", user: nu }); onAuth(nu);
    }
  };

  if (state.recovered) return (
    <div className="auth-shell"><div className="auth-bg" />
      <div className="auth-card">
        <div className="auth-logo"><div className="auth-logo-icon">📋</div><div className="auth-logo-text">CHECKSHEET SYS</div></div>
        <div className="auth-h1">Email Sent ✓</div>
        <div className="auth-sub">Recovery instructions sent to <strong>{f.email}</strong></div>
        <div className="alert a-success mb16">Check your inbox and follow the reset link.</div>
        <button className="btn btn-secondary w-full" onClick={() => setMode("login")}>← Back to Login</button>
      </div>
    </div>
  );

  return (
    <div className="auth-shell"><div className="auth-bg" />
      <div className="auth-card">
        <div className="auth-logo"><div className="auth-logo-icon">📋</div><div className="auth-logo-text">CHECKSHEET LOGBOOK - MOCKUP</div></div>
        <div className="auth-h1">{mode==="login"?"Welcome back":mode==="register"?"Create account":"Reset password"}</div>
        <div className="auth-sub">{mode==="login"?"Sign in to the Production Checksheet System":mode==="register"?"Register your account to submit checksheets":"Enter your registered email address"}</div>
        {state.error && <div className="alert a-error mb16">{state.error}</div>}
        {mode==="register" && <>
          <div className="fg">
            <label className="fl">Full Name *</label>
            <input className={`fi ${errs.name?"err":""}`} placeholder="Ahmad Fauzi" value={f.name} onChange={set("name")} />
            {errs.name && <div className="fe">{errs.name}</div>}
          </div>
          <div className="grid2">
            <div className="fg">
              <label className="fl">Role *</label>
              <select className="fsel" value={f.role} onChange={set("role")}>
                <option value="operator">Operator</option>
                <option value="leader">Team Leader</option>
                <option value="spv">Supervisor</option>
                <option value="manager">Manager</option>
              </select>
            </div>
            {f.role === "operator" && <div className="fg">
              <label className="fl">Assigned Route *</label>
              <select className="fsel" value={f.route} onChange={set("route")}>
                {ROUTES.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </div>}
          </div>
        </>}
        <div className="fg">
          <label className="fl">Email Address *</label>
          <input className={`fi ${errs.email?"err":""}`} type="email" placeholder="name@steel.com" value={f.email} onChange={set("email")} />
          {errs.email && <div className="fe">{errs.email}</div>}
        </div>
        {mode !== "recover" && <div className="fg">
          <div className="flex items-center jb mb8" style={{marginBottom:6}}>
            <label className="fl" style={{margin:0}}>Password *</label>
            {mode==="login" && <span className="auth-link" style={{fontSize:12}} onClick={()=>setMode("recover")}>Forgot password?</span>}
          </div>
          <input className={`fi ${errs.password?"err":""}`} type="password" placeholder="••••••••" value={f.password} onChange={set("password")} />
          {errs.password && <div className="fe">{errs.password}</div>}
        </div>}
        {mode==="register" && <div className="fg">
          <label className="fl">Confirm Password *</label>
          <input className={`fi ${errs.confirm?"err":""}`} type="password" placeholder="••••••••" value={f.confirm} onChange={set("confirm")} />
          {errs.confirm && <div className="fe">{errs.confirm}</div>}
        </div>}
        <button className="btn btn-primary w-full" style={{marginTop:6}} onClick={submit} disabled={state.loading}>
          {state.loading ? <Spinner /> : mode==="login"?"Sign In →":mode==="register"?"Create Account →":"Send Recovery Email →"}
        </button>
        <div className="auth-divider">— or —</div>
        <div style={{textAlign:"center",fontSize:13,color:"var(--txt2)"}}>
          {mode==="login" ? <><span>No account? </span><span className="auth-link" onClick={()=>setMode("register")}>Register</span></> :
           mode==="register" ? <><span>Have account? </span><span className="auth-link" onClick={()=>setMode("login")}>Sign in</span></> :
           <span className="auth-link" onClick={()=>setMode("login")}>← Back to login</span>}
        </div>
        <div className="demo-box">
          egi@2026<br/>
          account for login: <br />
          operator1@steel.com / op123 → Operator (Pickling)<br/>
          leader@steel.com / lead123 → Team Leader<br/>
          spv@steel.com / spv123 → Supervisor<br/>
          manager@steel.com / mgr123 → Manager
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// CHECKSHEET FORM — full operator input form
// ═══════════════════════════════════════════════════════════════
const CheckboxItem = ({ item, value, onChange, conditionalValue }) => {
  // Skip conditional fields if parent is false/unchecked
  if (item.conditional && !conditionalValue) return null;

  if (item.type === "check") {
    const isChecked = !!value;
    const isBad = item.inverted && isChecked;
    const cls = isChecked ? (isBad ? "check-item checked-bad" : "check-item checked") : "check-item";
    const boxCls = isChecked ? (isBad ? "check-box checked-bad" : "check-box checked") : "check-box";
    return (
      <div className={cls} onClick={() => onChange(item.key, !value)}>
        <div className={boxCls}>{isChecked ? "✓" : ""}</div>
        <div className="check-label">{item.label}</div>
        {isChecked && <span style={{fontSize:12,color:isBad?"var(--red)":"var(--green)",fontWeight:700}}>{isBad?"⚠️ YES":"✓"}</span>}
      </div>
    );
  }
  if (item.type === "textarea") {
    return (
      <div className="fg">
        <label className="fl">{item.label}</label>
        <textarea className="fi" rows={3} style={{resize:"vertical"}} placeholder={item.placeholder} value={value||""} onChange={e=>onChange(item.key,e.target.value)} />
      </div>
    );
  }
  return (
    <div className="fg">
      <label className="fl">{item.label}</label>
      <input className="fi" type="text" placeholder={item.placeholder} value={value||""} onChange={e=>onChange(item.key,e.target.value)} />
    </div>
  );
};

const SectionBlock = ({ icon, title, color, children, defaultOpen=true }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="cs-section">
      <div className="cs-section-hd" onClick={() => setOpen(o=>!o)} style={{borderLeftWidth:3,borderLeftStyle:"solid",borderLeftColor:color}}>
        <span className="cs-section-icon">{icon}</span>
        <span className="cs-section-title">{title}</span>
        <span className={`cs-section-toggle ${open?"open":""}`}>▼</span>
      </div>
      {open && <div className="cs-section-body">{children}</div>}
    </div>
  );
};

const ChecksheetForm = ({ user, editingSheet, onSubmit, onCancel, toast }) => {
  const isEditing = !!editingSheet;
  const defaultRoute = user.role === "operator" ? user.route : (editingSheet?.route || ROUTES[0].id);

  const [meta, setMeta] = useState({
    route: editingSheet?.route || defaultRoute,
    shift: editingSheet?.shift || "morning",
    shiftDate: editingSheet?.date || new Date().toISOString().slice(0,10),
    shiftStart: editingSheet?.shiftStart || "06:00",
    shiftEnd: editingSheet?.shiftEnd || "14:00",
  });
  const [prod, setProd] = useState(editingSheet?.production || {});
  const [k3, setK3]   = useState(editingSheet?.k3 || {});
  const [equip, setEquip] = useState(editingSheet?.equipment || {});
  const [handover, setHandover] = useState(editingSheet?.handover || {});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const prodDefs = PRODUCTION_ITEMS[meta.route] || [];

  const setMF = k => e => setMeta(p=>({...p,[k]:e.target.value}));

  const validate = () => {
    const e = {};
    if (!meta.route) e.route = "Required";
    if (!meta.shift) e.shift = "Required";
    if (!meta.shiftDate) e.shiftDate = "Required";
    if (!handover.operator_signature_confirm) e.signature = "You must confirm the declaration at the bottom";
    // At least the numeric production fields should have values
    prodDefs.filter(d=>d.type==="number").slice(0,3).forEach(d=>{
      if (!prod[d.key] && prod[d.key] !== 0) e[`prod_${d.key}`] = "Required";
    });
    setErrors(e); return !Object.keys(e).length;
  };

  const handleSubmit = async () => {
    if (!validate()) { toast("Please fill all required fields and confirm the declaration","err"); return; }
    setSaving(true);
    await new Promise(r=>setTimeout(r,800));
    const id = isEditing ? editingSheet.id : generateChecksheetId(user.name, meta.route, meta.shift);
    const sheet = {
      id, route: meta.route, shift: meta.shift, date: meta.shiftDate,
      shiftStart: meta.shiftStart, shiftEnd: meta.shiftEnd,
      operatorId: user.id, operatorName: user.name,
      status: "pending_leader",
      submittedAt: new Date().toISOString(),
      approvals: isEditing ? {} : {},
      rejectionNote: "",
      production: prod, k3, equipment: equip, handover,
    };
    if (isEditing) {
      const idx = CHECKSHEETS.findIndex(s=>s.id===editingSheet.id);
      if (idx>-1) CHECKSHEETS[idx] = sheet;
    } else {
      CHECKSHEETS.unshift(sheet);
    }
    setSaving(false);
    toast(`Checksheet ${id} submitted for approval`, "ok");
    onSubmit(sheet);
  };

  const ri = routeInfo(meta.route);

  return (
    <div>
      {/* Header */}
      <div className="card mb20">
        <div className="card-hd">
          <span style={{fontSize:20}}>{ri.icon}</span>
          <div>
            <div className="card-title">Operator Shift Checksheet / Logbook</div>
            <div style={{fontSize:11.5,color:"var(--txt2)",marginTop:2}}>
              Fill all sections completely. All entries are your legal record of work performed.
            </div>
          </div>
          {isEditing && <span className="badge b-correcting" style={{marginLeft:"auto"}}>✏️ Correction Mode</span>}
        </div>
        <div className="card-body">
          <div className="grid3" style={{gap:14,marginBottom:14}}>
            <div className="fg" style={{margin:0}}>
              <label className="fl">Process Route *</label>
              {user.role==="operator"
                ? <div style={{padding:"9px 12px",background:"var(--bg3)",borderRadius:"var(--r)",border:"1.5px solid var(--border2)",fontSize:13.5,fontWeight:600}}>
                    {ri.icon} {ri.label}
                  </div>
                : <select className="fsel" value={meta.route} onChange={setMF("route")}>
                    {ROUTES.map(r=><option key={r.id} value={r.id}>{r.icon} {r.label}</option>)}
                  </select>
              }
              {errors.route && <div className="fe">{errors.route}</div>}
            </div>
            <div className="fg" style={{margin:0}}>
              <label className="fl">Shift *</label>
              <select className={`fsel ${errors.shift?"err":""}`} value={meta.shift} onChange={setMF("shift")}>
                {SHIFTS.map(s=><option key={s.id} value={s.id}>{s.label} ({s.time})</option>)}
              </select>
              {errors.shift && <div className="fe">{errors.shift}</div>}
            </div>
            <div className="fg" style={{margin:0}}>
              <label className="fl">Shift Date *</label>
              <input type="date" className={`fi ${errors.shiftDate?"err":""}`} value={meta.shiftDate} onChange={setMF("shiftDate")} />
              {errors.shiftDate && <div className="fe">{errors.shiftDate}</div>}
            </div>
          </div>
          <div className="grid2" style={{gap:14}}>
            <div className="fg" style={{margin:0}}>
              <label className="fl">Shift Start Time</label>
              <input type="time" className="fi" value={meta.shiftStart} onChange={setMF("shiftStart")} />
            </div>
            <div className="fg" style={{margin:0}}>
              <label className="fl">Shift End Time</label>
              <input type="time" className="fi" value={meta.shiftEnd} onChange={setMF("shiftEnd")} />
            </div>
          </div>
          <div className="alert a-info mt12" style={{marginTop:14}}>
            <strong>Checksheet ID will be auto-generated:</strong> CS-{ri.abbr || meta.route.toUpperCase().slice(0,3)}-{meta.shift.toUpperCase().slice(0,3)}-{user.avatar}-{meta.shiftDate.replace(/-/g,"")}
          </div>
        </div>
      </div>

      {/* SECTION 1: Production */}
      <SectionBlock icon="⚙️" title={`Production Activity — ${ri.label}`} color={ri.color}>
        <div className="alert a-info mb16">Record all production activities, material flow, and process parameters for this shift.</div>
        <div className="grid2">
          {prodDefs.map(def => {
            if (def.type === "textarea" || def.type === "text") return null;
            return (
              <div className="fg" key={def.key}>
                <label className="fl">{def.label} {def.unit && <span style={{color:"var(--txt3)"}}>({def.unit})</span>}</label>
                <div className="fi-unit">
                  <input type="number" step="any"
                    className={`fi ${errors[`prod_${def.key}`]?"err":""}`}
                    placeholder={def.placeholder}
                    value={prod[def.key]||""}
                    onChange={e=>setProd(p=>({...p,[def.key]:e.target.value}))}
                  />
                  {def.unit && <span className="fi-unit-label">{def.unit}</span>}
                </div>
                {errors[`prod_${def.key}`] && <div className="fe">{errors[`prod_${def.key}`]}</div>}
              </div>
            );
          })}
        </div>
        {prodDefs.filter(d=>d.type==="text"||d.type==="textarea").map(def=>(
          <div className="fg" key={def.key}>
            <label className="fl">{def.label}</label>
            {def.type==="textarea"
              ? <textarea className="fi" rows={3} style={{resize:"vertical"}} placeholder={def.placeholder} value={prod[def.key]||""} onChange={e=>setProd(p=>({...p,[def.key]:e.target.value}))} />
              : <input className="fi" type="text" placeholder={def.placeholder} value={prod[def.key]||""} onChange={e=>setProd(p=>({...p,[def.key]:e.target.value}))} />
            }
          </div>
        ))}
        {/* Material balance auto-calc */}
        {prod.material_input_ton && prod.material_output_ton && (
          <div className="alert a-info">
            <strong>Material Balance:</strong> Input {prod.material_input_ton}t → Output {prod.material_output_ton}t = {(parseFloat(prod.material_input_ton)-parseFloat(prod.material_output_ton)).toFixed(2)}t variance (scrap/loss)
          </div>
        )}
      </SectionBlock>

      {/* SECTION 2: K3 / HSE */}
      <SectionBlock icon="🦺" title="K3 / HSE — Safety & Environment" color="#DC2626">
        <div className="alert a-warn mb16">All K3 items must be honestly assessed. Falsifying safety records is a serious violation.</div>
        {K3_ITEMS.map(item => (
          <CheckboxItem
            key={item.key} item={item}
            value={item.type==="check" ? k3[item.key] : k3[item.key]}
            onChange={(k,v) => setK3(p=>({...p,[k]:v}))}
            conditionalValue={item.conditional ? k3[item.conditional] : true}
          />
        ))}
      </SectionBlock>

      {/* SECTION 3: Equipment */}
      <SectionBlock icon="🔧" title="Equipment Condition Check" color="#7C3AED">
        <div className="alert a-info mb16">Inspect your assigned equipment at the start and end of shift. Report any issues immediately.</div>
        {EQUIPMENT_ITEMS.map(item => (
          <CheckboxItem
            key={item.key} item={item}
            value={equip[item.key]}
            onChange={(k,v) => setEquip(p=>({...p,[k]:v}))}
            conditionalValue={item.conditional ? equip[item.conditional] : true}
          />
        ))}
      </SectionBlock>

      {/* SECTION 4: Shift Handover */}
      <SectionBlock icon="🤝" title="Shift Handover" color="#059669">
        <div className="alert a-info mb16">Complete the handover section before the end of shift. The next operator depends on this information.</div>
        {HANDOVER_ITEMS.map(item => (
          <CheckboxItem
            key={item.key} item={item}
            value={handover[item.key]}
            onChange={(k,v) => setHandover(p=>({...p,[k]:v}))}
            conditionalValue={true}
          />
        ))}
        {errors.signature && <div className="alert a-error mt12">{errors.signature}</div>}
      </SectionBlock>

      {/* Submit */}
      <div className="card">
        <div className="card-body">
          <div className="alert a-warn mb16">
            <strong>⚠️ Declaration:</strong> By submitting this checksheet, I confirm that all information entered above is accurate, complete, and truthful to the best of my knowledge. Falsification of this record may result in disciplinary action.
          </div>
          <div className="flex items-center jb">
            <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
              {saving ? <><Spinner /> Submitting…</> : "📨 Submit for Approval →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// APPROVAL DETAIL MODAL
// ═══════════════════════════════════════════════════════════════
const ApprovalModal = ({ sheet, user, onClose, onAction, toast }) => {
  const [note, setNote] = useState("");
  const [acting, setActing] = useState(false);
  const ri = routeInfo(sheet.route);
  const shiftInfo = SHIFTS.find(s=>s.id===sheet.shift);
  const canAct = canApprove(user, sheet);

  const handleAction = async (action) => {
    if (action==="rejected" && !note.trim()) { toast("Please provide a rejection reason","err"); return; }
    setActing(true);
    await new Promise(r=>setTimeout(r,700));
    const idx = CHECKSHEETS.findIndex(s=>s.id===sheet.id);
    if (idx > -1) {
      const updated = { ...CHECKSHEETS[idx] };
      // Record this approver's action
      updated.approvals = { ...(updated.approvals||{}) };
      updated.approvals[user.role] = {
        by: user.name, at: new Date().toISOString(),
        note: note || "Approved", action,
      };
      if (action === "approved") {
        // Advance to next approval level
        if (updated.status === "pending_leader")  updated.status = "pending_spv";
        else if (updated.status === "pending_spv") updated.status = "pending_manager";
        else if (updated.status === "pending_manager") updated.status = "approved";
      } else {
        updated.status = "rejected";
        updated.rejectionNote = note;
      }
      CHECKSHEETS[idx] = updated;
      toast(action==="approved" ? `✅ Checksheet approved — forwarded to next approver` : `❌ Checksheet rejected — operator notified`, action==="approved"?"ok":"err");
    }
    setActing(false);
    onAction();
    onClose();
  };

  // Approval chain visual
  const chain = [
    { role:"operator", label:"Submitted by", icon:"👷" },
    { role:"leader",   label:"Team Leader",  icon:"👔" },
    { role:"spv",      label:"Supervisor",   icon:"🏢" },
    { role:"manager",  label:"Manager",      icon:"🏛️" },
  ];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e=>e.stopPropagation()}>
        <div className="card-hd">
          <span style={{fontSize:18}}>{ri.icon}</span>
          <div>
            <div className="card-title mono" style={{fontSize:12.5}}>{sheet.id}</div>
            <div style={{fontSize:11,color:"var(--txt2)"}}>{ri.label} • {shiftInfo?.label} • {sheet.date}</div>
          </div>
          <span className={`badge b-${sheet.status}`} style={{marginLeft:"auto"}}>{statusLabel(sheet.status)}</span>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>

        <div className="card-body">
          {/* Approval chain */}
          <div className="review-section">
            <span className="review-label">Approval Progress</span>
            <div className="approval-chain">
              {chain.map((node, i) => {
                const ap = node.role === "operator" ? { action:"submitted" } : sheet.approvals?.[node.role];
                const isActive = (node.role === "leader" && sheet.status === "pending_leader") ||
                                 (node.role === "spv" && sheet.status === "pending_spv") ||
                                 (node.role === "manager" && sheet.status === "pending_manager");
                const isDone = ap && ap.action !== "rejected" && !isActive;
                const isRej  = ap && ap.action === "rejected";
                const cirCls = isDone||node.role==="operator" ? "approval-circle done" : isRej ? "approval-circle rejected" : isActive ? "approval-circle active" : "approval-circle";
                return (
                  <div key={node.role} style={{display:"flex",alignItems:"center",flex:i<chain.length-1?1:"0"}}>
                    <div className="approval-node">
                      <div className={cirCls}>{node.icon}</div>
                      <div className="approval-label">{node.label}</div>
                      {ap && node.role!=="operator" && <div style={{fontSize:9.5,color:"var(--txt3)",fontFamily:"var(--mono)",textAlign:"center"}}>{ap.by?.split(" ")[0]}</div>}
                    </div>
                    {i < chain.length-1 && <div className={`approval-line ${isDone||node.role==="operator"?"done":""}`} />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Basic info */}
          <div className="review-section">
            <span className="review-label">Shift Information</span>
            {[
              ["Operator", sheet.operatorName],
              ["Route", `${ri.icon} ${ri.label}`],
              ["Shift", shiftInfo?.label + " (" + shiftInfo?.time + ")"],
              ["Date", sheet.date],
              ["Submitted", new Date(sheet.submittedAt).toLocaleString()],
            ].map(([k,v]) => (
              <div className="review-row" key={k}>
                <span className="review-key">{k}</span>
                <span className="review-val">{v}</span>
              </div>
            ))}
          </div>

          {/* Production summary */}
          <div className="review-section">
            <span className="review-label">Production Summary</span>
            {Object.entries(sheet.production||{}).filter(([k])=>k!=="production_notes"&&k!=="downtime_reason").map(([k,v])=>(
              <div className="review-row" key={k}>
                <span className="review-key">{k.replace(/_/g," ")}</span>
                <span className="review-val mono">{v||"—"}</span>
              </div>
            ))}
          </div>

          {/* K3 summary */}
          <div className="review-section">
            <span className="review-label">K3 / Safety Summary</span>
            {Object.entries(sheet.k3||{}).map(([k,v])=>(
              <div className="review-row" key={k}>
                <span className="review-key">{k.replace(/_/g," ")}</span>
                <span className="review-val" style={{color:v===true?"var(--green)":v===false?"var(--red)":"var(--txt)"}}>{v===true?"✓ Yes":v===false?"✗ No":v||"—"}</span>
              </div>
            ))}
          </div>

          {/* Rejection note if any */}
          {sheet.rejectionNote && (
            <div className="alert a-error mb16">
              <strong>Rejection Reason:</strong> {sheet.rejectionNote}
            </div>
          )}

          {/* Prior approval notes */}
          {sheet.approvals && Object.entries(sheet.approvals).length > 0 && (
            <div className="review-section">
              <span className="review-label">Approval History</span>
              {Object.entries(sheet.approvals).map(([role, ap]) => (
                <div key={role} style={{background:"var(--bg3)",borderRadius:"var(--r)",padding:"10px 14px",marginBottom:8}}>
                  <div className="flex items-center gap10 mb8">
                    <span className={`badge b-${role}`}>{ROLE_LABELS[role]}</span>
                    <span style={{fontSize:11.5,fontWeight:700}}>{ap.by}</span>
                    <span className={`badge ${ap.action==="approved"?"b-approved":"b-rejected"}`}>{ap.action}</span>
                    <span style={{fontSize:10.5,color:"var(--txt3)",fontFamily:"var(--mono)",marginLeft:"auto"}}>{new Date(ap.at).toLocaleString()}</span>
                  </div>
                  {ap.note && <div style={{fontSize:12,color:"var(--txt2)",fontStyle:"italic"}}>"{ap.note}"</div>}
                </div>
              ))}
            </div>
          )}

          {/* Approval action box */}
          {canAct && (
            <div className="approval-action-box">
              <div className="approval-action-title">⚖️ Your Approval Decision</div>
              <div className="fg">
                <label className="fl">Note / Comment {sheet.status!=="pending_manager"?"":"(optional for approval)"}</label>
                <textarea className="fi" rows={3} style={{resize:"vertical"}} placeholder="Add your review notes, conditions, or rejection reason here…" value={note} onChange={e=>setNote(e.target.value)} />
              </div>
              <div className="flex items-center gap10">
                <button className="btn btn-success" onClick={()=>handleAction("approved")} disabled={acting}>
                  {acting?<Spinner/>:"✅ Approve & Forward"}
                </button>
                <button className="btn btn-danger" onClick={()=>handleAction("rejected")} disabled={acting}>
                  {acting?<Spinner/>:"❌ Reject — Request Correction"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// CHECKSHEETS TABLE — faceted search + pagination
// ═══════════════════════════════════════════════════════════════
const ChecksheetsTable = ({ user, onView, onEdit, onNew, refreshKey, toast }) => {
  const [search, setSearch]   = useState("");
  const [fRoute, setFRoute]   = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fShift, setFShift]   = useState("");
  const [sortKey, setSortKey] = useState("submittedAt");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage]       = useState(1);
  const PER = 10;

  const mySheets = useMemo(() => {
    if (user.role === "operator") return CHECKSHEETS.filter(s => s.operatorId === user.id);
    return CHECKSHEETS;
  }, [user, refreshKey]);

  const filtered = useMemo(() => {
    let r = mySheets;
    if (search) r = r.filter(s =>
      s.id.toLowerCase().includes(search.toLowerCase()) ||
      s.operatorName.toLowerCase().includes(search.toLowerCase())
    );
    if (fRoute)  r = r.filter(s => s.route === fRoute);
    if (fStatus) r = r.filter(s => s.status === fStatus);
    if (fShift)  r = r.filter(s => s.shift === fShift);
    r = [...r].sort((a,b) => {
      const av=a[sortKey], bv=b[sortKey];
      return sortDir==="asc" ? (av>bv?1:-1) : (av<bv?1:-1);
    });
    return r;
  }, [mySheets, search, fRoute, fStatus, fShift, sortKey, sortDir, refreshKey]);

  const pages  = Math.ceil(filtered.length / PER);
  const paged  = filtered.slice((page-1)*PER, page*PER);

  const doSort = k => {
    if (k===sortKey) setSortDir(d=>d==="asc"?"desc":"asc");
    else { setSortKey(k); setSortDir("desc"); }
    setPage(1);
  };
  const SortArr = ({k}) => <span onClick={()=>doSort(k)} style={{cursor:"pointer",color:sortKey===k?"var(--accent2)":"var(--txt3)",marginLeft:4}}>{sortKey===k?(sortDir==="asc"?"↑":"↓"):"⇅"}</span>;

  // Stats for this view
  const stats = useMemo(() => ({
    total: mySheets.length,
    approved: mySheets.filter(s=>s.status==="approved").length,
    pending: mySheets.filter(s=>s.status.startsWith("pending")).length,
    rejected: mySheets.filter(s=>s.status==="rejected").length,
  }), [mySheets, refreshKey]);

  return (
    <div>
      <div className="stat-grid">
        {[
          {val:stats.total,   lbl:"Total Checksheets", color:"var(--accent)", border:"var(--accent)"},
          {val:stats.approved,lbl:"Approved",           color:"var(--green)",  border:"var(--green-bd)"},
          {val:stats.pending, lbl:"Pending Approval",   color:"var(--yellow)", border:"var(--yellow-bd)"},
          {val:stats.rejected,lbl:"Rejected",           color:"var(--red)",    border:"var(--red-bd)"},
        ].map((s,i)=>(
          <div key={i} className="stat-card" style={{borderLeftColor:s.border}}>
            <div className="stat-val" style={{color:s.color}}>{s.val}</div>
            <div className="stat-lbl">{s.lbl}</div>
          </div>
        ))}
      </div>

      <div className="filter-bar">
        <div className="search-wrap">
          <span className="si">🔍</span>
          <input className="fi" placeholder="Search by ID or operator name…" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} />
        </div>
        <select className="fsel" style={{width:160}} value={fRoute} onChange={e=>{setFRoute(e.target.value);setPage(1);}}>
          <option value="">All Routes</option>
          {ROUTES.map(r=><option key={r.id} value={r.id}>{r.icon} {r.label}</option>)}
        </select>
        <select className="fsel" style={{width:170}} value={fStatus} onChange={e=>{setFStatus(e.target.value);setPage(1);}}>
          <option value="">All Status</option>
          <option value="pending_leader">Pending Leader</option>
          <option value="pending_spv">Pending SPV</option>
          <option value="pending_manager">Pending Manager</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select className="fsel" style={{width:160}} value={fShift} onChange={e=>{setFShift(e.target.value);setPage(1);}}>
          <option value="">All Shifts</option>
          {SHIFTS.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <div style={{fontSize:12,color:"var(--txt2)",fontFamily:"var(--mono)",marginLeft:"auto"}}>{filtered.length} records</div>
        {user.role==="operator" && (
          <button className="btn btn-primary btn-sm" onClick={onNew}>+ New Checksheet</button>
        )}
      </div>

      <div className="card">
        {paged.length===0 ? (
          <Empty icon="📋" title="No checksheets found" sub="Adjust your filters or submit a new checksheet"
            cta={user.role==="operator" && <button className="btn btn-primary" onClick={onNew}>+ Submit New Checksheet</button>}
          />
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead><tr>
                <th>Checksheet ID <SortArr k="id"/></th>
                <th>Route</th>
                <th>Shift</th>
                <th>Operator <SortArr k="operatorName"/></th>
                <th>Date <SortArr k="date"/></th>
                <th>Status</th>
                <th>Submitted <SortArr k="submittedAt"/></th>
                <th>Actions</th>
              </tr></thead>
              <tbody>
                {paged.map(s=>{
                  const ri2 = routeInfo(s.route);
                  const si = SHIFTS.find(x=>x.id===s.shift);
                  return (
                    <tr key={s.id} onClick={()=>onView(s)}>
                      <td><span className="id-chip">{s.id}</span></td>
                      <td>
                        <span className="route-pill" style={{background:ri2.bg,color:ri2.color}}>
                          {ri2.icon} {ri2.label}
                        </span>
                      </td>
                      <td style={{fontSize:12,color:"var(--txt2)"}}>{si?.label}</td>
                      <td style={{fontSize:13,fontWeight:500}}>{s.operatorName}</td>
                      <td style={{fontSize:12,fontFamily:"var(--mono)",color:"var(--txt2)"}}>{s.date}</td>
                      <td><span className={`badge b-${s.status}`}>{statusLabel(s.status)}</span></td>
                      <td style={{fontSize:11,color:"var(--txt3)",fontFamily:"var(--mono)"}}>{new Date(s.submittedAt).toLocaleDateString()}</td>
                      <td onClick={e=>e.stopPropagation()}>
                        <div className="flex gap6">
                          <button className="btn btn-xs btn-secondary" onClick={()=>onView(s)}>View</button>
                          {s.status==="rejected" && s.operatorId===user.id && (
                            <button className="btn btn-xs btn-warn" onClick={()=>onEdit(s)}>Correct</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {pages>1 && (
          <div className="pagination">
            <button className="pg-btn" onClick={()=>setPage(p=>p-1)} disabled={page===1}>‹</button>
            {Array.from({length:pages},(_,i)=>(
              <button key={i} className={`pg-btn ${page===i+1?"active":""}`} onClick={()=>setPage(i+1)}>{i+1}</button>
            ))}
            <button className="pg-btn" onClick={()=>setPage(p=>p+1)} disabled={page===pages}>›</button>
          </div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════════════════
const Dashboard = ({ user, onNewChecksheet, refreshKey }) => {
  const mySheets = user.role==="operator" ? CHECKSHEETS.filter(s=>s.operatorId===user.id) : CHECKSHEETS;
  const pendingApproval = CHECKSHEETS.filter(s => canApprove(user, s));

  const total    = mySheets.length;
  const approved = mySheets.filter(s=>s.status==="approved").length;
  const pending  = mySheets.filter(s=>s.status.startsWith("pending")).length;
  const rejected = mySheets.filter(s=>s.status==="rejected").length;
  const passRate = total ? Math.round((approved/total)*100) : 0;

  // Route distribution
  const routeCounts = ROUTES.map(r=>({
    ...r, count: mySheets.filter(s=>s.route===r.id).length
  }));
  const maxCount = Math.max(...routeCounts.map(r=>r.count), 1);

  // Recent
  const recent = mySheets.slice(0,8);

  const conic = total ? `conic-gradient(
    #166534 0% ${(approved/total)*100}%,
    #92400E ${(approved/total)*100}% ${((approved+pending)/total)*100}%,
    #991B1B ${((approved+pending)/total)*100}% 100%
  )` : "#E2E8F0";

  return (
    <div>
      {/* Pending approval banner for approvers */}
      {pendingApproval.length > 0 && (
        <div className="alert a-warn mb24" style={{display:"flex",alignItems:"center",gap:12}}>
          <span style={{fontSize:20}}>⏳</span>
          <div>
            <strong>{pendingApproval.length} checksheet{pendingApproval.length>1?"s":""} awaiting your approval</strong>
            <div style={{fontSize:12,marginTop:3}}>As {ROLE_LABELS[user.role]}, you have pending approval actions.</div>
          </div>
        </div>
      )}

      {/* My stats */}
      <div className="stat-grid">
        <div className="stat-card" style={{borderLeftColor:"var(--accent)"}}>
          <div className="stat-val" style={{color:"var(--accent)"}}>{total}</div>
          <div className="stat-lbl">{user.role==="operator"?"My Checksheets":"Total Checksheets"}</div>
        </div>
        <div className="stat-card" style={{borderLeftColor:"var(--green-bd)"}}>
          <div className="stat-val" style={{color:"var(--green)"}}>{approved}</div>
          <div className="stat-lbl">Approved</div>
          <div className="stat-delta" style={{color:"var(--green)"}}>{passRate}% approval rate</div>
        </div>
        <div className="stat-card" style={{borderLeftColor:"var(--yellow-bd)"}}>
          <div className="stat-val" style={{color:"var(--yellow)"}}>{pending}</div>
          <div className="stat-lbl">Pending Approval</div>
        </div>
        <div className="stat-card" style={{borderLeftColor:"var(--red-bd)"}}>
          <div className="stat-val" style={{color:"var(--red)"}}>{rejected}</div>
          <div className="stat-lbl">Rejected / Needs Correction</div>
        </div>
      </div>

      <div className="grid2" style={{gap:18,marginBottom:20}}>
        {/* Route bar */}
        <div className="card">
          <div className="card-hd"><span className="card-title">Checksheets by Route</span></div>
          <div className="card-body">
            {routeCounts.map(r=>(
              <div key={r.id} className="flex items-center gap10 mb12">
                <span style={{fontSize:16,width:24,textAlign:"center"}}>{r.icon}</span>
                <div style={{width:80,fontSize:12.5,fontWeight:600}}>{r.label}</div>
                <div style={{flex:1,height:10,background:"var(--bg4)",borderRadius:5,overflow:"hidden"}}>
                  <div style={{width:`${(r.count/maxCount)*100}%`,height:"100%",background:r.color,borderRadius:5,transition:"width .4s"}} />
                </div>
                <span style={{fontFamily:"var(--mono)",fontSize:13,fontWeight:700,color:r.color,width:24,textAlign:"right"}}>{r.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Verdict donut */}
        <div className="card">
          <div className="card-hd"><span className="card-title">Status Distribution</span></div>
          <div className="card-body flex items-center gap20">
            <div style={{position:"relative",width:100,height:100,flexShrink:0}}>
              <div style={{width:100,height:100,borderRadius:"50%",background:conic}} />
              <div style={{position:"absolute",inset:16,borderRadius:"50%",background:"#fff"}} />
              <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"var(--mono)",fontSize:15,fontWeight:800}}>{passRate}%</div>
            </div>
            <div style={{flex:1}}>
              {[{l:"Approved",v:approved,c:"var(--green)"},{l:"Pending",v:pending,c:"var(--yellow)"},{l:"Rejected",v:rejected,c:"var(--red)"}].map(item=>(
                <div key={item.l} className="flex items-center gap10 mb8">
                  <div style={{width:10,height:10,borderRadius:"50%",background:item.c,flexShrink:0}} />
                  <span style={{fontSize:12.5,flex:1}}>{item.l}</span>
                  <span style={{fontFamily:"var(--mono)",fontWeight:700,color:item.c}}>{item.v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Pending approvals list for approvers */}
      {pendingApproval.length > 0 && (
        <div className="card mb20">
          <div className="card-hd">
            <span style={{fontSize:16}}>⏳</span>
            <span className="card-title">Awaiting Your Approval ({pendingApproval.length})</span>
          </div>
          <div className="tbl-wrap">
            <table>
              <thead><tr>
                <th>Checksheet ID</th><th>Route</th><th>Operator</th><th>Shift</th><th>Date</th><th>Status</th>
              </tr></thead>
              <tbody>
                {pendingApproval.slice(0,5).map(s=>{
                  const ri2=routeInfo(s.route); const si=SHIFTS.find(x=>x.id===s.shift);
                  return (
                    <tr key={s.id}>
                      <td><span className="id-chip">{s.id}</span></td>
                      <td><span className="route-pill" style={{background:ri2.bg,color:ri2.color}}>{ri2.icon} {ri2.label}</span></td>
                      <td style={{fontSize:13,fontWeight:500}}>{s.operatorName}</td>
                      <td style={{fontSize:12,color:"var(--txt2)"}}>{si?.label}</td>
                      <td style={{fontSize:12,fontFamily:"var(--mono)",color:"var(--txt2)"}}>{s.date}</td>
                      <td><span className={`badge b-${s.status}`}>{statusLabel(s.status)}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent checksheets */}
      <div className="card">
        <div className="card-hd">
          <span className="card-title">Recent Checksheets</span>
          {user.role==="operator" && <button className="btn btn-primary btn-sm" style={{marginLeft:"auto"}} onClick={onNewChecksheet}>+ New Checksheet</button>}
        </div>
        {recent.length===0 ? (
          <Empty icon="📋" title="No checksheets yet" sub="Submit your first shift checksheet"
            cta={user.role==="operator"&&<button className="btn btn-primary" onClick={onNewChecksheet}>+ Submit Checksheet</button>}
          />
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead><tr>
                <th>ID</th><th>Route</th><th>Operator</th><th>Date</th><th>Status</th>
              </tr></thead>
              <tbody>
                {recent.map(s=>{
                  const ri2=routeInfo(s.route);
                  return (
                    <tr key={s.id}>
                      <td><span className="id-chip">{s.id}</span></td>
                      <td><span className="route-pill" style={{background:ri2.bg,color:ri2.color}}>{ri2.icon} {ri2.label}</span></td>
                      <td style={{fontSize:13}}>{s.operatorName}</td>
                      <td style={{fontSize:12,fontFamily:"var(--mono)",color:"var(--txt2)"}}>{s.date}</td>
                      <td><span className={`badge b-${s.status}`}>{statusLabel(s.status)}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════
const NAV_ITEMS = [
  { id:"dashboard", icon:"📊", label:"Dashboard", roles:["operator","leader","spv","manager","admin"] },
  { id:"new",       icon:"➕", label:"New Checksheet", roles:["operator"] },
  { id:"records",   icon:"📋", label:"All Checksheets", roles:["operator","leader","spv","manager","admin"] },
  { id:"pending",   icon:"⏳", label:"Pending Approval", roles:["leader","spv","manager"] },
];

export default function App() {
  const [user, setUser]         = useState(null);
  const [page, setPage]         = useState("dashboard");
  const [viewing, setViewing]   = useState(null);
  const [editing, setEditing]   = useState(null);
  const [refreshKey, setRefresh]= useState(0);
  const { toasts, push, remove }= useToasts();

  const refresh = () => setRefresh(k=>k+1);

  const pendingCount = user ? CHECKSHEETS.filter(s=>canApprove(user,s)).length : 0;
  const rejectedCount = user?.role==="operator" ? CHECKSHEETS.filter(s=>s.operatorId===user.id&&s.status==="rejected").length : 0;

  const navItems = NAV_ITEMS.filter(n => user && n.roles.includes(user.role));

  const pageTitle = {
    dashboard:"Dashboard", new:"New Checksheet", records:"Checksheet Records", pending:"Pending Approvals"
  };

  if (!user) return (
    <>
      <style>{CSS}</style>
      <AuthPage onAuth={u=>{setUser(u);setPage("dashboard");}} />
    </>
  );

  return (
    <>
      <style>{CSS}</style>
      <div className="shell">

        {/* Sidebar */}
        <div className="sidebar">
          <div className="sb-logo">
            <div className="sb-logo-icon">📋</div>
            <div className="sb-logo-text">CHECKSHEET<br/>LOGBOOK SYS</div>
          </div>
          <div className="sb-user-section">
            <div className="sb-user-card">
              <div className="sb-avatar" style={{background:ROLE_COLORS[user.role]||"var(--accent)"}}>{user.avatar}</div>
              <div style={{minWidth:0}}>
                <div className="sb-uname">{user.name}</div>
                <div className="sb-urole">{ROLE_LABELS[user.role]}{user.role==="operator"?` • ${routeInfo(user.route)?.label}`:""}</div>
              </div>
            </div>
          </div>
          <div className="sb-nav">
            <div className="sb-section-label">Navigation</div>
            {navItems.map(n=>(
              <div key={n.id} className={`sb-item ${page===n.id?"active":""}`} onClick={()=>{setPage(n.id);setEditing(null);}}>
                <span className="sb-item-icon">{n.icon}</span>
                {n.label}
                {n.id==="pending" && pendingCount>0 && <span className="sb-item-badge">{pendingCount}</span>}
                {n.id==="new" && rejectedCount>0 && <span className="sb-item-badge" style={{background:"var(--red)"}}>{rejectedCount}</span>}
              </div>
            ))}
            <div className="sb-section-label" style={{marginTop:16}}>Process Routes</div>
            {ROUTES.map(r=>(
              <div key={r.id} style={{padding:"6px 20px",display:"flex",alignItems:"center",gap:9,fontSize:12.5,color:"rgba(255,255,255,.45)"}}>
                <span>{r.icon}</span><span>{r.label}</span>
              </div>
            ))}
          </div>
          <div className="sb-footer">
            <button className="sb-logout-btn" onClick={()=>{setUser(null);setPage("dashboard");}}>
              <span>⏻</span> Sign Out
            </button>
          </div>
        </div>

        {/* Main */}
        <div className="content">
          <div className="topbar">
            <div>
              <div className="topbar-title">{editing?"Correct Checksheet":pageTitle[page]}</div>
              <div className="topbar-sub">
                {user.role==="operator"
                  ? `${routeInfo(user.route)?.label} • ${user.name}`
                  : `${ROLE_LABELS[user.role]} — all routes`}
              </div>
            </div>
            <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
              {pendingCount>0 && (
                <div style={{background:"var(--yellow-bg)",border:"1px solid var(--yellow-bd)",borderRadius:"var(--r)",padding:"6px 12px",fontSize:12,fontWeight:600,color:"var(--yellow)"}}>
                  ⏳ {pendingCount} pending
                </div>
              )}
              {rejectedCount>0 && user.role==="operator" && (
                <div style={{background:"var(--red-bg)",border:"1px solid var(--red-bd)",borderRadius:"var(--r)",padding:"6px 12px",fontSize:12,fontWeight:600,color:"var(--red)"}}>
                  ❌ {rejectedCount} to correct
                </div>
              )}
              {/* User chip */}
              <div style={{display:"flex",alignItems:"center",gap:8,background:"var(--bg3)",border:"1.5px solid var(--border2)",borderRadius:"var(--r)",padding:"5px 12px"}}>
                <div style={{
                  width:26,height:26,borderRadius:"50%",
                  background:ROLE_COLORS[user.role]||"var(--accent)",
                  display:"flex",alignItems:"center",justifyContent:"center",
                  fontSize:10,fontWeight:700,fontFamily:"var(--mono)",color:"#fff",flexShrink:0
                }}>{user.avatar}</div>
                <div style={{lineHeight:1.25}}>
                  <div style={{fontSize:12,fontWeight:700}}>{user.name}</div>
                  <div style={{fontSize:10,color:"var(--txt2)",fontFamily:"var(--mono)"}}>{ROLE_LABELS[user.role]}</div>
                </div>
              </div>
              {/* ── LOGOUT BUTTON — always visible in topbar ── */}
              <button
                onClick={()=>{
                  setUser(null);
                  setPage("dashboard");
                  setEditing(null);
                  setViewing(null);
                }}
                style={{
                  display:"flex",alignItems:"center",gap:6,
                  padding:"8px 14px",borderRadius:"var(--r)",
                  background:"var(--red-bg)",
                  border:"1.5px solid var(--red-bd)",
                  color:"var(--red)",
                  fontWeight:700,fontSize:13,
                  cursor:"pointer",
                  fontFamily:"var(--sans)",
                  transition:"background .15s",
                  whiteSpace:"nowrap",
                }}
                onMouseEnter={e=>e.currentTarget.style.background="#FECACA"}
                onMouseLeave={e=>e.currentTarget.style.background="var(--red-bg)"}
                title="Sign out"
              >
                ⏻ Sign Out
              </button>
            </div>
          </div>

          <div className="page-body">
            {page==="dashboard" && !editing && (
              <Dashboard user={user} onNewChecksheet={()=>setPage("new")} refreshKey={refreshKey} />
            )}
            {(page==="new" || editing) && (
              <ChecksheetForm
                user={user}
                editingSheet={editing}
                onSubmit={()=>{setEditing(null);setPage("records");refresh();}}
                onCancel={()=>{setEditing(null);setPage(editing?"records":"dashboard");}}
                toast={push}
              />
            )}
            {page==="records" && !editing && (
              <ChecksheetsTable
                user={user}
                onView={s=>setViewing(s)}
                onEdit={s=>{setEditing(s);}}
                onNew={()=>setPage("new")}
                refreshKey={refreshKey}
                toast={push}
              />
            )}
            {page==="pending" && !editing && (
              <div>
                <div className="alert a-info mb20">
                  As <strong>{ROLE_LABELS[user.role]}</strong>, the checksheets below are awaiting your review and approval. Clicking any row opens the full checksheet for you to approve or reject.
                </div>
                <ChecksheetsTable
                  user={user}
                  onView={s=>setViewing(s)}
                  onEdit={()=>{}}
                  onNew={()=>{}}
                  refreshKey={refreshKey}
                  toast={push}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Approval modal */}
      {viewing && (
        <ApprovalModal
          sheet={viewing}
          user={user}
          onClose={()=>setViewing(null)}
          onAction={()=>{refresh();setViewing(null);}}
          toast={push}
        />
      )}

      <ToastStack toasts={toasts} remove={remove} />
    </>
  );
}
