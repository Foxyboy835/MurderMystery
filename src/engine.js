// createEngine(mystery): core state machine & actions
export function createEngine(mys) {
  const visible = new Set();
  const unlocked = new Set();
  const found = new Set(); // examined clues
  let turn = 1;

  // make first clue visible
  reveal("c_watch_time_mismatch");

  function reveal(id) { unlocked.add(id); visible.add(id); }
  function isVisible(id) {
    if (visible.has(id)) return true;
    const obj = findObj(id);
    if (!obj || !obj.requires) return false;
    return obj.requires.every(r => found.has(r) || unlocked.has(r));
  }
  function findObj(id){ return mys.clues.find(c=>c.id===id) || mys.scenes.find(s=>s.id===id) || mys.questions.find(q=>q.id===id); }

  function discover(id) {
    const c = mys.clues.find(c=>c.id===id);
    if (!c) return `No clue '${id}' exists.`;
    if (!isVisible(id)) return `You haven't unlocked '${id}' yet.`;
    found.add(id);
    (c.unlocks||[]).forEach(reveal);
    return `You examine ${id}: ${c.text}`;
  }

  function doInterview(target) {
    const p = mys.people.find(s=>s.id===target);
    if (!p) return { who:"system", narration:`No suspect '${target}'.` };
    const alibi = mys.alibis.find(a=>a.suspect===p.id)?.text || "No comment.";
    if (p.id===mys.solution.killer && isVisible(`q:${p.id}_alibi_11pm`)) {
      reveal("c_receipt_void");
    }
    return { who:"npc", narration:`You interview ${p.name}. Alibi: "${alibi}"` };
  }

  function doSearch(loc) {
    const L = mys.locations;
    const match = L.find(l => l.id===loc || l.name.toLowerCase()===loc.toLowerCase() || (l.subareas||[]).some(sa=>sa.toLowerCase()===loc.toLowerCase()));
    if (match) {
      reveal("scene:"+match.id);
      return { who:"system", narration:`You search ${loc}. You note access entries and disturbances.` };
    }
    if (loc.toLowerCase().includes("cooler") || loc.toLowerCase().includes("basement")) {
      reveal("scene:"+ (L[2]?L[2].id:L[0].id));
      return { who:"system", narration:`You search ${loc}. You notice door access entries.` };
    }
    return { who:"system", narration:`You search ${loc}. Nothing stands out.` };
  }

  function doExamine(id) {
    return { who:"system", narration: discover(id) };
  }

  function doAccuse(id) {
    turn++;
    const ok = id === mys.solution.killer;
    const haveProof = mys.proof.every(c => found.has(c));
    if (ok && haveProof) return { who:"system", narration:`You accuse ${id}. The proof is airtight. Case closed.` };
    if (ok && !haveProof) return { who:"system", narration:`You accuse ${id}, but you're missing proof: ${mys.proof.filter(c=>!found.has(c)).join(", ")}.` };
    return { who:"system", narration:`${id} isn’t the killer. Keep digging.` };
  }

  function doAction(kind, target) {
    turn++;
    if (kind==="interview") return doInterview(target);
    if (kind==="search") return doSearch(target);
    if (kind==="examine") return doExamine(target);
    if (kind==="accuse") return doAccuse(target);
    return { who:"system", narration:"Unknown action." };
  }

  function visibleFacts() {
    // Return a compact list for narrator
    const facts = [];
    mys.clues.forEach(c => { if (isVisible(c.id)) facts.push({type:"clue", id:c.id, text:c.text, found: found.has(c.id)}); });
    return facts;
  }

  return {
    do: doAction,
    applySignals(signals){ /* reserved for narrator -> engine hooks */ },
    visibleClues: () => mys.clues.filter(c => isVisible(c.id) && !c.is_red_herring),
    visibleFacts,
    meta: {
      get turn(){ return turn; },
      get visibleCount(){ return [...mys.clues].filter(c=>isVisible(c.id)).length; },
      get lockedCount(){ return mys.clues.length - [...mys.clues].filter(c=>isVisible(c.id)).length; }
    }
  };
}
