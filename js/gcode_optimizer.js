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
 * 3. G-CODE BLOCK PARSING & REASSEMBLY
 * ========================================================================== */

function getXY(line) {
  let x = false;
  let y = false;
  const parts = line.split(/\s+/);

  for (let i = 0; i < parts.length; i++) {
    const token = parts[i];
    if (token.charAt(0) === 'x') {
      const val = Number(token.slice(1));
      if (!Number.isNaN(val)) x = val;
    } else if (token.charAt(0) === 'y') {
      const val = Number(token.slice(1));
      if (!Number.isNaN(val)) y = val;
    }
  }

  return [x, y];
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

function findPreviousAxisCoordinate(allG0, axis) {
  const regex = axis === 'x' ? /\bx/ : /\by/;
  const axisIndex = axis === 'x' ? 0 : 1;

  for (let g = allG0.length - 1; g >= 0; g--) {
    const lines = allG0[g].followingLines;
    for (let h = lines.length - 1; h >= 0; h--) {
      const lower = lines[h].trimStart().toLowerCase();
      const cmdPrefix = lower.substr(0, 3);
      if ((cmdPrefix === 'g0 ' || cmdPrefix === 'g1 ') && regex.test(lower)) {
        const coords = getXY(lower);
        if (coords[axisIndex] !== false) {
          return coords[axisIndex];
        }
      }
    }
  }

  return false;
}

function parseGcodeBlocks(content) {
  priorToG0 = [];
  eof = [];

  let notG0 = [];
  const allG0 = [];
  const lines = content.split(/\r?\n/);
  const parsedLines = extractParsedPositionsWithGcodeParser(content);

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const lowerTrimmed = rawLine.trimStart().toLowerCase();
    const parsedEntry = parsedLines && parsedLines[i] ? parsedLines[i] : null;
    const parsedCmd = parsedEntry && parsedEntry.args && parsedEntry.args.cmd
      ? String(parsedEntry.args.cmd).toLowerCase()
      : '';

    const isG0Move = parsedCmd === 'g0' || lowerTrimmed.substr(0, 3) === 'g0 ';

    if (isG0Move) {
      let x = false;
      let y = false;

      if (parsedEntry && parsedEntry.p2 && parsedEntry.args && !parsedEntry.args.isFake) {
        x = typeof parsedEntry.p2.x === 'number' ? parsedEntry.p2.x : false;
        y = typeof parsedEntry.p2.y === 'number' ? parsedEntry.p2.y : false;
      } else {
        const coords = getXY(lowerTrimmed);
        x = coords[0];
        y = coords[1];
      }

      if (x !== false || y !== false) {
        if (y === false && allG0.length > 0) {
          y = findPreviousAxisCoordinate(allG0, 'y');
        } else if (x === false && allG0.length > 0) {
          x = findPreviousAxisCoordinate(allG0, 'x');
        }

        if (allG0.length > 0) {
          const prevBlock = allG0[allG0.length - 1];
          for (let m = 0; m < notG0.length; m++) {
            prevBlock.followingLines.push(notG0[m]);
          }
        }

        allG0.push({
          x: x !== false ? x : 0,
          y: y !== false ? y : 0,
          followingLines: [rawLine]
        });
        notG0 = [];
      } else {
        notG0.push(rawLine);
      }
    } else {
      notG0.push(rawLine);
    }

    if (allG0.length === 0) {
      priorToG0.push(rawLine);
    }
  }

  for (let m = 0; m < notG0.length; m++) {
    const prefix = notG0[m].trimStart().toLowerCase().substr(0, 3);
    const isMotionOrDwell = (
      prefix === 'g0 ' ||
      prefix === 'g1 ' ||
      prefix === 'g2 ' ||
      prefix === 'g3 ' ||
      prefix === 'g4 '
    );

    if (isMotionOrDwell && allG0.length > 0) {
      allG0[allG0.length - 1].followingLines.push(notG0[m]);
    } else {
      eof.push(notG0[m]);
    }
  }

  return allG0;
}

function buildOptimizedGcodeText() {
  let output = '';

  for (let i = 0; i < priorToG0.length; i++) {
    output += priorToG0[i] + '\n';
  }

  for (let i = 0; i < best.length; i++) {
    const blockLines = points[best[i]].followingLines;
    for (let j = 0; j < blockLines.length; j++) {
      output += blockLines[j] + '\n';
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

function GAInitialize() {
  countDistances();
  for (let i = 0; i < POPULATION_SIZE; i++) {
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
  let sum = dis[individual[0]][individual[individual.length - 1]];
  for (let i = 1; i < individual.length; i++) {
    sum += dis[individual[i]][individual[i - 1]];
  }
  return sum;
}

function countDistances() {
  const length = points.length;
  dis = new Array(length);
  for (let i = 0; i < length; i++) {
    dis[i] = new Array(length);
    for (let j = 0; j < length; j++) {
      dis[i][j] = Math.floor(distance(points[i], points[j]));
    }
  }
}

function GANextGeneration() {
  currentGeneration++;
  console.log('Gen:', currentGeneration, 'Pop length:', population?.length, 'Fitnesses:', population?.map(ind => ind?.fitness));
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
 * the reordered G-code text. Returns the original string if fewer than 3
 * G0 blocks are present.
 */

function optimizeSingleGcodeString(gcodeText, generations = DEFAULT_OPTIMIZE_GENERATIONS) {
  if (typeof gcodeText !== 'string' || gcodeText.trim().length === 0) {
    return gcodeText;
  }

  initData();
  points = parseGcodeBlocks(gcodeText);

  if (points.length < 3) {
    return gcodeText;
  }

  GAInitialize();
  running = true;

  for (let g = 0; g < generations; g++) {
    GANextGeneration();
  }

  running = false;
  return buildOptimizedGcodeText();
}