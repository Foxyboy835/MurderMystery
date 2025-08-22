// generateCase(design): builds a solvable skeleton case based on cast & locations
// design = { title, people[{id,name,pronouns,role}], locations[{id,name,subareas[]}], constraints, seed }
export function generateCase(design) {
  const rand = seeded(design.seed || 'SEED');
  const people = design.people.map(p => ({...p}));
  const banned = new Set((design.constraints?.cannot_be_killer) || []);
  const killer = pick(people.filter(p => !banned.has(p.id)), rand);

  // pick 3 locations and a subarea for at least two clues
  const locations = design.locations.length ? design.locations : autoLocations(design.title);
  const L = pickMany(locations, Math.min(3, locations.length), rand);
  const sub = (loc) => loc.subareas && loc.subareas.length ? pick(loc.subareas, rand) : loc.name;

  const method = pick(["box cutter","candlestick","poisoned punch","loose railing","rope"], rand);
  const motive = pick(["jealousy","covering theft","revenge","blackmail","inheritance"], rand);

  // core proof clues
  const c1 = { id: "c_watch_time_mismatch", text: "Broken watch stopped at 11:02 pm.", requires: [], unlocks: ["scene:"+L[0].id] };
  const c2 = { id: "c_door_log", text: `${L[2]?L[2].name:"Basement"} door log shows ${killer.name} at 11:02.`, requires: ["scene:"+L[0].id], unlocks: ["q:"+killer.id+"_alibi_11pm"] };
  const c3 = { id: "c_receipt_void", text: `Voided purchase tied to ${killer.name} (${method}).`, requires: ["q:front_office_logs"], unlocks: [] };
  const rh = { id: "rh_mask", text: `Discarded mask in ${sub(L[1])} (unrelated).`, requires: [], unlocks: [], is_red_herring:true };

  const scenes = [
    { id: "scene:"+L[0].id, unlocks: ["c_door_log"] }
  ];

  const questions = [
    { id: "q:front_office_logs", text: "Request front-office logs." },
    { id: "q:"+killer.id+"_alibi_11pm", text: `Ask ${killer.name} about 10:45–11:15.` }
  ];

  const alibis = people.map(p => ({
    suspect: p.id,
    text: p.id===killer.id ? "I never left the dance floor." : "I was helping with snacks."
  }));

  return {
    title: design.title || "Untitled Case",
    people, locations,
    solution: { killer: killer.id, method, motive },
    proof: [c1.id, c2.id, c3.id],
    clues: [c1,c2,c3,rh],
    scenes, questions, alibis,
    tone: design.tone || "procedural"
  };
}

function autoLocations(title) {
  // simple fallback if user didn't enter any
  return [
    { id:"dance-floor", name:"Dance Floor", subareas:["DJ Booth","Costume Stage","Fog Machine Corner"] },
    { id:"punch-table", name:"Punch Bowl Table", subareas:["Drink Glasses","Pumpkin Snacks","Candy Bowl"] },
    { id:"basement", name:"Haunted Basement", subareas:["Coffin Prop","Spiderweb Hallway","Hidden Closet"] }
  ];
}

function pick(arr, rand){ return arr[Math.floor(rand()*arr.length)] }
function pickMany(arr, n, rand){ const a=[...arr]; const out=[]; while(a.length && out.length<n){ out.push(a.splice(Math.floor(rand()*a.length),1)[0]); } return out; }

// Tiny seeded RNG so seeds produce same case
function seeded(seed) {
  let h = 2166136261 >>> 0;
  for (let i=0;i<seed.length;i++){ h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return function() {
    // xorshift*
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    return ((h>>>0) / 4294967295);
  };
}
