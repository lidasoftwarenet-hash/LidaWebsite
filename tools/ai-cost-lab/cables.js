const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const ANIMATION_MILLISECONDS = 320;
const CABLE_SPACING = 7;
const HANGING_REACH = 0.34;
const HANGING_DROP = 74;
const BOARD_MARGIN = 14;
const MINIMUM_GAP = 60;
const PLUG_RADIUS = 7;

const drawnCables = new Map();
let animationFrame = null;

export function drawCables(board, stages) {
  const layer = board.querySelector('.cables');
  const boardBox = board.getBoundingClientRect();
  layer.setAttribute('viewBox', `0 0 ${boardBox.width} ${boardBox.height}`);
  const targets = createTargets(board, boardBox, stages);
  removeMissingCables(targets);
  for (const target of targets) prepareCable(layer, target);
  animateCables();
}

function createTargets(board, boardBox, stages) {
  const usedOutlets = new Map();
  return stages.flatMap(({ stageId, status, sourceId, previousSourceId }) => {
    const cableSourceId = sourceId ?? previousSourceId;
    const outlet = board.querySelector(`[data-outlet="${CSS.escape(cableSourceId ?? '')}"]`);
    const socket = board.querySelector(`[data-socket="${stageId}"]`);
    if (!outlet || !socket) return [];
    const outletBox = outlet.getBoundingClientRect();
    const socketBox = socket.getBoundingClientRect();
    const outletIndex = usedOutlets.get(cableSourceId) ?? 0;
    usedOutlets.set(cableSourceId, outletIndex + 1);
    const start = { x: outletBox.right - boardBox.left, y: outletBox.top + outletBox.height / 2 - boardBox.top + (outletIndex - 1) * CABLE_SPACING };
    const end = { x: socketBox.left - boardBox.left, y: socketBox.top + socketBox.height / 2 - boardBox.top };
    if (end.x - start.x < MINIMUM_GAP) return [];
    const isHanging = sourceId === null;
    return [{ stageId, status, tool: outlet.dataset.tool, isApi: cableSourceId.startsWith('api:'), isHanging,
      points: isHanging ? createHangingPoints(start, end, boardBox.height, outletIndex) : createPluggedPoints(start, end) }];
  });
}

function createPluggedPoints(start, end) {
  const bend = (end.x - start.x) / 2;
  return [start.x, start.y, start.x + bend, start.y, end.x - bend, end.y, end.x, end.y];
}

function createHangingPoints(start, end, boardHeight, outletIndex) {
  const reach = (end.x - start.x) * (HANGING_REACH + outletIndex * 0.1);
  const bottom = Math.min(start.y + HANGING_DROP + outletIndex * CABLE_SPACING, boardHeight - BOARD_MARGIN);
  return [start.x, start.y, start.x + reach, start.y, start.x + reach, start.y, start.x + reach, bottom];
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
  cable.from = cable.current;
  cable.to = target.points;
  cable.group.dataset.tool = target.tool;
  cable.group.dataset.status = target.status;
  cable.group.classList.toggle('is-api', target.isApi);
  cable.group.classList.toggle('is-hanging', target.isHanging);
}

function createCable(layer, target) {
  const group = document.createElementNS(SVG_NAMESPACE, 'g');
  const path = document.createElementNS(SVG_NAMESPACE, 'path');
  const plug = document.createElementNS(SVG_NAMESPACE, 'circle');
  plug.setAttribute('r', PLUG_RADIUS);
  group.append(path, plug);
  layer.append(group);
  const cable = { group, path, plug, current: target.points, from: target.points, to: target.points };
  drawnCables.set(target.stageId, cable);
  return cable;
}

function animateCables() {
  cancelAnimationFrame(animationFrame);
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const startedAt = performance.now();
  const step = (now) => {
    const elapsed = isStill ? 1 : Math.min(1, Math.max(0, now - startedAt) / ANIMATION_MILLISECONDS);
    const progress = 1 - (1 - elapsed) ** 3;
    for (const cable of drawnCables.values()) {
      placeCable(cable, cable.to.map((value, index) => cable.from[index] + (value - cable.from[index]) * progress));
    }
    if (elapsed < 1) animationFrame = requestAnimationFrame(step);
  };
  step(startedAt);
}

function placeCable(cable, points) {
  cable.current = points;
  const [startX, startY, firstX, firstY, secondX, secondY, endX, endY] = points;
  cable.path.setAttribute('d', `M${startX} ${startY}C${firstX} ${firstY} ${secondX} ${secondY} ${endX} ${endY}`);
  cable.plug.setAttribute('cx', endX);
  cable.plug.setAttribute('cy', endY);
}
