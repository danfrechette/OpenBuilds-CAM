/* ============================================================================
 * 1. ARRAY & MATH HELPERS
 * ========================================================================== */

Array.prototype.clone = function () {
  return this.slice(0);
};

Array.prototype.shuffle = function () {
  for (let i = this.length - 1; i > 0; i--) {
    const j = randomNumber(i + 1);
    const temp = this[i];
    this[i] = this[j];
    this[j] = temp;
  }
  return this;
};

Array.prototype.indexOf = function (value) {
  for (let i = 0; i < this.length; i++) {
    if (this[i] === value) {
      return i;
    }
  }
  return -1;
};

Array.prototype.deleteByValue = function (value) {
  const pos = this.indexOf(value);
  if (pos !== -1) {
    this.splice(pos, 1);
  }
};

Array.prototype.next = function (index) {
  return index === this.length - 1 ? this[0] : this[index + 1];
};

Array.prototype.previous = function (index) {
  return index === 0 ? this[this.length - 1] : this[index - 1];
};

Array.prototype.swap = function (x, y) {
  if (x < 0 || y < 0 || x >= this.length || y >= this.length || x === y) {
    return;
  }
  const temp = this[x];
  this[x] = this[y];
  this[y] = temp;
};

Array.prototype.roll = function () {
  const rand = randomNumber(this.length);
  return this.slice(rand).concat(this.slice(0, rand));
};

Array.prototype.reject = function (array) {
  return $.map(this, function (ele) {
    return $.inArray(ele, array) < 0 ? ele : null;
  });
};

function intersect(x, y) {
  return $.map(x, function (xi) {
    return $.inArray(xi, y) < 0 ? null : xi;
  });
}

function Point(x, y) {
  this.x = x;
  this.y = y;
}

function randomNumber(boundary) {
  if (boundary <= 0) return 0;
  return Math.floor(Math.random() * boundary);
}

function distance(p1, p2) {
  return euclidean(p1.x - p2.x, p1.y - p2.y);
}

function euclidean(dx, dy) {
  return Math.sqrt(dx * dx + dy * dy);
}


/* ============================================================================
 * 2. OPTIMIZER STATE & GA CONFIGURATION
 * ========================================================================== */

const DEFAULT_OPTIMIZE_GENERATIONS = 2000;
const DEFAULT_OPTIMIZE_MODE = 'sequential'; // 'sequential' | 'layer'

let points = [];
let running = false;
let doPreciseMutate = true;

// Genetic algorithm hyperparameters
let POPULATION_SIZE;
let ELITE_RATE;
let CROSSOVER_PROBABILITY;
let MUTATION_PROBABILITY;
let OX_CROSSOVER_RATE;
let UNCHANGED_GENS;

// Genetic algorithm runtime state
let mutationTimes;
let dis;
let bestValue, best;
let currentGeneration;
let currentBest;
let population;
let values;
let fitnessValues;
let roulette;

// G-code wrapper sections
let priorToG0 = [];
let eof = [];


/* ============================================================================
 * 3. G-CODE BLOCK PARSING (GROUPED BY G0 XY LOCATION) & REASSEMBLY
 * ========================================================================== */

function getAxisValue(line, axisChar) {
  const parts = line.split(/\s+/);
  for (let i = 0; i < parts.length; i++) {
    const token = parts[i].toLowerCase();
    if (token.charAt(0) === axisChar) {
      const val = Number(token.slice(1));
      if (!Number.isNaN(val)) return val;
    }
  }
  return false;
}

function getXY(line) {
  const lower = line.toLowerCase();
  return [getAxisValue(lower, 'x'), getAxisValue(lower, 'y')];
}

function extractPlungeZ(traceLines) {
  for (let i = 0; i < traceLines.length; i++) {
    const lower = traceLines[i].trimStart().toLowerCase();
    if (lower.startsWith('g1 ') && /\bz-?\d/.test(lower)) {
      const zVal = getAxisValue(lower, 'z');
      if (zVal !== false) return zVal;
    }
  }
  return 0;
}

/**
 * Optionally uses gcodeparser.js on the main thread when THREE and
 * createObjectFromGCode are loaded without modifying gcodeparser.js.
 */
function extractParsedPositionsWithGcodeParser(content) {
  if (typeof THREE === 'undefined' || typeof createObjectFromGCode !== 'function') {
    return null;
  }

  try {
    const group = new THREE.Group();
    createObjectFromGCode(content, group);
    return (group.userData && Array.isArray(group.userData.lines)) ? group.userData.lines : null;
  } catch (err) {
    return null;
  }
}

/**
 * Parses G-code into unique XY location groups, each containing its Z-sorted
 * passes:
 * {
 *   location: { x, y },
 *   traces: [
 *     { z: -2.0, safeZLine: "G0 Z7; ...", g0Line: "G0 X... Y...", trace: [...] },
 *     { z: -2.5, safeZLine: "G0 Z7; ...", g0Line: "G0 X... Y...", trace: [...] }
 *   ]
 * }
 */
function parseGcodeBlocks(content) {
  priorToG0 = [];
  eof = [];

  const rawBlocks = [];
  let pendingLines = [];
  let pendingSafeZLine = null;
  let seenFirstPath = false;

  const lines = content.split(/\r?\n/);
  const parsedLines = extractParsedPositionsWithGcodeParser(content);

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const lowerTrimmed = rawLine.trimStart().toLowerCase();
    const parsedEntry = parsedLines && parsedLines[i] ? parsedLines[i] : null;
    const parsedCmd = parsedEntry && parsedEntry.args && parsedEntry.args.cmd
      ? String(parsedEntry.args.cmd).toLowerCase()
      : '';

    const isG0 = parsedCmd === 'g0' || lowerTrimmed.startsWith('g0 ') || lowerTrimmed === 'g0';

    if (isG0) {
      let x = false;
      let y = false;
      const z = getAxisValue(lowerTrimmed, 'z');

      if (parsedEntry && parsedEntry.p2 && parsedEntry.args && !parsedEntry.args.isFake) {
        x = typeof parsedEntry.p2.x === 'number' ? parsedEntry.p2.x : false;
        y = typeof parsedEntry.p2.y === 'number' ? parsedEntry.p2.y : false;
      } else {
        const coords = getXY(lowerTrimmed);
        x = coords[0];
        y = coords[1];
      }

      // Leading safe-height retract (e.g., "G0 Z7; move to z-safe height")
      if (x === false && y === false && z !== false && z > 0) {
        if (!seenFirstPath) {
          priorToG0.push(...pendingLines);
          pendingLines = [];
        } else if (rawBlocks.length > 0 && pendingLines.length > 0) {
          rawBlocks[rawBlocks.length - 1].trace.push(...pendingLines);
          pendingLines = [];
        }
        pendingSafeZLine = rawLine;
        continue;
      }

      // Rapid XY positioning move starts a new pass
      if (x !== false || y !== false) {
        if (!seenFirstPath) {
          priorToG0.push(...pendingLines);
          pendingLines = [];
          seenFirstPath = true;
        } else if (rawBlocks.length > 0 && pendingLines.length > 0) {
          rawBlocks[rawBlocks.length - 1].trace.push(...pendingLines);
          pendingLines = [];
        }

        const prevLoc = rawBlocks.length > 0
          ? rawBlocks[rawBlocks.length - 1].location
          : { x: 0, y: 0 };
        const resolvedX = x !== false ? x : prevLoc.x;
        const resolvedY = y !== false ? y : prevLoc.y;

        rawBlocks.push({
          location: { x: resolvedX, y: resolvedY },
          safeZLine: pendingSafeZLine,
          g0Line: rawLine,
          trace: []
        });
        pendingSafeZLine = null;
        continue;
      }
    }

    if (!seenFirstPath) {
      priorToG0.push(rawLine);
    } else {
      pendingLines.push(rawLine);
    }
  }

  // Flush trailing lines after the final block
  for (let m = 0; m < pendingLines.length; m++) {
    const prefix = pendingLines[m].trimStart().toLowerCase().slice(0, 3);
    const isMotionOrDwell = ['g0 ', 'g1 ', 'g2 ', 'g3 ', 'g4 '].includes(prefix);
    if (isMotionOrDwell && rawBlocks.length > 0) {
      rawBlocks[rawBlocks.length - 1].trace.push(pendingLines[m]);
    } else {
      eof.push(pendingLines[m]);
    }
  }

  // Group blocks by starting (X, Y) coordinate (rounded to 4 decimals / 0.0001 mm)
  const groupedMap = new Map();

  for (let i = 0; i < rawBlocks.length; i++) {
    const blk = rawBlocks[i];
    const key = `${blk.location.x.toFixed(4)}_${blk.location.y.toFixed(4)}`;
    const plungeZ = extractPlungeZ(blk.trace);

    if (!groupedMap.has(key)) {
      groupedMap.set(key, {
        location: blk.location,
        traces: []
      });
    }

    groupedMap.get(key).traces.push({
      z: plungeZ,
      safeZLine: blk.safeZLine,
      g0Line: blk.g0Line,
      trace: blk.trace
    });
  }

  // Sort each location's traces from shallowest Z to deepest Z (e.g., -2.0 before -2.5)
  const groupedLocations = Array.from(groupedMap.values());
  for (let i = 0; i < groupedLocations.length; i++) {
    groupedLocations[i].traces.sort((a, b) => b.z - a.z);
  }

  return groupedLocations;
}

function serializeTracePass(pass) {
  let chunk = '';
  if (pass.safeZLine) {
    chunk += pass.safeZLine + '\n';
  }
  chunk += pass.g0Line + '\n';
  for (let j = 0; j < pass.trace.length; j++) {
    chunk += pass.trace[j] + '\n';
  }
  return chunk;
}

function buildOptimizedGcodeText(mode = DEFAULT_OPTIMIZE_MODE, order = best) {
  let output = '';

  for (let i = 0; i < priorToG0.length; i++) {
    output += priorToG0[i] + '\n';
  }

  if (mode === 'layer') {
    let maxPasses = 0;
    for (let i = 0; i < order.length; i++) {
      const passCount = points[order[i]].traces.length;
      if (passCount > maxPasses) maxPasses = passCount;
    }

    for (let passIdx = 0; passIdx < maxPasses; passIdx++) {
      for (let i = 0; i < order.length; i++) {
        const group = points[order[i]];
        if (passIdx < group.traces.length) {
          output += serializeTracePass(group.traces[passIdx]);
        }
      }
    }
  } else {
    for (let i = 0; i < order.length; i++) {
      const group = points[order[i]];
      for (let passIdx = 0; passIdx < group.traces.length; passIdx++) {
        output += serializeTracePass(group.traces[passIdx]);
      }
    }
  }

  for (let i = 0; i < eof.length; i++) {
    output += eof[i] + '\n';
  }

  return output;
}


/* ============================================================================
 * 4. GENETIC ALGORITHM ENGINE
 * ========================================================================== */

function initData() {
  running = false;
  POPULATION_SIZE = 30;
  ELITE_RATE = 0.3;
  CROSSOVER_PROBABILITY = 0.9;
  MUTATION_PROBABILITY = 0.01;
  OX_CROSSOVER_RATE = 0.05;
  UNCHANGED_GENS = 0;
  mutationTimes = 0;
  doPreciseMutate = true;

  bestValue = undefined;
  best = [];
  currentGeneration = 0;
  currentBest = undefined;
  population = [];
  values = new Array(POPULATION_SIZE);
  fitnessValues = new Array(POPULATION_SIZE);
  roulette = new Array(POPULATION_SIZE);
}

function nearestNeighborPath() {
  const unvisited = new Set(points.map((_, idx) => idx));
  const path = [0];
  unvisited.delete(0);
  let current = 0;

  while (unvisited.size > 0) {
    let bestNext = -1;
    let bestDist = Infinity;

    for (const candidate of unvisited) {
      if (dis[current][candidate] < bestDist) {
        bestDist = dis[current][candidate];
        bestNext = candidate;
      }
    }

    path.push(bestNext);
    unvisited.delete(bestNext);
    current = bestNext;
  }

  return path;
}

function GAInitialize() {
  countDistances();
  population.push(nearestNeighborPath());
  for (let i = 1; i < POPULATION_SIZE; i++) {
    population.push(randomIndivial(points.length));
  }
  setBestValue();
}

function gcode_selection() {
  const parents = [];
  const eliteCount = 4;

  parents.push(population[currentBest.bestPosition]);
  parents.push(doMutate(best.clone()));
  parents.push(pushMutate(best.clone()));
  parents.push(best.clone());

  setRoulette();
  for (let i = eliteCount; i < POPULATION_SIZE; i++) {
    parents.push(population[wheelOut(Math.random())]);
  }

  population = parents;
}

function tribulate() {
  for (let i = population.length >> 1; i < POPULATION_SIZE; i++) {
    population[i] = randomIndivial(points.length);
  }
}

function crossover() {
  const queue = [];
  for (let i = 0; i < POPULATION_SIZE; i++) {
    if (Math.random() < CROSSOVER_PROBABILITY) {
      queue.push(i);
    }
  }

  queue.shuffle();
  for (let i = 0, j = queue.length - 1; i < j; i += 2) {
    doCrossover(queue[i], queue[i + 1]);
  }
}

function doCrossover(x, y) {
  population[x] = getChild('next', x, y);
  population[y] = getChild('previous', x, y);
}

function getChild(directionFn, x, y) {
  const solution = [];
  const px = population[x].clone();
  const py = population[y].clone();

  let current = px[randomNumber(px.length)];
  solution.push(current);

  while (px.length > 1) {
    const dx = px[directionFn](px.indexOf(current));
    const dy = py[directionFn](py.indexOf(current));
    px.deleteByValue(current);
    py.deleteByValue(current);
    current = dis[current][dx] < dis[current][dy] ? dx : dy;
    solution.push(current);
  }

  return solution;
}

function mutation() {
  for (let i = 0; i < POPULATION_SIZE; i++) {
    if (Math.random() < MUTATION_PROBABILITY) {
      population[i] = Math.random() > 0.5
        ? pushMutate(population[i])
        : doMutate(population[i]);
      i--;
    }
  }
}

function preciseMutate(orseq) {
  let seq = orseq.clone();
  if (Math.random() > 0.5) {
    seq.reverse();
  }

  let bestv = evaluate(seq);
  for (let i = 0; i < (seq.length >> 1); i++) {
    for (let j = i + 2; j < seq.length - 1; j++) {
      const candidate = swap_seq(seq, i, i + 1, j, j + 1);
      const v = evaluate(candidate);
      if (v < bestv) {
        bestv = v;
        seq = candidate;
      }
    }
  }

  return seq;
}

function preciseMutate1(orseq) {
  let seq = orseq.clone();
  let bestv = evaluate(seq);

  for (let i = 0; i < seq.length - 1; i++) {
    const candidate = seq.clone();
    candidate.swap(i, i + 1);
    const v = evaluate(candidate);
    if (v < bestv) {
      bestv = v;
      seq = candidate;
    }
  }

  return seq;
}

function swap_seq(seq, p0, p1, q0, q1) {
  const seq1 = seq.slice(0, p0);
  const seq2 = seq.slice(p1 + 1, q1);
  seq2.push(seq[p0]);
  seq2.push(seq[p1]);
  const seq3 = seq.slice(q1, seq.length);
  return seq1.concat(seq2).concat(seq3);
}

function doMutate(seq) {
  mutationTimes++;
  if (seq.length < 3) return seq;

  let m, n;
  do {
    m = randomNumber(seq.length - 2);
    n = randomNumber(seq.length);
  } while (m >= n);

  for (let i = 0, j = (n - m + 1) >> 1; i < j; i++) {
    seq.swap(m + i, n - i);
  }
  return seq;
}

function pushMutate(seq) {
  mutationTimes++;
  if (seq.length < 2) return seq;

  let m, n;
  do {
    m = randomNumber(seq.length >> 1);
    n = randomNumber(seq.length);
  } while (m >= n);

  const s1 = seq.slice(0, m);
  const s2 = seq.slice(m, n);
  const s3 = seq.slice(n, seq.length);
  return s2.concat(s1).concat(s3).clone();
}

function setBestValue() {
  for (let i = 0; i < population.length; i++) {
    values[i] = evaluate(population[i]);
  }

  currentBest = getCurrentBest();
  if (bestValue === undefined || bestValue > currentBest.bestValue) {
    best = population[currentBest.bestPosition].clone();
    bestValue = currentBest.bestValue;
    UNCHANGED_GENS = 0;
  } else {
    UNCHANGED_GENS += 1;
  }
}

function getCurrentBest() {
  let bestP = 0;
  let currentBestValue = values[0];

  for (let i = 1; i < population.length; i++) {
    if (values[i] < currentBestValue) {
      currentBestValue = values[i];
      bestP = i;
    }
  }

  return {
    bestPosition: bestP,
    bestValue: currentBestValue
  };
}

function setRoulette() {
  for (let i = 0; i < values.length; i++) {
    fitnessValues[i] = values[i] > 0 ? 1.0 / values[i] : 1.0;
  }

  let sum = 0;
  for (let i = 0; i < fitnessValues.length; i++) {
    sum += fitnessValues[i];
  }

  for (let i = 0; i < roulette.length; i++) {
    roulette[i] = sum > 0 ? fitnessValues[i] / sum : 1.0 / roulette.length;
  }

  for (let i = 1; i < roulette.length; i++) {
    roulette[i] += roulette[i - 1];
  }
  roulette[roulette.length - 1] = 1.0;
}

function wheelOut(rand) {
  for (let i = 0; i < roulette.length; i++) {
    if (rand <= roulette[i]) {
      return i;
    }
  }
  return roulette.length - 1;
}

function randomIndivial(n) {
  const individual = [];
  for (let i = 0; i < n; i++) {
    individual.push(i);
  }
  return individual.shuffle();
}

function evaluate(individual) {
  let sum = 0;
  for (let i = 1; i < individual.length; i++) {
    sum += dis[individual[i - 1]][individual[i]];
  }
  return sum;
}

function countDistances() {
  const length = points.length;
  dis = new Array(length);
  for (let i = 0; i < length; i++) {
    dis[i] = new Array(length);
    for (let j = 0; j < length; j++) {
      dis[i][j] = distance(points[i].location, points[j].location);
    }
  }
}

function GANextGeneration() {
  currentGeneration++;
  gcode_selection();
  crossover();
  mutation();
  setBestValue();
}


/* ============================================================================
 * 5. PUBLIC ENTRY POINT FOR advanced-cam-gcode.js
 * ========================================================================== */

/**
 * Optimizes G0 rapid-move ordering for a single G-code string and returns
 * the reordered G-code text.
 *
 * @param {string} gcodeText
 * @param {number} [generations=DEFAULT_OPTIMIZE_GENERATIONS]
 * @param {'sequential'|'layer'} [mode=DEFAULT_OPTIMIZE_MODE]
 * @returns {string}
 */
function optimizeSingleGcodeString(
  gcodeText,
  generations = DEFAULT_OPTIMIZE_GENERATIONS,
  mode = DEFAULT_OPTIMIZE_MODE
) {
  if (typeof gcodeText !== 'string' || gcodeText.trim().length === 0) {
    return gcodeText;
  }

  initData();
  points = parseGcodeBlocks(gcodeText);

  if (points.length === 0) {
    return gcodeText;
  }

  if (points.length < 3) {
    return buildOptimizedGcodeText(mode, points.map((_, i) => i));
  }

  GAInitialize();
  running = true;

  for (let g = 0; g < generations; g++) {
    GANextGeneration();
  }

  running = false;

  const optimizedGcode = buildOptimizedGcodeText(mode, best);

  const beforeDist = calculateG0Distance(gcodeText);
  const afterDist = calculateG0Distance(optimizedGcode);

  if (afterDist >= beforeDist) {
    console.log(
      `[G-code Optimizer | ${mode}] No improvement (${beforeDist.toFixed(2)} -> ${afterDist.toFixed(2)}). Keeping original G-code.`
    );
    return gcodeText;
  }

  const saved = beforeDist - afterDist;
  const pct = beforeDist > 0 ? ((saved / beforeDist) * 100).toFixed(1) : '0.0';

  console.log(
    `[G-code Optimizer | ${mode}] G0 distance: ${beforeDist.toFixed(2)} -> ${afterDist.toFixed(2)} (saved ${saved.toFixed(2)}, ${pct}%)`
  );

  return optimizedGcode;

}


/**
 * Calculates the total XY rapid (G0-to-G0) travel distance for a G-code string.
 *
 * @param {string} gcodeText
 * @param {boolean} [includeFromOrigin=false] - If true, includes travel from (0, 0) to the first G0
 * @returns {number} Total distance in G-code units (mm/in)
 */

function calculateG0Distance(gcodeText, includeFromOrigin = false) {
  if (typeof gcodeText !== 'string' || gcodeText.trim().length === 0) {
    return 0;
  }

  const lines = gcodeText.split(/\r?\n/);
  let currentX = 0;
  let currentY = 0;
  let hasFirstG0 = false;
  let totalDistance = 0;

  for (let i = 0; i < lines.length; i++) {
    const lower = lines[i].trimStart().toLowerCase();
    if (!lower.startsWith('g0 ') && lower !== 'g0') {
      continue;
    }

    const x = getAxisValue(lower, 'x');
    const y = getAxisValue(lower, 'y');

    // Ignore Z-only retracts (e.g., "G0 Z7")
    if (x === false && y === false) {
      continue;
    }

    const nextX = x !== false ? x : currentX;
    const nextY = y !== false ? y : currentY;

    if (hasFirstG0 || includeFromOrigin) {
      totalDistance += euclidean(nextX - currentX, nextY - currentY);
    }

    currentX = nextX;
    currentY = nextY;
    hasFirstG0 = true;
  }

  return totalDistance;
}
