import { useState, type ReactNode } from "react";
import { ExternalLink, ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { discordMedia, formatDiscordTime, tokenize, type DiscordMedia, type MentionNames } from "@/lib/support/discord-text";
import type { StaffAttachment } from "@/lib/support/types";

const LINK_REL = "noopener noreferrer";

function Mention({ children, onDark }: { children: ReactNode; onDark: boolean }) {
    return (
        <span
            className={cn(
                "rounded-[4px] px-[3px] font-medium whitespace-nowrap",
                onDark ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/12 text-primary",
            )}
        >
            {children}
        </span>
    );
}

export function RichText({ content, names, onDark = false }: { content: string; names?: MentionNames; onDark?: boolean }) {
    const tokens = tokenize(content);
    if (tokens.length === 1 && tokens[0].kind === "text") return <>{content}</>;
    return (
        <>
            {tokens.map((token, index) => {
                switch (token.kind) {
                    case "text":
                        return token.text;
                    case "link": {
                        const media = discordMedia(token.url);
                        return (
                            <a
                                key={index}
                                href={token.url}
                                target="_blank"
                                rel={LINK_REL}
                                title={token.url}
                                className="break-all underline underline-offset-2 hover:opacity-80"
                            >
                                {media ? media.name : token.url}
                            </a>
                        );
                    }
                    case "user": {
                        const name = names?.users?.get(token.id);
                        return (
                            <Mention key={index} onDark={onDark}>
                                @{name ?? "user"}
                            </Mention>
                        );
                    }
                    case "role":
                        return (
                            <Mention key={index} onDark={onDark}>
                                @role
                            </Mention>
                        );
                    case "channel":
                        return (
                            <Mention key={index} onDark={onDark}>
                                #channel
                            </Mention>
                        );
                    case "emoji":
                        return `:${token.name}:`;
                    case "time":
                        return (
                            <time key={index} dateTime={new Date(token.at).toISOString()} className="underline decoration-dotted underline-offset-2">
                                {formatDiscordTime(token.at, token.style)}
                            </time>
                        );
                }
            })}
        </>
    );
}

export function mediaLinks(content: string): DiscordMedia[] {
    const seen = new Set<string>();
    const media: DiscordMedia[] = [];
    for (const token of tokenize(content)) {
        if (token.kind !== "link") continue;
        const found = discordMedia(token.url);
        if (found && !seen.has(found.url)) {
            seen.add(found.url);
            media.push(found);
        }
    }
    return media;
}

export function onlyMedia(content: string): boolean {
    const tokens = tokenize(content);
    return (
        tokens.some((token) => token.kind === "link") &&
        tokens.every((token) => (token.kind === "link" ? discordMedia(token.url) !== null : token.kind === "text" && !token.text.trim()))
    );
}

function matchingFile(media: DiscordMedia, files: StaffAttachment[]): StaffAttachment | null {
    return files.find((file) => file.storage === "discord_ref" && file.gone_at === null && file.file_name === media.name) ?? null;
}

export function previewedFileIds(content: string, files: StaffAttachment[]): Set<string> {
    const ids = new Set<string>();
    for (const media of mediaLinks(content)) {
        if (media.kind !== "image") continue;
        const file = matchingFile(media, files);
        if (file) ids.add(file.id);
    }
    return ids;
}

function MediaItem({ media, file, onOpenFile }: { media: DiscordMedia; file: StaffAttachment | null; onOpenFile: (id: string) => void }) {
    const [failed, setFailed] = useState(false);
    const caption = (
        <a
            href={media.url}
            target="_blank"
            rel={LINK_REL}
            className="inline-flex max-w-full items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
        >
            <span className="truncate">{media.name}</span>
            <ExternalLink className="size-3 shrink-0" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
        </a>
    );
    if (failed) {
        return (
            <div className="flex flex-col gap-1 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                    <ImageOff className="size-3.5 shrink-0" aria-hidden />
                    No preview. The link may have expired.
                </span>
                {caption}
            </div>
        );
    }
    if (media.kind === "video") {
        return (
            <figure className="flex max-w-full flex-col gap-1">
                <video
                    src={media.url}
                    controls
                    preload="metadata"
                    onError={() => setFailed(true)}
                    className="max-h-72 max-w-full rounded-lg bg-muted"
                    aria-label={`Video: ${media.name}`}
                />
                <figcaption>{caption}</figcaption>
            </figure>
        );
    }
    const image = (
        <img
            src={media.url}
            alt={`Image: ${media.name}`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="block max-h-72 max-w-full rounded-lg bg-muted object-contain"
        />
    );
    return (
        <figure className="flex max-w-full flex-col gap-1">
            {file ? (
                <button
                    type="button"
                    onClick={() => onOpenFile(file.id)}
                    className="w-fit max-w-full cursor-zoom-in rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    aria-label={`Open ${media.name} in the file viewer`}
                >
                    {image}
                </button>
            ) : (
                <a
                    href={media.url}
                    target="_blank"
                    rel={LINK_REL}
                    className="w-fit max-w-full cursor-zoom-in rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                    {image}
                </a>
            )}
            <figcaption>{caption}</figcaption>
        </figure>
    );
}

export function MediaPreviews({
    content,
    files,
    onOpenFile,
}: {
    content: string;
    files: StaffAttachment[];
    onOpenFile: (id: string) => void;
}) {
    const media = mediaLinks(content);
    if (!media.length) return null;
    return (
        <div className="flex max-w-full flex-col gap-2">
            {media.map((item) => (
                <MediaItem key={item.url} media={item} file={matchingFile(item, files)} onOpenFile={onOpenFile} />
            ))}
        </div>
    );
}
