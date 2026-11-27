import type { SkillNode } from './SkillNode';

export interface ConnectionArc {
    orbit: number;
    x: number;
    y: number;
    radius: number;
    start: number;
    end: number;
}

export function connectionArc(a: SkillNode, b: SkillNode): ConnectionArc | undefined {
    // An explicit record is stored on one endpoint only. The renderer may
    // visit the other endpoint first, particularly in the active/path layers.
    const record = a.connections?.find(edge => edge.to === b.id)
        ?? b.connections?.find(edge => edge.to === a.id);
    let orbit: number, x: number, y: number, first: number, second: number;
    if (record) {
        if (record.orbitX === undefined || record.orbitY === undefined) return;
        // Exported connection rings omit the centre slot at orbitRadii[0].
        orbit = record.orbit + 1;
        x = record.orbitX * a.scale;
        y = record.orbitY * a.scale;
        first = Math.atan2(a.y - y, a.x - x);
        second = Math.atan2(b.y - y, b.x - x);
    } else {
        if (!a.nodeGroup || a.group !== b.group || a.orbit !== b.orbit) return;
        orbit = a.orbit;
        x = a.nodeGroup.x * a.scale;
        y = a.nodeGroup.y * a.scale;
        first = a.arc - Math.PI / 2;
        second = b.arc - Math.PI / 2;
    }
    const radius = a.orbitRadii[orbit] * a.scale;
    let start = Math.min(first, second);
    let end = Math.max(first, second);
    if (end - start >= Math.PI) [start, end] = [end, start + 2 * Math.PI];
    return { orbit, x, y, radius, start, end };
}
