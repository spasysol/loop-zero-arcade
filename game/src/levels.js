// LOOP//ZERO — the 12 levels. Each level teaches or tests ONE clear idea.
// Grid legend:
//   # wall   . floor   P player spawn   E exit
//   S toggle switch (step on once, its door stays open)
//   s pressure plate (door open only while someone stands on it)
//   D door wired to a toggle switch   d door wired to a pressure plate
//   K key   k key door (opens when the active player holds the key)
//   H hazard spikes (deadly)   L laser beam (deadly while lit, cycles)
//   G timed gate (solid while closed, cycles open/closed)
//   N sentinel spawn   U hunter spawn   T time eater spawn
// Doors and plates link in scan order: first S with first D, first s with first d.

export const LEVELS = [
  {
    name: 'FIRST LOOP',
    idea: 'Move, flip a switch, reach the exit.',
    hint: 'WASD / arrows to move. Step on the yellow switch to open the door, then reach the green EXIT.',
    loopSeconds: 20,
    grid: [
      '################',
      '#P.............#',
      '#..............#',
      '#....S.........#',
      '#..............#',
      '####D###########',
      '#..............#',
      '#..........E...#',
      '#..............#',
      '#..............#',
      '#..............#',
      '################',
    ],
  },
  {
    name: 'TWO DOORS',
    idea: 'Two switches, two doors, one path.',
    hint: 'Every switch opens one door. Flip both, in order.',
    loopSeconds: 20,
    grid: [
      '################',
      '#P.............#',
      '#....S.........#',
      '#..............#',
      '####D###########',
      '#..............#',
      '#........S.....#',
      '#..............#',
      '########D#######',
      '#..............#',
      '#..........E...#',
      '################',
    ],
  },
  {
    name: 'HOLD IT',
    idea: 'A pressure plate only works while you stand on it.',
    hint: 'Stand on the orange plate — the door opens. Step off and dash through before it shuts!',
    loopSeconds: 20,
    grid: [
      '################',
      '#P.............#',
      '#..............#',
      '#..............#',
      '#....s.........#',
      '#####d##########',
      '#..............#',
      '#..........E...#',
      '#..............#',
      '#..............#',
      '#..............#',
      '################',
    ],
  },
  {
    name: 'TWO LOOPS',
    idea: 'Your ghost holds the plate so you can walk through.',
    hint: 'Loop 1: stand on the plate until time runs out. Loop 2: your ghost holds it — walk through the door!',
    loopSeconds: 20,
    grid: [
      '################',
      '#P....#........#',
      '#.....#........#',
      '#..s..#........#',
      '#.....#........#',
      '#.....#........#',
      '#.....#........#',
      '#.....d........#',
      '#.....#....E...#',
      '#.....#........#',
      '#.....#........#',
      '################',
    ],
  },
  {
    name: 'SPIKE WEAVE',
    idea: 'Hazards punish a careless line.',
    hint: 'Red spikes kill on touch. Weave through the gaps — slow is smooth, smooth is fast.',
    loopSeconds: 20,
    grid: [
      '################',
      '#P.............#',
      '#..............#',
      '#..HHHHHH......#',
      '#..............#',
      '#......HHHHHH..#',
      '#..............#',
      '#..HHHHHH......#',
      '#..............#',
      '#..........E...#',
      '#..............#',
      '################',
    ],
  },
  {
    name: 'SENTINEL',
    idea: 'A patrolling enemy guards the only gap.',
    hint: 'The orange SENTINEL patrols the corridor. Cross the gap when it walks away — touch means death.',
    loopSeconds: 20,
    grid: [
      '################',
      '#P.............#',
      '#..............#',
      '#..N...........#',
      '#..............#',
      '######..########',
      '#..............#',
      '#..............#',
      '#..............#',
      '#..........E...#',
      '#..............#',
      '################',
    ],
    sentinels: [{ path: [[3, 3], [12, 3]], speedTiles: 2.5 }],
  },
  {
    name: 'TWO GHOSTS',
    idea: 'Two plates, two doors in series — two loops of help.',
    hint: 'Loop 1: hold plate one. Loop 2: hold plate two (your first ghost opens door one). Loop 3: walk through both!',
    loopSeconds: 20,
    grid: [
      '################',
      '#P.............#',
      '#.s............#',
      '#..............#',
      '####d###########',
      '#..............#',
      '#.s............#',
      '#..............#',
      '####d###########',
      '#..............#',
      '#..........E...#',
      '################',
    ],
  },
  {
    name: 'PARADOX',
    idea: 'Your ghost is real — never walk through it.',
    hint: 'Your ghost stands on the plate. Walk AROUND it: sharing a tile with a ghost feeds the PARADOX meter. 100% = collapse!',
    loopSeconds: 20,
    grid: [
      '################',
      '#P....#........#',
      '#.....#........#',
      '#.....#........#',
      '#..s..#........#',
      '#..H..#........#',
      '#.....d....E...#',
      '#.....#........#',
      '#.....#........#',
      '#.....#........#',
      '#.....#........#',
      '################',
    ],
  },
  {
    name: 'HUNTER',
    idea: 'An enemy that chases YOU — and only you.',
    hint: 'The red HUNTER chases the living player and ignores ghosts. Flip the switch, slip through the door, leave it behind.',
    loopSeconds: 20,
    grid: [
      '################',
      '#P.............#',
      '#..............#',
      '#....S....U....#',
      '#..............#',
      '####D###########',
      '#..............#',
      '#..............#',
      '#..........E...#',
      '#..............#',
      '#..............#',
      '################',
    ],
    hunters: [{ x: 10, y: 3, speedTiles: 3.1 }],
  },
  {
    name: 'SHORT LOOP',
    idea: 'Twelve seconds. Two timed gates. No dawdling.',
    hint: 'The loop is only 12 seconds here! Timed gates open and shut on a cycle — move with the rhythm.',
    loopSeconds: 12,
    grid: [
      '################',
      '#P.............#',
      '#..............#',
      '#....S.........#',
      '#..............#',
      '####D#####G#####',
      '#..............#',
      '#......G.......#',
      '#..............#',
      '#..........E...#',
      '#..............#',
      '################',
    ],
  },
  {
    name: 'THREE LOCKS',
    idea: 'Two ghosts, a key, three doors in series.',
    hint: 'Loop 1: plate one. Loop 2: plate two. Loop 3: both ghosts hold the doors — grab the key and finish it.',
    loopSeconds: 20,
    grid: [
      '################',
      '#P.............#',
      '#.s............#',
      '#..............#',
      '####d###########',
      '#..............#',
      '#.s............#',
      '#..............#',
      '####d###########',
      '#......K..#....#',
      '#.........k.E..#',
      '################',
    ],
  },
  {
    name: 'ZERO HOUR',
    idea: 'Everything at once. Sentinel, hunter, time eater, plates, key, gate.',
    hint: 'The final loop. Ghost on the plate, dodge the SENTINEL, grab the key, outrun the HUNTER, beat the TIME EATER.',
    loopSeconds: 20,
    grid: [
      '################',
      '#P....#........#',
      '#..s..#....T...#',
      '#.....#........#',
      '#.....#...H....#',
      '####d###########',
      '#.....#........#',
      '#..N..#....U...#',
      '#..K..k.G...E..#',
      '#.....#........#',
      '#.....#........#',
      '################',
    ],
    sentinels: [{ path: [[2, 7], [5, 7]], speedTiles: 2.8 }],
    hunters: [{ x: 11, y: 6, speedTiles: 3.2 }],
    eaters: [{ x: 11, y: 2 }],
  },
];

// ---- parsing: turn a level definition into the tile map the engine steps ----

/** Scan a grid and return the spawn, exit, switches, doors, plates, key, hazards, lasers, gates and enemy spawns. */
export function parseLevel(def) {
  const tiles = def.grid.map((row) => row.split(''));
  const found = {
    spawn: { x: 1.5, y: 1.5 },
    exit: { x: 13.5, y: 10.5 },
    toggles: [],
    plates: [],
    doors: [],
    plateDoors: [],
    key: null,
    keyDoors: [],
    hazards: [],
    lasers: [],
    gates: [],
    sentinelSpawns: [],
    hunterSpawns: [],
    eaterSpawns: [],
  };
  for (let y = 0; y < tiles.length; y++) {
    for (let x = 0; x < tiles[y].length; x++) {
      const c = tiles[y][x];
      if (c === 'P') found.spawn = { x: x + 0.5, y: y + 0.5 };
      else if (c === 'E') found.exit = { x: x + 0.5, y: y + 0.5 };
      else if (c === 'S') found.toggles.push({ x, y, on: false });
      else if (c === 's') found.plates.push({ x, y, pressed: false });
      else if (c === 'D') found.doors.push({ x, y, open: false });
      else if (c === 'd') found.plateDoors.push({ x, y, open: false, grace: 0 });
      else if (c === 'K') found.key = { x, y, taken: false };
      else if (c === 'k') found.keyDoors.push({ x, y, open: false });
      else if (c === 'H') found.hazards.push({ x, y });
      else if (c === 'L') found.lasers.push({ x, y, phase: found.lasers.length });
      else if (c === 'G') found.gates.push({ x, y, phase: found.gates.length });
      else if (c === 'N') found.sentinelSpawns.push({ x: x + 0.5, y: y + 0.5 });
      else if (c === 'U') found.hunterSpawns.push({ x: x + 0.5, y: y + 0.5 });
      else if (c === 'T') found.eaterSpawns.push({ x: x + 0.5, y: y + 0.5 });
    }
  }
  // Link in scan order: first toggle with first door, first plate with first plate-door.
  found.doors.forEach((door, i) => { door.switchIndex = i; });
  found.plateDoors.forEach((door, i) => { door.plateIndex = i; });
  return { tiles, ...found };
}

/** The loop length of a level in ticks. */
export function levelLoopTicks(def) {
  return Math.round((def.loopSeconds || 20) * 60);
}
