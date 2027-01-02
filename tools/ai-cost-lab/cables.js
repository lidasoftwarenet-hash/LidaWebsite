const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const LAYERS = ['cable-shadow', 'cable-body', 'cable-pulse'];
const MOVE_MILLISECONDS = 460;
const FALL_MILLISECONDS = 1000;
const SURGE_MILLISECONDS = 900;
const SWING_DAMPING = 5.5;
const SWING_SPEED = 11;
const LOOSE_STAGGER = 10;
const MINIMUM_THICKNESS = 3;
const MAXIMUM_THICKNESS = 9;
const MAXIMUM_SAG = 16;
const SAG_SHARE = 0.05;
const LOOSE_REACH = 0.3;
const LOOSE_DROP = 44;
const BOARD_MARGIN = 20;
const MINIMUM_GAP = 12;
const PLUG_RADIUS = 4.5;
const GATE_MARGIN = 14;
const PULL_DISTANCE = 56;

const drawnCables = new Map();
let animationFrame = null;
let pulledBy = null;

const prefersStillness = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const findVisible = (board, selector) => [...board.querySelectorAll(selector)].find((element) => element.getClientRects().length > 0);

const findCenter = (box, boardBox) => ({ x: box.left + box.width / 2 - boardBox.left, y: box.top + box.height / 2 - boardBox.top });
const findSag = (start, end) => Math.min(MAXIMUM_SAG, (end.x - start.x) * SAG_SHARE);

export function drawCables(board, stages, costShares) {
  const layer = board.querySelector('.cables');
  const boardBox = board.getBoundingClientRect();
  layer.setAttribute('viewBox', `0 0 ${boardBox.width} ${boardBox.height}`);
  const targets = createTargets(board, boardBox, stages, costShares);
  removeMissingCables(targets);
  for (const target of targets) prepareCable(layer, target);
  animateCables();
}

function createTargets(board, boardBox, stages, costShares) {
  const usedOutlets = new Map();
  return stages.flatMap(({ stageId, status, sourceId, previousSourceId }) => {
    const cableSourceId = sourceId ?? previousSourceId;
    const outlet = findVisible(board, `[data-outlet="${CSS.escape(cableSourceId ?? '')}"]`);
    const socket = findVisible(board, `[data-socket="${stageId}"]`);
    if (!outlet || !socket) return [];
    const outletBox = outlet.getBoundingClientRect();
    const socketBox = socket.getBoundingClientRect();
    const outletIndex = usedOutlets.get(cableSourceId) ?? 0;
    usedOutlets.set(cableSourceId, outletIndex + 1);
    const start = findCenter(outletBox, boardBox);
    const end = findCenter(socketBox, boardBox);
    if (end.x - start.x < MINIMUM_GAP) return [];
    const isLoose = sourceId === null;
    return [{ stageId, status, sourceId: cableSourceId, tool: outlet.dataset.tool, isApi: cableSourceId.startsWith('api:'), isLoose, start,
      thickness: MINIMUM_THICKNESS + (MAXIMUM_THICKNESS - MINIMUM_THICKNESS) * (costShares.get(cableSourceId) ?? 0),
      points: isLoose ? createLoosePoints(start, end, boardBox.height, outletIndex) : createPluggedPoints(start, end) }];
  });
}

function createPluggedPoints(start, end) {
  const bend = (end.x - start.x) * 0.5;
  const sag = findSag(start, end);
  return [start.x, start.y, start.x + bend, start.y + sag, end.x - bend, end.y + sag, end.x, end.y];
}

function createLoosePoints(start, end, boardHeight, outletIndex) {
  const reach = (end.x - start.x) * (LOOSE_REACH + outletIndex * 0.07);
  const bottom = Math.min(end.y + LOOSE_DROP + outletIndex * LOOSE_STAGGER, boardHeight - BOARD_MARGIN);
  return [end.x - reach, bottom, end.x - reach, end.y + findSag(start, end), end.x - reach * 0.6, end.y, end.x, end.y];
}

function removeMissingCables(targets) {
  const visibleIds = new Set(targets.map(({ stageId }) => stageId));
  for (const [stageId, { group }] of drawnCables) {
    if (visibleIds.has(stageId)) continue;
    group.remove();
    drawnCables.delete(stageId);
  }
}

function prepareCable(layer, target) {
  const cable = drawnCables.get(target.stageId) ?? createCable(layer, target);
  if (!cable.group.isConnected) layer.append(cable.group);
  const isReconnected = !target.isLoose && (cable.sourceId !== target.sourceId || cable.isLoose);
  const isFalling = target.isLoose && !cable.isLoose;
  const hasMoved = target.points.some((value, index) => value !== cable.to?.[index]);
  if (hasMoved || isReconnected || isFalling) {
    cable.from = cable.current;
    cable.to = target.points;
    cable.startedAt = performance.now();
    cable.isSwinging = isFalling;
  }
  cable.sourceId = target.sourceId;
  cable.isLoose = target.isLoose;
  cable.group.dataset.tool = target.tool;
  cable.group.dataset.source = target.sourceId;
  cable.group.dataset.status = target.status;
  cable.group.style.setProperty('--thickness', target.thickness);
  cable.group.classList.toggle('is-api', target.isApi);
  cable.group.classList.toggle('is-loose', target.isLoose);
  if (isReconnected) showSurge(cable.group);
}

function createCable(layer, target) {
  const group = document.createElementNS(SVG_NAMESPACE, 'g');
  group.classList.add('cable');
  const paths = LAYERS.map((name) => {
    const path = document.createElementNS(SVG_NAMESPACE, 'path');
    path.classList.add(name);
    if (name === 'cable-pulse') path.setAttribute('pathLength', '100');
    return path;
  });
  const plugs = [0, 1].map(() => {
    const plug = document.createElementNS(SVG_NAMESPACE, 'circle');
    plug.setAttribute('r', PLUG_RADIUS);
    return plug;
  });
  group.append(...paths, ...plugs);
  layer.append(group);
  const { x, y } = target.start;
  const cable = { group, paths, plugs, current: [x, y, x, y, x, y, x, y], from: null, to: null, startedAt: 0, isSwinging: false, sourceId: null, isLoose: target.isLoose };
  drawnCables.set(target.stageId, cable);
  return cable;
}

function showSurge(group) {
  clearTimeout(group.surgeTimer);
  group.classList.add('is-surging');
  group.surgeTimer = setTimeout(() => group.classList.remove('is-surging'), SURGE_MILLISECONDS);
}

function findProgress({ isSwinging, startedAt }, now) {
  if (prefersStillness()) return { progress: 1, isFinished: true };
  const elapsed = Math.min(1, Math.max(0, now - startedAt) / (isSwinging ? FALL_MILLISECONDS : MOVE_MILLISECONDS));
  if (elapsed === 1) return { progress: 1, isFinished: true };
  if (isSwinging) return { progress: 1 - Math.exp(-SWING_DAMPING * elapsed) * Math.cos(SWING_SPEED * elapsed), isFinished: false };
  return { progress: 1 - (1 - elapsed) ** 3, isFinished: false };
}

function animateCables() {
  cancelAnimationFrame(animationFrame);
  const step = (now) => {
    let isMoving = false;
    for (const cable of drawnCables.values()) {
      const { progress, isFinished } = findProgress(cable, now);
      placeCable(cable, cable.to.map((value, index) => cable.from[index] + (value - cable.from[index]) * progress));
      isMoving ||= !isFinished;
    }
    if (isMoving) animationFrame = requestAnimationFrame(step);
  };
  step(performance.now());
}

function placeCable(cable, points) {
  cable.current = points;
  const [startX, startY, firstX, firstY, secondX, secondY, endX, endY] = points;
  const shape = `M${startX} ${startY}C${firstX} ${firstY} ${secondX} ${secondY} ${endX} ${endY}`;
  for (const path of cable.paths) path.setAttribute('d', shape);
  cable.plugs[0].setAttribute('cx', startX);
  cable.plugs[0].setAttribute('cy', startY);
  cable.plugs[1].setAttribute('cx', endX);
  cable.plugs[1].setAttribute('cy', endY);
}

export function traceSource(board, sourceId) {
  const isConnected = [...drawnCables.values()].some((cable) => cable.sourceId === sourceId && !cable.isLoose);
  const tracedId = isConnected ? sourceId : null;
  board.classList.toggle('is-tracing', isConnected);
  for (const { group } of drawnCables.values()) group.classList.toggle('is-traced', group.dataset.source === tracedId);
  for (const element of board.querySelectorAll('[data-trace]')) element.classList.toggle('is-linked', element.dataset.trace === tracedId);
}

export function previewConnections(board, button, stageIds) {
  const neededIds = stageIds.filter((stageId) => findVisible(board, `[data-socket="${stageId}"]`));
  drawPreviews(board, neededIds, button.dataset.tool, (end, laneBox, boardBox) => createPreviewShape(button.getBoundingClientRect(), laneBox, boardBox, end));
  for (const stage of board.querySelectorAll('.stage')) stage.classList.toggle('is-previewed', neededIds.includes(stage.dataset.stage));
}

export function clearPreview(board) {
  for (const stage of board.querySelectorAll('.stage.is-previewed')) stage.classList.remove('is-previewed');
  if (!board.classList.contains('is-empty')) {
    board.querySelector('.previews').replaceChildren();
    return;
  }
  const stageIds = [...board.querySelectorAll('.stage[data-status="idle"]')].map(({ dataset }) => dataset.stage);
  drawPreviews(board, stageIds, '', (end, laneBox, boardBox) => {
    const start = { x: laneBox.left - boardBox.left, y: laneBox.top + laneBox.height / 2 - boardBox.top };
    return createHorizontalShape(start, end);
  });
}

function drawPreviews(board, stageIds, tool, createShape) {
  const layer = board.querySelector('.previews');
  const lane = findVisible(board, '.lane');
  const boardBox = board.getBoundingClientRect();
  layer.setAttribute('viewBox', `0 0 ${boardBox.width} ${boardBox.height}`);
  layer.dataset.tool = tool;
  layer.replaceChildren(...(lane ? stageIds : []).map((stageId) => {
    const end = findCenter(findVisible(board, `[data-socket="${stageId}"]`).getBoundingClientRect(), boardBox);
    const path = document.createElementNS(SVG_NAMESPACE, 'path');
    path.setAttribute('d', createShape(end, lane.getBoundingClientRect(), boardBox));
    return path;
  }));
}

function createPreviewShape(buttonBox, laneBox, boardBox, end) {
  const laneLeft = laneBox.left - boardBox.left;
  if (buttonBox.top < laneBox.bottom) {
    const y = buttonBox.top + buttonBox.height / 2 - boardBox.top;
    return `M${buttonBox.right - boardBox.left} ${y}H${laneLeft}${createHorizontalShape({ x: laneLeft, y }, end).replace(/^M[^C]+/, '')}`;
  }
  const center = buttonBox.left + buttonBox.width / 2 - boardBox.left;
  const gate = Math.min(laneLeft + laneBox.width / 2, Math.max(laneLeft + GATE_MARGIN, center));
  const gateY = laneBox.bottom - boardBox.top + GATE_MARGIN / 2;
  return `M${center} ${buttonBox.top - boardBox.top}V${gateY}H${gate}C${gate} ${end.y} ${gate} ${end.y} ${end.x} ${end.y}`;
}

function createHorizontalShape(start, end) {
  const middle = (start.x + end.x) / 2;
  return `M${start.x} ${start.y}C${middle} ${start.y} ${middle} ${end.y} ${end.x} ${end.y}`;
}

export function startCableDrag(sourceId, event) {
  const cables = [...drawnCables.values()].filter((cable) => cable.sourceId === sourceId && !cable.isLoose);
  pulledBy = { cables, pointerId: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
}

export function moveCableDrag(event) {
  if (pulledBy?.pointerId !== event.pointerId) return;
  const moveX = event.clientX - pulledBy.x;
  const moveY = event.clientY - pulledBy.y;
  pulledBy.distance = Math.hypot(moveX, moveY);
  for (const cable of pulledBy.cables) {
    const [startX, startY, firstX, firstY, ...rest] = cable.to;
    placeCable(cable, [startX + moveX, startY + moveY, firstX + moveX / 2, firstY + moveY / 2, ...rest]);
  }
}

export function endCableDrag(event) {
  if (pulledBy?.pointerId !== event.pointerId) return false;
  const { cables, distance } = pulledBy;
  pulledBy = null;
  const isPulled = event.type === 'pointerup' && distance >= PULL_DISTANCE;
  if (!isPulled && distance > 0) {
    for (const cable of cables) {
      cable.from = cable.current;
      cable.startedAt = performance.now();
    }
    animateCables();
  }
  return isPulled;
}
