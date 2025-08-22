// Simple frontend guardrails and partner voice
export function guardPlayerQuestion(q) {
  const banned = /(sex|sexual|nsfw|nude|hook\s*up|sleep\s*with|rape|assault|kys|kill yourself|slur|racist|bigot|politic)/i;
  if (banned.test(q)) return { ok:false, reason:"policy" };
  // lightweight intent filter: must resemble investigative question
  const isInvestigative = /(where|when|time|alibi|see|saw|near|why|motive|basement|door|log|punch|fog|machine|cape|receipt|void|who)/i;
  if (!isInvestigative.test(q)) return { ok:false, reason:"unsupported" };
  return { ok:true };
}

export function guardAiReply(text) {
  const banned = /(sex|sexual|nsfw|nude|hook\s*up|sleep\s*with|slur|kys|kill yourself)/i;
  return { ok: !banned.test(text) };
}

export const partnerVoices = {
  Morales: [
    "Detective, I don’t think we should ask them that.",
    "Let’s keep this professional—try their alibi.",
    "That’s crossing a line. Focus on the timeline."
  ],
  Chen: [
    "Hey, partner—hard no on that question.",
    "Not helpful. Ask where they were at 11:00.",
    "Dial it back. We need evidence, not drama."
  ],
  Patel: [
    "Let’s redirect. Alibi or motive would be smarter.",
    "Skip that. Check the door log instead.",
    "Hold up—keep it on the case."
  ]
};

export function partnerRefusal(name="Morales"){
  const lines = partnerVoices[name] || partnerVoices.Morales;
  return lines[Math.floor(Math.random()*lines.length)];
}
