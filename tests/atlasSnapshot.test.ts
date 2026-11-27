import { expect, test } from 'bun:test';
import type { ISkillTreeData } from '../models/types/ISkillTreeData';
import { readAtlasSnapshot } from '../app/atlasSnapshot';
import { SkillTreeEvents } from '../models/SkillTreeEvents';

test('queued allocation changes remain pending through the last callback', async () => {
    const seen: boolean[] = [];
    const record = () => seen.push(SkillTreeEvents.controls.allocationPending);
    SkillTreeEvents.controls.on('pause-change', record);
    try {
        SkillTreeEvents.controls.fire('pause-change');
        expect(SkillTreeEvents.controls.allocationPending).toBe(true);
        await new Promise(resolve => setTimeout(resolve, 10));
        expect(seen).toEqual([true]);
        expect(SkillTreeEvents.controls.allocationPending).toBe(false);
    } finally { SkillTreeEvents.controls.off('pause-change', record); }
});

const version = '3.30.0-atlas';
const url = new URL('https://atlas.wraeclastledger.com/?v=3.30.0-atlas&choices=712-17864#tree');
const selected = new Map([[712, 17864]]);
const nodes = { 1: { skill: 1, classStartIndex: 0 }, 712: { skill: 712, variantEffects: [{ effect: 17864 }] } };
const tree = { getSkilledNodes: () => nodes, getDesiredNodes: () => ({}), getUndesiredNodes: () => ({}),
    getStartClass: () => 0, getAscendancyClass: () => 0, getWildwoodAscendancyClass: () => 0,
    masteryEffects: {} } as unknown as ISkillTreeData;
const read = (address = url, fragment = '#tree', spent = 1) =>
    readAtlasSnapshot(tree, selected, version, address, fragment, { spent, maximum: 150 });

test('snapshot identifies its loaded tree and excludes the free start node', () => {
    const snapshot = read();
    expect(snapshot).toEqual({ schemaVersion: 1, ready: true, treeVersion: version, url: url.href,
        pointsSpent: 1, pointsMax: 150, allocatedNodeIds: [712], choices: [{ nodeId: 712, effectId: 17864 }] });
    if (!snapshot.ready) throw new Error('expected settled snapshot');
    snapshot.allocatedNodeIds.pop();
    snapshot.choices[0].effectId = 0;
    expect(read()).toEqual(JSON.parse(JSON.stringify(read())));
    expect(read()).toMatchObject({ allocatedNodeIds: [712], choices: [{ nodeId: 712, effectId: 17864 }] });
});

test('pending allocation, stale URL, stale choices, version or count cannot produce a ready snapshot', () => {
    for (const snapshot of [read(url, ''), read(url, '#other'), read(url, '#tree', 0),
        read(new URL(url.href.replace('17864', '100'))), read(new URL(url.href.replace('3.30', '3.29')))]) {
        expect(snapshot).toEqual({ schemaVersion: 1, ready: false });
    }
});
