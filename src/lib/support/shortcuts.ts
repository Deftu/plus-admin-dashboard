import { useEffect, useRef } from "react";

export function isTyping(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target.isContentEditable) return true;
    const tag = target.tagName;
    if (tag === "TEXTAREA" || tag === "SELECT") return true;
    if (tag === "INPUT") {
        const type = (target as HTMLInputElement).type;
        return !["checkbox", "radio", "button", "submit", "reset", "range"].includes(type);
    }
    return target.closest("[role=combobox], [role=listbox], [cmdk-input]") !== null;
}

export function dialogOpen(): boolean {
    return document.querySelector("[role=dialog][data-state=open], [role=alertdialog][data-state=open]") !== null;
}

export const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

export const MOD_KEY = IS_MAC ? "⌃" : "Alt";

export const SEND_KEY = IS_MAC ? "⌘" : "Ctrl";

export function modKeys(key: string): string[] {
    return [MOD_KEY, key.toUpperCase()];
}

export function modShortcut(key: string): string {
    return `${IS_MAC ? "Control" : "Alt"}+${key.toUpperCase()}`;
}

export function modHint(key: string): string {
    return IS_MAC ? `⌃${key.toUpperCase()}` : `Alt+${key.toUpperCase()}`;
}

function letterCode(key: string): string | null {
    return /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : null;
}

function matchesBare(event: KeyboardEvent, key: string): boolean {
    if (event.ctrlKey || event.metaKey || event.altKey) return false;
    if (event.key === key) return true;
    const code = letterCode(key);
    if (!code || event.shiftKey) return false;
    if (event.key.toLowerCase() === key.toLowerCase()) return true;
    return !/^[a-z]$/i.test(event.key) && event.code === code;
}

function matchesModifier(event: KeyboardEvent, key: string): boolean {
    const code = letterCode(key);
    if (!code || event.code !== code || event.metaKey || event.shiftKey) return false;
    return IS_MAC ? event.ctrlKey && !event.altKey : event.altKey && !event.ctrlKey;
}

export function useShortcut(
    key: string,
    handler: (event: KeyboardEvent) => void,
    options: { enabled?: boolean; inDialog?: boolean; modifier?: boolean } = {},
) {
    const latest = useRef(handler);
    latest.current = handler;
    const enabled = options.enabled ?? true;
    const inDialog = options.inDialog ?? false;
    const modifier = options.modifier ?? false;
    useEffect(() => {
        if (!enabled) return;
        const listener = (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.isComposing) return;
            if (modifier) {
                if (!matchesModifier(event, key)) return;
            } else {
                if (!matchesBare(event, key)) return;
                if (isTyping(event.target)) return;
            }
            if (!inDialog && dialogOpen()) return;
            event.preventDefault();
            latest.current(event);
        };
        window.addEventListener("keydown", listener);
        return () => window.removeEventListener("keydown", listener);
    }, [key, enabled, inDialog, modifier]);
}

export interface ShortcutGroup {
    title: string;
    rows: { label: string; keys: string[]; alt?: string[] }[];
}

export const SHORTCUT_GROUPS: ShortcutGroup[][] = [
    [
        {
            title: "Queue",
            rows: [
                { label: "Next ticket", keys: ["j"] },
                { label: "Previous ticket", keys: ["k"] },
                { label: "Open the selected ticket", keys: ["Enter"] },
                { label: "Claim", keys: ["c"] },
            ],
        },
        {
            title: "General",
            rows: [
                { label: "Show shortcuts", keys: ["?"] },
                { label: "Close a sheet or dialog", keys: ["Esc"] },
            ],
        },
    ],
    [
        {
            title: "Ticket",
            rows: [
                { label: "Reply", keys: ["r"], alt: modKeys("r") },
                { label: "Internal note", keys: ["n"], alt: modKeys("n") },
                { label: "Whisper to Frost", keys: ["w"], alt: modKeys("w") },
                { label: "Resolve", keys: ["e"] },
                { label: "Claim", keys: ["c"] },
            ],
        },
        {
            title: "In the reply box",
            rows: [
                { label: "Pick a macro", keys: ["/"] },
                { label: "Mention staff in a note", keys: ["@"] },
                { label: "Send", keys: [SEND_KEY, "Enter"] },
                { label: "Send and resolve", keys: [SEND_KEY, "Shift", "Enter"] },
                { label: "New line", keys: ["Enter"] },
                { label: "Leave the box", keys: ["Esc"] },
            ],
        },
    ],
];

export const SHORTCUTS: { keys: string[]; label: string; where: string }[] = SHORTCUT_GROUPS.flat().flatMap((group) =>
    group.rows.map((row) => ({ keys: row.keys, label: row.label, where: group.title })),
);
