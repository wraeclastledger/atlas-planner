interface ISkillNode extends ISkillNodeV13 {
    id?: string | undefined;
    variantEffects?: IMasteryEffect[];
    connections?: { to: string; orbit: number; orbitX?: number; orbitY?: number }[];
}
