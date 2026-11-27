export function readable(stats: string[]): string {
    return stats.join(' / ').replace(/\[([^\]|]+)(?:\|([^\]]+))?\]/g, (_token, name, display) => display || name);
}

// A short option completes a description. Other Atlas options supply one or
// more independent modifiers and must still go through ordinary stat summing.
export function completedChoiceStats(base: string[], option: string[]): string[] | undefined {
    if (base.length !== 1 || !option.length) return;
    const description = readable(base);
    const category = /certain (?:Essences|Sacred Flora|Tormented Spirits)$/.test(description);
    if (!category && !/(?: always| affecting| of type| of class| to be| from)$/.test(description)) return;
    const label = readable(option);
    return description.split('\n').map(line => line + (category ? ': ' : ' ') + label);
}
