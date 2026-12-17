import { AlertTriangle, Eye, EyeOff, RotateCw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/support/api";
import { Spinner } from "@/components/support/shared";
import type { PendingImage } from "./images";

export function PendingImages({
    images,
    notice,
    staffOnly,
    player,
    disabled,
    onRemove,
    onRetry,
}: {
    images: PendingImage[];
    notice: string | null;
    staffOnly: boolean;
    player: string;
    disabled: boolean;
    onRemove: (key: string) => void;
    onRetry: (key: string) => void;
}) {
    if (images.length === 0 && !notice) return null;
    const failed = images.filter((image) => image.status === "failed");
    return (
        <div className="flex flex-col gap-1.5">
            {images.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label="Images to send">
                    {images.map((image) => (
                        <li
                            key={image.key}
                            className={cn(
                                "relative size-[72px] shrink-0 overflow-hidden rounded-md border bg-muted",
                                image.status === "failed" && "border-destructive/60",
                            )}
                        >
                            <img
                                src={image.preview}
                                alt={image.file.name || "Pasted image"}
                                className={cn("size-full object-cover", image.status !== "ready" && "opacity-50")}
                            />
                            {image.status === "uploading" && (
                                <span className="absolute inset-0 flex items-center justify-center bg-background/40">
                                    <Spinner className="size-5 text-foreground" />
                                    <progress
                                        className="absolute inset-x-1.5 bottom-1.5 h-1 w-[calc(100%-0.75rem)] accent-primary"
                                        max={1}
                                        value={image.progress ?? undefined}
                                        aria-label={`Uploading ${image.file.name || "image"}`}
                                    />
                                </span>
                            )}
                            {image.status === "failed" && (
                                <button
                                    type="button"
                                    className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-background/70 text-[11px] font-medium text-destructive"
                                    onClick={() => onRetry(image.key)}
                                    disabled={disabled}
                                    title={errorText(image.error)}
                                    aria-label={`Upload ${image.file.name || "image"} again`}
                                >
                                    <RotateCw className="size-4" aria-hidden />
                                    Retry
                                </button>
                            )}
                            <button
                                type="button"
                                className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm hover:bg-background disabled:opacity-50"
                                onClick={() => onRemove(image.key)}
                                disabled={disabled}
                                aria-label={`Remove ${image.file.name || "image"}`}
                                title="Remove"
                            >
                                <X className="size-3" aria-hidden />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {images.length > 0 && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground [&>svg]:size-3.5 [&>svg]:shrink-0">
                    {staffOnly ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                    {staffOnly ? "Only staff see these images. They never reach the player." : `${player} sees these images`}
                </p>
            )}
            {failed.length > 0 && (
                <p role="alert" className="flex items-start gap-1.5 text-xs text-destructive">
                    <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden />
                    <span>
                        {failed.length === 1 ? errorText(failed[0].error) : `${failed.length} images didn't upload.`} Retry or remove{" "}
                        {failed.length === 1 ? "it" : "them"} to send.
                    </span>
                </p>
            )}
            {notice && (
                <p role="alert" className="flex items-start gap-1.5 text-xs text-destructive">
                    <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden />
                    <span>{notice}</span>
                </p>
            )}
        </div>
    );
}
