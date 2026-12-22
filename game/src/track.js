import { CONTROL_POINTS, TRACK_HALF, SHORTCUT } from './config.js';

function catmullRomSpline(pts, samples) {
    const len = pts.length;
    const result = [];
    for (let i = 0; i < samples; i++) {
        const tTotal = i / samples;
        const scaled = tTotal * len;
        const curr = Math.floor(scaled);
        const localT = scaled - curr;

        const p0 = pts[(curr - 1 + len) % len];
        const p1 = pts[curr % len];
        const p2 = pts[(curr + 1) % len];
        const p3 = pts[(curr + 2) % len];

        const tt = localT * localT;
        const ttt = tt * localT;

        const qx = 0.5 * ((2 * p1.x) +
            (-p0.x + p2.x) * localT +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * tt +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * ttt);

        const qy = 0.5 * ((2 * p1.y) +
            (-p0.y + p2.y) * localT +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * tt +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * ttt);

        result.push({ x: qx, y: qy });
    }
    return result;
}

export function buildTrack() {
    const rawPts = catmullRomSpline(CONTROL_POINTS.map(p=>({x:p[0],y:p[1]})), 900);
    const count = rawPts.length;
    const pts = [];
    let totalLength = 0;

    const dsList = [];
    for (let i = 0; i < count; i++) {
        const pCurr = rawPts[i];
        const pNext = rawPts[(i + 1) % count];
        const dx = pNext.x - pCurr.x;
        const dy = pNext.y - pCurr.y;
        const ds = Math.hypot(dx, dy);
        dsList.push(ds);
        totalLength += ds;
    }

    let currentS = 0;
    for (let i = 0; i < count; i++) {
        const pCurr = rawPts[i];
        const pNext = rawPts[(i + 1) % count];
        const dx = pNext.x - pCurr.x;
        const dy = pNext.y - pCurr.y;
        const ds = dsList[i];

        let tx = 0, ty = 0;
        if (ds > 0.0001) {
            tx = dx / ds;
            ty = dy / ds;
        }

        const nx = -ty;
        const ny = tx;

        pts.push({
            x: pCurr.x,
            y: pCurr.y,
            tx: tx,
            ty: ty,
            nx: nx,
            ny: ny,
            s: currentS
        });

        currentS += ds;
    }

    const track = { pts: pts, length: totalLength, shortcutCache: null };
    return track;
}

export function pointAt(track, s, lat = 0) {
    const len = track.length;
    let normS = s % len;
    if (normS < 0) normS += len;

    const pts = track.pts;
    const count = pts.length;

    let low = 0;
    let high = count - 1;
    let idx = 0;

    while (low <= high) {
        const mid = (low + high) >> 1;
        if (pts[mid].s <= normS) {
            idx = mid;
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }

    const p1 = pts[idx];
    const p2 = pts[(idx + 1) % count];

    let segLen = p2.s - p1.s;
    if (idx === count - 1) {
        segLen = track.length - p1.s;
    }

    let t = 0;
    if (segLen > 0.0001) {
        t = (normS - p1.s) / segLen;
    }
    if (t < 0) t = 0;
    if (t > 1) t = 1;

    const x = p1.x + (p2.x - p1.x) * t;
    const y = p1.y + (p2.y - p1.y) * t;
    const tx = p1.tx + (p2.tx - p1.tx) * t;
    const ty = p1.ty + (p2.ty - p1.ty) * t;
    const nx = p1.nx + (p2.nx - p1.nx) * t;
    const ny = p1.ny + (p2.ny - p1.ny) * t;

    const lenT = Math.hypot(tx, ty);
    const utx = lenT > 0 ? tx / lenT : 1;
    const uty = lenT > 0 ? ty / lenT : 0;

    const lenN = Math.hypot(nx, ny);
    const unx = lenN > 0 ? nx / lenN : 0;
    const uny = lenN > 0 ? ny / lenN : 1;

    const finalX = x + unx * lat;
    const finalY = y + uny * lat;
    const angle = Math.atan2(uty, utx);

    return {
        x: finalX,
        y: finalY,
        tx: utx,
        ty: uty,
        nx: unx,
        ny: uny,
        angle: angle
    };
}

export function nearest(track, x, y, hintIdx) {
    const pts = track.pts;
    const count = pts.length;
    let bestIdx = hintIdx !== undefined && hintIdx >= 0 && hintIdx < count ? hintIdx : 0;
    let bestDistSq = Infinity;
    let bestS = 0;
    let bestLat = 0;

    const searchWindow = 90;
    for (let i = -searchWindow; i <= searchWindow; i++) {
        const idx = (bestIdx + i + count) % count;
        const p = pts[idx];
        const dx = x - p.x;
        const dy = y - p.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < bestDistSq) {
            bestDistSq = distSq;
            bestIdx = idx;
        }
    }

    const fallbackStep = Math.max(1, Math.floor(count / 30));
    for (let i = 0; i < count; i += fallbackStep) {
        const p = pts[i];
        const dx = x - p.x;
        const dy = y - p.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < bestDistSq) {
            bestDistSq = distSq;
            bestIdx = i;
        }
    }

    const p1 = pts[bestIdx];
    const p2 = pts[(bestIdx + 1) % count];
    const p0 = pts[(bestIdx - 1 + count) % count];

    const v1x = p2.x - p1.x;
    const v1y = p2.y - p1.y;
    const px = x - p1.x;
    const py = y - p1.y;
    const v1LenSq = v1x * v1x + v1y * v1y;
    let t = 0;
    if (v1LenSq > 0.0001) {
        t = (px * v1x + py * v1y) / v1LenSq;
    }
    if (t < 0) t = 0;
    if (t > 1) t = 1;

    const projX = p1.x + v1x * t;
    const projY = p1.y + v1y * t;
    const dist = Math.hypot(x - projX, y - projY);

    const nx = p1.nx + (p2.nx - p1.nx) * t;
    const ny = p1.ny + (p2.ny - p1.ny) * t;
    const lat = (x - projX) * nx + (y - projY) * ny;

    bestS = p1.s + t * (p2.s > p1.s ? (p2.s - p1.s) : (track.length - p1.s + p2.s));
    if (bestS >= track.length) bestS -= track.length;

    return {
        idx: bestIdx,
        s: bestS,
        lat: lat,
        dist: dist
    };
}

function getShortcutSegment(track) {
    if (track.shortcutCache) return track.shortcutCache;
    const aPt = pointAt(track, SHORTCUT.aF * track.length, 0);
    const bPt = pointAt(track, SHORTCUT.bF * track.length, 0);
    track.shortcutCache = { x1: aPt.x, y1: aPt.y, x2: bPt.x, y2: bPt.y };
    return track.shortcutCache;
}

export function surfaceAt(track, x, y, near) {
    if (near.dist <= TRACK_HALF) {
        return 'road';
    }

    const sc = getShortcutSegment(track);
    const dx = sc.x2 - sc.x1;
    const dy = sc.y2 - sc.y1;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 0.0001) {
        t = ((x - sc.x1) * dx + (y - sc.y1) * dy) / lenSq;
    }
    if (t < 0) t = 0;
    if (t > 1) t = 1;
    const projX = sc.x1 + dx * t;
    const projY = sc.y1 + dy * t;
    const distToShortcut = Math.hypot(x - projX, y - projY);

    if (distToShortcut < SHORTCUT.width) {
        return 'dirt';
    }

    return 'grass';
}

export function curvatureAt(track, s) {
    const aheadDist = 50;
    const p1 = pointAt(track, s, 0);
    const p2 = pointAt(track, s + aheadDist, 0);

    const dot = p1.tx * p2.tx + p1.ty * p2.ty;
    const clampedDot = Math.max(-1, Math.min(1, dot));
    const angleDiff = Math.acos(clampedDot);

    const sharpness = Math.min(1, angleDiff / (Math.PI * 0.5));
    return sharpness;
}
