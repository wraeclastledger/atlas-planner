import { expect, test } from 'bun:test';
import { completedChoiceStats } from '../app/atlasChoiceStats';

test('short choices complete their own base lines and expand game markup', () => {
    expect(completedChoiceStats(['Breach Encounters in your Maps are always'], ['Hives']))
        .toEqual(['Breach Encounters in your Maps are always Hives']);
    expect(completedChoiceStats(['[Thread|Threads] found in your Maps cannot be of type'], ['[BreachThread|Breach]']))
        .toEqual(['Threads found in your Maps cannot be of type Breach']);
    expect(completedChoiceStats(['Red Beasts are from\nAn additional Beast from'], ['The Deep']))
        .toEqual(['Red Beasts are from The Deep', 'An additional Beast from The Deep']);
    expect(completedChoiceStats(['Strongboxes are of type'], ["Arcanist's", "Artisan's"]))
        .toEqual(["Strongboxes are of type Arcanist's / Artisan's"]);
    expect(completedChoiceStats(['Chance to encounter certain Sacred Flora'], ['Vivid Roots']))
        .toEqual(['Chance to encounter certain Sacred Flora: Vivid Roots']);
    expect(completedChoiceStats(['Select a type of content to have additional chance to spawn'],
        ['Your Maps have 40% increased chance to contain a Mirror of Delirium'])).toBeUndefined();
});

test('the pinned Covens export has 19 short-label notables and 77 short options', async () => {
    const tree = await Bun.file('dist/data/skill-trees/3.30.0-atlas/SkillTree.json').json();
    const nodes = Object.values(tree.nodes as Record<string, ISkillNode>);
    const joined = nodes.map(node => (node.variantEffects ?? [])
        .filter(effect => completedChoiceStats(node.stats, effect.stats))).filter(options => options.length);
    expect(joined.length).toBe(19);
    expect(joined.flat().length).toBe(77);
});
