import { expect, test } from 'bun:test';
import { SkillTreeCodec } from '../models/url-processing/SkillTreeCodec';
import { SkillTreeV6Preprocessor } from '../models/skill-tree/preprocessors/SkillTreeV6Preprocessor';

for (const [version, payload] of [
    [3, [0, 0, 0x12, 0x34]],
    [4, [0, 0, 0, 0x12, 0x34]],
    [5, [0, 0, 1, 0x12, 0x34, 0]],
] as const) {
    test(`V${version} allocation links have nodes and no planner preferences`, () => {
        const decoded = new SkillTreeCodec().decode(new Uint8Array([0, 0, 0, version, ...payload]), true);
        expect(decoded.version).toBe(version);
        expect(decoded.nodes).toEqual([0x1234]);
        expect(decoded.desiredNodes).toEqual([]);
        expect(decoded.undesiredNodes).toEqual([]);
    });
}

test('V6 to V7 keeps recorded distances and mandatory nodes', () => {
    const node = { id: 17, distance: { 21: 3 }, earliestMandatoryNode: 21 };
    const raw = { characterData: {}, groups: {}, nodes: { 17: node }, root: node };
    const upgraded = new SkillTreeV6Preprocessor().Process(raw as unknown as ISkillTreeV6);
    expect(upgraded.nodes['17'].distance).toEqual({ 21: 3 });
    expect(upgraded.nodes['17'].earliestMandatoryNode).toBe(21);
    expect(upgraded.nodes.root.earliestMandatoryNode).toBe(21);
});
