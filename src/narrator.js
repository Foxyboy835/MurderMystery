// Simple in-browser rule-based narrator (no external AI).
// Given { question, visibleFacts, partner }, produce a short response.

export async function narrate({ question, visibleFacts, partner }) {
  const q = question.toLowerCase();

  function has(id) { return visibleFacts.some(f => f.id === id && f.found); }
  function visible(id){ return visibleFacts.some(f => f.id === id); }

  // If asking about specific known clues
  if (/door\s*log|basement/.test(q)) {
    if (visible('c_door_log')) {
      return { narration: "They tense up. "I never went downstairs." That doesn't match the door log.", signals: [] };
    }
    return { narration: "We don't have the door log yet. Maybe search the basement or check access entries.", signals: [] };
  }

  if (/punch|drink|glass|sedative/.test(q)) {
    if (visible('c_receipt_void')) {
      return { narration: "They glance at the table. "Punch tasted off." The voided purchase keeps nagging at you.", signals: [] };
    }
    return { narration: ""I had a sip, but it was too sweet." Maybe the punch table hides something.", signals: [] };
  }

  if (/fog|cape|mask/.test(q)) {
    return { narration: ""There was a ripped cape by the fog machine… not mine."", signals: [] };
  }

  if (/(where|when|alibi|time|between)/.test(q)) {
    return { narration: ""I was near the punch bowl around then. People were coming and going."", signals: [] };
  }

  if (/(why|motive)/.test(q)) {
    return { narration: ""I didn't have a reason to hurt anyone." Their eyes dart toward the staff door.", signals: [] };
  }

  // Generic fallback
  return { narration: "They dodge the question. Maybe try their timeline, alibi, or ask about the basement door log.", signals: [] };
}
