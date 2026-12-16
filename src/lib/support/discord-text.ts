export type DiscordToken =
    | { kind: "text"; text: string }
    | { kind: "link"; url: string }
    | { kind: "user"; id: string }
    | { kind: "role"; id: string }
    | { kind: "channel"; id: string }
    | { kind: "emoji"; name: string }
    | { kind: "time"; at: number; style: string | null };

export interface DiscordMedia {
    kind: "image" | "video";
    url: string;
    name: string;
}

const TOKEN =
    /<(https?:\/\/[^\s<>]+)>|(https?:\/\/[^\s<>]+)|<@!?(\d{5,25})>|<@&(\d{5,25})>|<#(\d{5,25})>|<a?:([\w~]{1,32}):\d{5,25}>|<t:(-?\d{1,13})(?::([tTdDfFR]))?>/g;

const MEDIA_HOSTS = new Set(["cdn.discordapp.com", "media.discordapp.net"]);
const IMAGE_FILE = /\.(png|jpe?g|gif|webp)$/i;
const VIDEO_FILE = /\.(mp4|webm)$/i;

function trimUrl(raw: string): { url: string; rest: string } {
    let url = raw;
    let rest = "";
    while (url.length > 0) {
        const last = url.at(-1)!;
        if (/[.,;:!?'"]/.test(last) || (last === ")" && !url.includes("("))) {
            rest = last + rest;
            url = url.slice(0, -1);
        } else {
            break;
        }
    }
    return { url, rest };
}

export function tokenize(content: string): DiscordToken[] {
    const tokens: DiscordToken[] = [];
    const push = (text: string) => {
        if (!text) return;
        const previous = tokens.at(-1);
        if (previous?.kind === "text") previous.text += text;
        else tokens.push({ kind: "text", text });
    };
    let index = 0;
    for (const match of content.matchAll(TOKEN)) {
        const start = match.index ?? 0;
        push(content.slice(index, start));
        index = start + match[0].length;
        const [, wrapped, bare, user, role, channel, emoji, time, style] = match;
        if (wrapped) {
            tokens.push({ kind: "link", url: wrapped });
        } else if (bare) {
            const { url, rest } = trimUrl(bare);
            if (url) tokens.push({ kind: "link", url });
            push(rest);
        } else if (user) {
            tokens.push({ kind: "user", id: user });
        } else if (role) {
            tokens.push({ kind: "role", id: role });
        } else if (channel) {
            tokens.push({ kind: "channel", id: channel });
        } else if (emoji) {
            tokens.push({ kind: "emoji", name: emoji });
        } else if (time) {
            tokens.push({ kind: "time", at: Number(time) * 1000, style: style ?? null });
        }
    }
    push(content.slice(index));
    return tokens;
}

export function discordMedia(url: string): DiscordMedia | null {
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return null;
    }
    if (parsed.protocol !== "https:" || !MEDIA_HOSTS.has(parsed.hostname)) return null;
    const name = decodeURIComponent(parsed.pathname.split("/").at(-1) ?? "");
    if (IMAGE_FILE.test(parsed.pathname)) return { kind: "image", url: parsed.href, name: name || "image" };
    if (VIDEO_FILE.test(parsed.pathname)) return { kind: "video", url: parsed.href, name: name || "video" };
    return null;
}

export function formatDiscordTime(at: number, style: string | null): string {
    const date = new Date(at);
    if (Number.isNaN(date.getTime())) return "a date";
    if (style === "t") return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    if (style === "T") return date.toLocaleTimeString();
    if (style === "d") return date.toLocaleDateString();
    if (style === "D") return date.toLocaleDateString(undefined, { dateStyle: "long" });
    return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export interface MentionNames {
    users?: Map<string, string>;
}

export function tokenText(token: DiscordToken, names: MentionNames = {}): string {
    switch (token.kind) {
        case "text":
            return token.text;
        case "link":
            return token.url;
        case "user":
            return `@${names.users?.get(token.id) ?? "user"}`;
        case "role":
            return "@role";
        case "channel":
            return "#channel";
        case "emoji":
            return `:${token.name}:`;
        case "time":
            return formatDiscordTime(token.at, token.style);
    }
}

export function plainDiscordText(content: string, names: MentionNames = {}): string {
    return tokenize(content)
        .map((token) => tokenText(token, names))
        .join("");
}

export function ticketTitle(ticket: { subject: string | null | undefined; number: number }, names: MentionNames = {}): { text: string; fallback: boolean } {
    const subject = (ticket.subject ?? "").trim();
    const meaningful = tokenize(subject).some((token) => token.kind === "text" && /[\p{L}\p{N}]/u.test(token.text));
    if (!meaningful) return { text: `Ticket #${ticket.number}`, fallback: true };
    return { text: plainDiscordText(subject, names).replace(/\s+/g, " ").trim(), fallback: false };
}
