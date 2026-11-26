import { SkillTreeData } from '../models/SkillTreeData';
import { SkillTreeEvents } from '../models/SkillTreeEvents';
import { SkillNode, SkillNodeStates } from '../models/SkillNode';

function readable(stats: string[]): string {
    return stats.join(' / ').replace(/\[([^\]|]+)(?:\|([^\]]+))?\]/g, (_token, name, display) => display || name);
}

export function setupAtlasChoices(tree: SkillTreeData, selected: Map<number, number>, updateStats: () => void): void {
    const panel = document.querySelector<HTMLElement>('#atlasChoices')!;
    const fields = document.querySelector<HTMLDivElement>('#atlasChoiceFields')!;
    const toggle = document.querySelector<HTMLButtonElement>('#toggleChoices')!;
    toggle.onclick = () => {
        fields.hidden = !fields.hidden;
        toggle.setAttribute('aria-expanded', String(!fields.hidden));
        toggle.setAttribute('aria-label', fields.hidden ? 'Expand Atlas choices' : 'Collapse Atlas choices');
    };
    const popup = document.createElement('section');
    popup.id = 'choicePicker';
    popup.hidden = true;
    panel.after(popup);
    let displayed: SkillNode | undefined;
    let pinned = false;
    let pointerX = 0;
    let pointerY = 0;
    let anchorX = 0;
    let anchorY = 0;
    let overNode = false;
    let closeTimer = 0;

    function onPickerOrBridge(): boolean {
        if (popup.hidden || !displayed?.is(SkillNodeStates.Active)) return false;
        const box = popup.getBoundingClientRect();
        const inside = pointerX >= box.left && pointerX <= box.right && pointerY >= box.top && pointerY <= box.bottom;
        const nearX = Math.max(box.left, Math.min(anchorX, box.right));
        const nearY = Math.max(box.top, Math.min(anchorY, box.bottom));
        return inside || (pointerX >= Math.min(anchorX, nearX) - 5 && pointerX <= Math.max(anchorX, nearX) + 5 &&
            pointerY >= Math.min(anchorY, nearY) - 5 && pointerY <= Math.max(anchorY, nearY) + 5);
    }
    function scheduleClose(): void {
        if (pinned || overNode || closeTimer || onPickerOrBridge()) return;
        closeTimer = window.setTimeout(() => {
            closeTimer = 0;
            if (!pinned && !overNode && !onPickerOrBridge()) close();
        }, 220);
    }

    function close(): void {
        clearTimeout(closeTimer);
        closeTimer = 0;
        overNode = false;
        displayed = undefined;
        pinned = false;
        popup.hidden = true;
    }
    function position(): void {
        anchorX = pointerX;
        anchorY = pointerY;
        const margin = 10;
        const top = pointerY + 12 + popup.offsetHeight <= innerHeight ? pointerY + 12 : pointerY - popup.offsetHeight - 12;
        popup.style.left = Math.max(margin, Math.min(pointerX + 12, innerWidth - popup.offsetWidth - margin)) + 'px';
        popup.style.top = Math.max(margin, top) + 'px';
    }
    function optionButton(node: SkillNode, option: IMasteryEffect, container: HTMLElement): HTMLButtonElement {
        const button = document.createElement('button');
        const current = selected.get(node.skill);
        const chosen = current === option.effect;
        button.type = 'button';
        button.dataset.option = node.skill + '-' + option.effect;
        button.setAttribute('aria-pressed', String(chosen));
        button.textContent = readable(option.stats);
        button.disabled = !node.is(SkillNodeStates.Active);
        if (chosen) button.title = 'Clear this choice';
        button.onclick = () => {
            if (chosen) selected.delete(node.skill);
            else selected.set(node.skill, option.effect);
            render();
            updateStats();
            container.querySelector<HTMLButtonElement>(`[data-option="${button.dataset.option}"]`)?.focus({ preventScroll: true });
        };
        return button;
    }
    function drawPicker(): void {
        const node = displayed;
        if (!node) return;
        const interactive = pinned || node.is(SkillNodeStates.Active);
        const heading = document.createElement('h2');
        heading.textContent = node.name;
        const description = document.createElement('p');
        description.textContent = readable(node.stats);
        const list = document.createElement('ol');
        for (const option of node.variantEffects) {
            const item = document.createElement('li');
            const row = interactive ? optionButton(node, option, popup) : document.createElement('span');
            if (!interactive) row.textContent = readable(option.stats);
            if (selected.get(node.skill) === option.effect) row.classList.add('chosen');
            item.append(row);
            list.append(item);
        }
        popup.setAttribute('role', interactive ? 'dialog' : 'tooltip');
        popup.setAttribute('aria-label', node.name);
        popup.replaceChildren(heading, description, list);
        if (interactive) {
            const dismiss = document.createElement('button');
            dismiss.textContent = '×';
            dismiss.className = 'dismiss';
            dismiss.setAttribute('aria-label', 'Close choices');
            dismiss.onclick = close;
            popup.append(dismiss);
        } else {
            const hint = document.createElement('small');
            hint.textContent = node.is(SkillNodeStates.Desired) ? 'Click again to avoid' :
                node.is(SkillNodeStates.UnDesired) ? 'Click to clear the X' : 'Click to allocate';
            popup.append(hint);
        }
        popup.hidden = false;
    }
    window.addEventListener('pointermove', event => {
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (displayed && !overNode) scheduleClose();
    }, true);
    window.addEventListener('pointerdown', event => {
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (pinned && !popup.contains(event.target as Node)) close();
    }, true);
    window.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
    window.addEventListener('blur', close);
    SkillTreeEvents.node.on('in', (node: SkillNode) => {
        if (pinned || !node.variantEffects.length || tree.nodes[node.id] !== node) return;
        if (displayed !== node) {
            if (onPickerOrBridge()) return;
            displayed = node;
            drawPicker();
            position();
        }
        overNode = true;
        if (!node.is(SkillNodeStates.Active)) position();
    });
    SkillTreeEvents.node.on('out', (node: SkillNode) => {
        if (pinned || displayed !== node) return;
        overNode = false;
        if (node.is(SkillNodeStates.Active)) scheduleClose();
        else close();
    });
    SkillTreeEvents.node.on('click', (node: SkillNode) => {
        if (!node.variantEffects.length || tree.nodes[node.id] !== node) return;
        if (!node.is(SkillNodeStates.Desired)) {
            close();
            return;
        }
        displayed = node;
        pinned = true;
        drawPicker();
        position();
        popup.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true });
    });
    const encoded = new URLSearchParams(location.search).get('choices') || '';
    for (const pair of encoded.split('.')) {
        const match = /^(\d{1,5})-(\d{1,5})$/.exec(pair);
        if (!match) continue;
        const node = tree.nodes[match[1]];
        const effect = Number(match[2]);
        if (node?.variantEffects.some(option => option.effect === effect)) selected.set(node.skill, effect);
    }

    function writeLink(): void {
        const url = new URL(location.href);
        const pairs = [...selected].sort(([a], [b]) => a - b);
        if (pairs.length) url.searchParams.set('choices', pairs.map(([id, effect]) => id + '-' + effect).join('.'));
        else url.searchParams.delete('choices');
        if (url.href !== location.href) history.replaceState(history.state, '', url);
    }

    function render(): void {
        const active = tree.getSkilledNodes();
        for (const id of selected.keys()) if (!active[id]) selected.delete(id);
        writeLink();
        const fragment = document.createDocumentFragment();
        const groups = Object.values(tree.nodes).filter(node => node.variantEffects?.length)
            .sort((a, b) => Number(Boolean(active[b.skill])) - Number(Boolean(active[a.skill])) || a.name.localeCompare(b.name));
        document.getElementById('choiceCount')!.textContent = groups.filter(node => active[node.skill]).length + ' allocated';
        for (const node of groups) {
            const group = document.createElement('fieldset');
            const title = document.createElement('legend');
            title.textContent = node.name;
            group.append(title);
            const state = document.createElement('small');
            state.textContent = !active[node.skill] ? 'Allocate on the tree to choose' :
                selected.has(node.skill) ? 'Choose another to switch, or click the selected option to clear it' : 'Choose one';
            group.append(state);
            for (const option of node.variantEffects) group.append(optionButton(node, option, fields));
            fragment.append(group);
        }
        fields.replaceChildren(fragment);
        panel.hidden = !fields.childElementCount;
        drawPicker();
    }
    render();
    SkillTreeEvents.skill_tree.on('active-nodes-update', render);
}
