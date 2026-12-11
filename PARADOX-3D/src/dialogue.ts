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
};

export function dialogueFor(npcName: string): Dialogue | null {
  return NPC_DIALOGUE[npcName] ?? null;
}
