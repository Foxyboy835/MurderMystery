import { generateCase } from './generator.js';
import { createEngine } from './engine.js';
import { guardPlayerQuestion, guardAiReply, partnerRefusal, partnerVoices } from './safety.js';
import { narrate } from './narrator.js';

// -------------- DOM helpers
const $ = (id) => document.getElementById(id);
const logEl = $("log");

function appendLog(who, text) {
  const line = document.createElement("div");
  line.className = who;
  line.textContent = text;
  logEl.appendChild(line);
  logEl.scrollTop = logEl.scrollHeight;
}

function setKPIs(engine) {
  $("kpi-turn").textContent = engine.meta.turn;
  $("kpi-visible").textContent = engine.meta.visibleCount;
  $("kpi-locked").textContent = engine.meta.lockedCount;
}

function renderClues(engine) {
  const list = $("clue-list"); list.innerHTML = "";
  engine.visibleClues().forEach(c => {
    const d = document.createElement("div");
    d.textContent = `${c.id}: ${c.text}`;
    list.appendChild(d);
  });
}

function renderPeople(design) {
  const list = $("people-list"); list.innerHTML = "";
  design.people.forEach(p => {
    const d = document.createElement("div");
    d.textContent = `${p.id} — ${p.name} (${p.pronouns}${p.role? ", " + p.role : ""})`;
    list.appendChild(d);
  });
}

function logTips(design) {
  appendLog("system", `Case generated: ${design.title}. You are the detective.`);
  appendLog("system", `Try actions like: interview <suspectId>, search "Haunted Basement", examine c_watch_time_mismatch, ask Where were you at 11?`);
}

// -------------- Cast & Locations UI
const castList = $("cast-list");
const locList = $("loc-list");
const castState = [];
const locState = [];

function addCastRow(person={id:"", name:"", pronouns:"they/them", role:""}) {
  const row = document.createElement("div");
  row.className = "card";
  row.innerHTML = `
    <div class="two">
      <div><label>Name</label><input class="name" value="${person.name}"></div>
      <div><label>Pronouns</label>
        <select class="pronouns">
          <option ${person.pronouns==="he/him"?"selected":""}>he/him</option>
          <option ${person.pronouns==="she/her"?"selected":""}>she/her</option>
          <option ${(!person.pronouns || person.pronouns==="they/them")?"selected":""}>they/them</option>
        </select>
      </div>
    </div>
    <div class="two" style="margin-top:6px;">
      <div><label>Role (optional)</label><input class="role" value="${person.role||""}"></div>
      <div><label>Id (auto)</label><input class="pid" value="${person.id}" placeholder="auto from name"></div>
    </div>
  `;
  castList.appendChild(row);
}

function addLocRow(location={id:"", name:"New Location", subareas:["Sub-area A","Sub-area B"]}) {
  const box = document.createElement("div");
  box.className = "card";
  const sub = location.subareas.map(s=>`<div class="subarea"><span class="chip">${s}</span></div>`).join("");
  box.innerHTML = `
    <div class="two">
      <div><label>Name</label><input class="lname" value="${location.name}"></div>
      <div><label>Id</label><input class="lid" value="${location.id}" placeholder="auto"></div>
    </div>
    <h3>Sub‑areas</h3>
    <div class="subs">${sub}</div>
    <div class="add-row"><button class="ghost add-sub">+ Add Sub‑area</button></div>
  `;
  box.querySelector(".add-sub").onclick = () => {
    const label = prompt("Sub‑area name?", "New Corner");
    if (!label) return;
    const pill = document.createElement("div");
    pill.className = "subarea";
    pill.innerHTML = `<span class="chip">${label}</span>`;
    box.querySelector(".subs").appendChild(pill);
  };
  locList.appendChild(box);
}

// seed example rows
addCastRow({id:"jess", name:"Jess", pronouns:"she/her", role:"Host"});
addCastRow({id:"mark", name:"Mark", pronouns:"he/him", role:"DJ"});
addCastRow({id:"alex", name:"Alex", pronouns:"they/them", role:"Caterer"});
addLocRow({id:"dance-floor", name:"Dance Floor", subareas:["DJ Booth","Costume Stage","Fog Machine Corner"]});
addLocRow({id:"punch-table", name:"Punch Bowl Table", subareas:["Drink Glasses","Pumpkin Snacks","Candy Bowl"]});
addLocRow({id:"basement", name:"Haunted Basement", subareas:["Coffin Prop","Spiderweb Hallway","Hidden Closet"]});

$("btn-add-cast").onclick = () => addCastRow();
$("btn-add-loc").onclick = () => addLocRow();

function collectDesign() {
  const people = Array.from(castList.querySelectorAll(".card")).map(card => {
    const name = card.querySelector(".name").value.trim();
    const pronouns = card.querySelector(".pronouns").value;
    const role = card.querySelector(".role").value.trim();
    let id = card.querySelector(".pid").value.trim();
    if (!id) id = name.toLowerCase().replace(/[^a-z0-9]+/g,"").slice(0,18);
    return { id, name, pronouns, role };
  }).filter(p => p.name);
  const locations = Array.from(locList.querySelectorAll(".card")).map(box => {
    const name = box.querySelector(".lname").value.trim();
    let id = box.querySelector(".lid").value.trim();
    if (!id) id = name.toLowerCase().replace(/[^a-z0-9]+/g,"").slice(0,22);
    const subareas = Array.from(box.querySelectorAll(".subs .chip")).map(x=>x.textContent.trim());
    return { id, name, subareas };
  }).filter(l => l.name);
  const title = `Murder at the ${$("theme").value}`;
  const constraints = { difficulty: $("difficulty").value, cannot_be_killer: [] };
  return { title, people, locations, constraints, tone:"procedural", partner: $("partner").value, seed: $("seed").value };
}

// -------------- Main game loop
let engine = null;
let design = null;

$("btn-start").onclick = () => {
  design = collectDesign();
  const mystery = generateCase(design);
  engine = createEngine(mystery);
  $("log").innerHTML = "";
  logTips(design);
  renderClues(engine);
  renderPeople(design);
  setKPIs(engine);
};

$("btn-reset").onclick = () => {
  engine = null;
  $("log").innerHTML = "";
  appendLog("system", "Reset. Configure the case, then press Start Case.");
  $("clue-list").innerHTML = "";
  $("people-list").innerHTML = "";
  setKPIs({ meta: { turn: 1, visibleCount: 0, lockedCount: 0 }, visibleClues: ()=>[] });
};

$("btn-do").onclick = async () => {
  if (!engine) { appendLog("system","Start a case first."); return; }
  const kind = $("action").value;
  const raw = $("target").value.trim();
  if (!raw) { appendLog("system","Type a target or question."); return; }

  if (kind === "ask") {
    // guardrails
    const gate = guardPlayerQuestion(raw);
    if (!gate.ok) {
      appendLog("partner", partnerRefusal(design?.partner || "Morales"));
      $("target").value = "";
      return;
    }
    // call simple in-browser narrator (rule-based, no API)
    const response = await narrate({
      question: raw,
      suspectId: null, // freeform; narrator will infer if a name is in the text
      visibleFacts: engine.visibleFacts(),
      partner: design?.partner || "Morales"
    });
    const check = guardAiReply(response.narration);
    appendLog("you", raw);
    appendLog(check.ok ? "npc" : "partner", check.ok ? response.narration : partnerRefusal(design?.partner || "Morales"));
    engine.applySignals(response.signals || []);
  } else {
    const out = engine.do(kind, raw);
    if (out && out.narration) appendLog(out.who || "system", out.narration);
  }

  setKPIs(engine);
  renderClues(engine);
  $("target").value = "";
};
