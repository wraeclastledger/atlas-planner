import { expect, test } from 'bun:test';
import { SemVer } from 'semver';
import { atlasVersions } from '../app/atlasVersions';
import { connectionArc } from '../models/connectionArc';
import { SkillTreeData } from '../models/SkillTreeData';
import { SkillTreePreprocessors } from '../models/skill-tree/SkillTreePreprocessors';

for (const version of atlasVersions) {
    test(`${version} renders authored connections from either endpoint and preserves ordinary routes`, async () => {
        const raw = await Bun.file(`dist/data/skill-trees/${version}/SkillTree.json`).json();
        const records = Object.entries(raw.nodes as Record<string, ISkillNode>).flatMap(([from, node]) =>
            (node.connections ?? []).map(edge => ({ from, ...edge })));
        const tree = new SkillTreeData(SkillTreePreprocessors.Decode(raw, undefined), new SemVer(version));
        if (version === '3.30.0-atlas') {
            // The Chisel passive on the left of Destructive Play is due west
            // in Covens. The original 3.30 export put it below the keystone.
            const chisel = tree.nodes['62212'], keystone = tree.nodes['34384'];
            expect(chisel.y).toBeCloseTo(keystone.y, 6);
            expect(chisel.x).toBeLessThan(keystone.x);
            expect(records).toContainEqual({ from: '30254', to: '40503', orbit: 0 });
        }
        for (const { from, to, orbit, orbitX, orbitY } of records) {
            const a = tree.nodes[from], b = tree.nodes[to];
            expect(a.in).toContain(to);
            expect(b.in).toContain(from);
            const arc = connectionArc(a, b);
            expect(connectionArc(b, a)).toEqual(arc);
            if (orbitX === undefined || orbitY === undefined) {
                expect(arc).toBeUndefined();
                continue;
            }
            if (!arc) throw new Error(`Missing arc from ${from} to ${to}`);
            expect(arc.orbit).toBe(orbit + 1);
            expect(arc.x).toBe(orbitX * tree.scale);
            expect(arc.y).toBe(orbitY * tree.scale);
            expect(arc.end - arc.start).toBeGreaterThan(0);
            expect(arc.end - arc.start).toBeLessThanOrEqual(Math.PI);
            // GGG rounds exported coordinates. Both ends of the drawn span
            // must still meet the corresponding passive within one tree unit.
            const ends = [arc.start, arc.end].map(angle => ({
                x: arc.x + arc.radius * Math.cos(angle), y: arc.y + arc.radius * Math.sin(angle),
            }));
            for (const endpoint of [a, b]) {
                expect(Math.min(...ends.map(p => Math.hypot(endpoint.x - p.x, endpoint.y - p.y)))).toBeLessThan(tree.scale);
            }
        }

        const mavenCluster = tree.nodes['18900'];
        // The ordinary ring and its spoke into Destructive Play use the group layout.
        const ring = connectionArc(mavenCluster, tree.nodes['62212']);
        expect(ring?.orbit).toBe(mavenCluster.orbit);
        expect(ring?.x).toBe(mavenCluster.nodeGroup!.x * tree.scale);
        expect(ring?.y).toBe(mavenCluster.nodeGroup!.y * tree.scale);
        expect(connectionArc(tree.nodes['12302'], tree.nodes['34384'])).toBeUndefined();
    });
}
