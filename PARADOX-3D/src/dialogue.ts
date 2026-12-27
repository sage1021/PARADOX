export interface DialogueLine {
  speaker: string;
  text: string;
}

export interface Dialogue {
  id: string;
  lines: DialogueLine[];
}

export const NPC_DIALOGUE: Record<string, Dialogue> = {
  Pell: { id: 'pell', lines: [
    { speaker: 'Pell', text: 'Water for the cook fire. Then firewood. Then water again.' },
    { speaker: 'Pell', text: 'The well never runs dry. I do not ask why.' },
  ]},
  'Nessa Vale': { id: 'nessa', lines: [
    { speaker: 'Nessa Vale', text: 'Thread, salt, lamp oil. The Reach takes all three.' },
    { speaker: 'Nessa Vale', text: 'I trade what I can carry. Nothing more.' },
  ]},
  'Brann Ost': { id: 'brann', lines: [
    { speaker: 'Brann Ost', text: 'The anvil came with the well. Both still work.' },
    { speaker: 'Brann Ost', text: 'Bring me metal and I will shape it. For a price.' },
  ]},
  'Ilsa Renn': { id: 'ilsa', lines: [
    { speaker: 'Ilsa Renn', text: 'Saltwort brews clean water. Most folk drink it bitter.' },
    { speaker: 'Ilsa Renn', text: 'The herbs grow where the sand is dark.' },
  ]},
  Sada: { id: 'sada', lines: [
    { speaker: 'Sada', text: 'Two lamps stay lit. The rest of the Reach stays dark.' },
    { speaker: 'Sada', text: 'I light them at dusk. I put them out at dawn.' },
  ]},
  Jun: { id: 'jun', lines: [
    { speaker: 'Jun', text: 'I counted every stone from the well to the water. Twice.' },
    { speaker: 'Jun', text: 'The Warden does not like being counted.' },
  ]},
  Mirel: { id: 'mirel', lines: [{ speaker: 'Mirel', text: 'I sweep the leaves off the roots. They grow back by morning.' }]},
  Tobin: { id: 'tobin', lines: [{ speaker: 'Tobin', text: 'I keep the path clear to the archive door. Mind the roots.' }]},
  Sella: { id: 'sella', lines: [{ speaker: 'Sella', text: 'Moss makes a clean bandage. The forest gives, if you ask properly.' }]},
  Doran: { id: 'doran', lines: [{ speaker: 'Doran', text: 'I watch the crack for falling rock. It usually stays put.' }]},
  Pria: { id: 'pria', lines: [{ speaker: 'Pria', text: 'The fire is lit before the wind picks up. Eat before you climb.' }]},
  Kess: { id: 'kess', lines: [{ speaker: 'Kess', text: 'The mesa path is loose stone. Go slow, take a rope.' }]},
  Nami: { id: 'nami', lines: [{ speaker: 'Nami', text: 'The glass on the shore is sharp. Walk on the wet sand.' }]},
  Ferrin: { id: 'ferrin', lines: [{ speaker: 'Ferrin', text: 'The nets tear on the wreck. I mend them before they tear again.' }]},
  Ola: { id: 'ola', lines: [{ speaker: 'Ola', text: 'I counted fifty shells. The tide only brought forty-eight.' }]},
  Odette: { id: 'odette', lines: [{ speaker: 'Odette', text: 'Every record has a shelf. Every shelf has a quiet corner.' }]},
  Wells: { id: 'wells', lines: [{ speaker: 'Wells', text: 'I keep the quarter lamps clean. Paper burns faster than you think.' }]},
  Tamsin: { id: 'tamsin', lines: [{ speaker: 'Tamsin', text: 'I copy the old lists. Slow work, but the paper lasts.' }]},
};

export function dialogueFor(npcName: string): Dialogue | null {
  return NPC_DIALOGUE[npcName] ?? null;
}
