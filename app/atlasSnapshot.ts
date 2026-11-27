import { SkillTreeCodec } from '../models/url-processing/SkillTreeCodec';
import type { ISkillTreeData } from '../models/types/ISkillTreeData';

export function readAtlasSnapshot(tree: ISkillTreeData, selected: ReadonlyMap<number, number>,
    version: string, url: URL, settledFragment: string, points: { spent: number; maximum: number }) {
    const loading = { schemaVersion: 1, ready: false } as const;
    if (!settledFragment || url.hash !== settledFragment || url.searchParams.get('v') !== version) return loading;

    // Use the official export's node and effect selection without invoking UI or clipboard handlers.
    const codec = new SkillTreeCodec();
    const code = codec.encodeURL(tree, true, selected);
    const allocation = codec.decode(codec.Base64ToUint8Array(code), true);
    if (allocation.nodes.length !== points.spent || allocation.extendedNodes.length) return loading;
    const choices = allocation.masteryEffects.map(([nodeId, effectId]) => ({ nodeId, effectId }))
        .sort((a, b) => a.nodeId - b.nodeId);
    const encodedChoices = choices.map(({ nodeId, effectId }) => nodeId + '-' + effectId).join('.');
    if (encodedChoices !== (url.searchParams.get('choices') ?? '')) return loading;
    return { schemaVersion: 1, ready: true, treeVersion: version, url: url.href,
        pointsSpent: points.spent, pointsMax: points.maximum, allocatedNodeIds: allocation.nodes, choices } as const;
}
