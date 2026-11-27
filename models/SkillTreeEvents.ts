class SkillTreeEventContainer<T extends string> {
    private events: { [event: string]: Array<Function> } = {}
    private pending = 0;
    constructor(private allocationEvents: readonly T[] = []) {}

    get allocationPending(): boolean { return this.pending > 0; }

    public on = (event: T, fn: Function) => {
        if (this.events[event] === undefined) {
            this.events[event] = new Array<Function>();
        }

        this.events[event].push(fn);
    }

    public off = (event: T, fn: Function) => {
        if (this.events[event] === undefined || this.events[event].indexOf(fn) === -1) {
            return;
        }

        this.events[event].splice(this.events[event].indexOf(fn), 1);
    }

    public fire(event: T, context?: any) {
        if (this.events[event] === undefined) {
            return;
        }
        const affectsAllocation = this.allocationEvents.includes(event);
        for (const fn of this.events[event]) {
            if (affectsAllocation) this.pending++;
            setTimeout(() => {
                try { fn(context); }
                finally { if (affectsAllocation) this.pending--; }
            }, 0);
        }
    }
}

export class SkillTreeEvents {
    public static controls = new SkillTreeEventContainer<
        | "ascendancy-class-change"
        | "wildwood-ascendancy-class-change"
        | "class-change"
        | "search-change"
        | "import-change"
        | "pause-change"
        | "increment-max-steps"
        | "decrement-max-steps"
    >(['ascendancy-class-change', 'wildwood-ascendancy-class-change', 'class-change',
        'import-change', 'pause-change', 'increment-max-steps', 'decrement-max-steps']);

    public static skill_tree = new SkillTreeEventContainer<
        | "active-nodes-update"
        | "ascendancy-class-change"
        | "wildwood-ascendancy-class-change"
        | "ascendancy-node-count-maximum"
        | "wildwood-ascendancy-node-count-maximum"
        | "ascendancy-node-count"
        | "wildwood-ascendancy-node-count"
        | "class-change"
        | "encode-url"
        | "highlighted-nodes-update"
        | "hovered-nodes-end"
        | "hovered-nodes-start"
        | "normal-node-count-maximum"
        | "normal-node-count"
        | "recalculate"
    >(['active-nodes-update', 'recalculate']);

    public static node = new SkillTreeEventContainer<
        | "click"
        | "rightclick"
        | "in"
        | "out"
    >(['click', 'rightclick']);

    public static viewport = new SkillTreeEventContainer<
        | "cancel"
        | "down"
        | "move"
        | "up"
        | "rightup"
    >();
}
