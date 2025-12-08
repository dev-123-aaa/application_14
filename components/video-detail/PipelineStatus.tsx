"use client";

import { Check, X, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

interface PipelineStatusProps {
  status: string;
  videoStatus?: string | null;
}

// Define all statuses in order for proper progression tracking
const ALL_STATUSES = [
  "Outline in progress",
  "Outline done",
  "Sections in creation",
  "Sections in progress", // Alternative naming
  "Sections done",
  "Script Assembly",
  "Ready for Voiceover",
  "Voiceover in progress",
  "Voiceover done",
  "Images generating",
  "Video assembly",
  "Thumbnail creation",
  "Upload pending",
  "Published",
];

// Pipeline stages with their associated statuses
const PIPELINE_STAGES = [
  {
    key: "outline",
    label: "Outline",
    statuses: ["Outline in progress", "Outline done"],
  },
  {
    key: "sections",
    label: "Sections",
    statuses: ["Sections in creation", "Sections in progress", "Sections done"],
  },
  {
    key: "script",
    label: "Script",
    statuses: ["Script Assembly", "Ready for Voiceover"],
  },
  {
    key: "voiceover",
    label: "Voiceover",
    statuses: ["Voiceover in progress", "Voiceover done"],
  },
  {
    key: "images",
    label: "Images",
    statuses: ["Images generating"],
  },
  {
    key: "video-assembly",
    label: "Video Assembly",
    statuses: ["Video assembly"],
  },
  {
    key: "video-gen",
    label: "Video Generation",
    statuses: ["Section Chunking", "Rendering", "Finalizing", "Video Finished"],
  },
  {
    key: "thumbnail",
    label: "Thumbnail",
    statuses: ["Thumbnail creation"],
  },
  {
    key: "upload",
    label: "Upload",
    statuses: ["Upload pending"],
  },
  {
    key: "published",
    label: "Published",
    statuses: ["Published"],
  },
];

function normalizeStatus(status: string): string {
  return status.toLowerCase().trim();
}

function getStatusIndex(status: string): number {
  const normalized = normalizeStatus(status);
  const index = ALL_STATUSES.findIndex((s) => normalizeStatus(s) === normalized);

  // Handle alternative status names
  if (index === -1) {
    if (normalized.includes("section") && normalized.includes("progress")) {
      return ALL_STATUSES.findIndex(
        (s) => normalizeStatus(s) === "sections in creation"
      );
    }
    if (normalized.includes("outline") && normalized.includes("progress")) {
      return 0;
    }
  }

  return index;
}

function getStageStatus(
  currentStatus: string,
  videoStatus: string | null,
  stage: (typeof PIPELINE_STAGES)[0]
): "completed" | "current" | "pending" | "failed" {
  // Check for failed status
  if (normalizeStatus(currentStatus) === "failed") {
    return stage.key === "outline" ? "failed" : "pending";
  }

  // Special handling for Video Generation stage - check videoStatus
  if (stage.key === "video-gen") {
    if (!videoStatus) return "pending";

    const normalizedVideoStatus = normalizeStatus(videoStatus);

    if (normalizedVideoStatus === "video finished") {
      return "completed";
    }
    if (normalizedVideoStatus === "video failed") {
      return "failed";
    }
    if (stage.statuses.some((s) => normalizeStatus(s) === normalizedVideoStatus)) {
      return "current";
    }
    return "pending";
  }

  // For all other stages, use main status
  const currentIndex = getStatusIndex(currentStatus);

  if (currentIndex === -1) {
    // Unknown status - check if it matches any stage directly
    const normalizedCurrent = normalizeStatus(currentStatus);
    if (stage.statuses.some((s) => normalizeStatus(s) === normalizedCurrent)) {
      return "current";
    }
    return "pending";
  }

  // Find the index range for this stage
  const stageStartIndex = getStatusIndex(stage.statuses[0]);
  const stageEndIndex = getStatusIndex(stage.statuses[stage.statuses.length - 1]);

  if (stageStartIndex === -1 || stageEndIndex === -1) {
    return "pending";
  }

  // Determine stage status based on current position
  if (currentIndex > stageEndIndex) {
    return "completed";
  } else if (currentIndex >= stageStartIndex && currentIndex <= stageEndIndex) {
    return "current";
  } else {
    return "pending";
  }
}

export function PipelineStatus({ status, videoStatus }: PipelineStatusProps) {
  const stages = PIPELINE_STAGES.map((stage) => {
    const stageStatus = getStageStatus(status, videoStatus || null, stage);

    // For Video Generation stage, show the sub-status
    let displayLabel: string = stage.label;
    if (stage.key === "video-gen" && videoStatus && stageStatus === "current") {
      displayLabel = `${stage.label} (${videoStatus}...)`;
    }

    return {
      key: stage.key,
      label: stage.label,
      displayLabel,
      state: stageStatus,
    };
  });

  return (
    <div className="rounded-lg border border-zinc-800/50 bg-zinc-900/50 p-6">
      <h3 className="mb-6 text-xs font-light uppercase tracking-widest text-gray-400">
        Pipeline Status
      </h3>

      {/* Desktop: Horizontal stepper */}
      <div className="hidden lg:block">
        <div className="relative">
          {/* Connection line */}
          <div className="absolute left-0 right-0 top-4 h-0.5 bg-zinc-800" />

          <div className="relative flex justify-between">
            {stages.map((stage) => {
              const isComplete = stage.state === "completed";
              const isCurrent = stage.state === "current";
              const isPending = stage.state === "pending";
              const isStgFailed = stage.state === "failed";

              return (
                <div
                  key={stage.key}
                  className="flex flex-col items-center"
                  style={{ width: `${100 / stages.length}%` }}
                >
                  <div
                    className={cn(
                      "relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all",
                      isComplete &&
                        "border-emerald-500 bg-emerald-500/20 text-emerald-400",
                      isCurrent &&
                        "border-cyan-500 bg-cyan-500/20 text-cyan-400 shadow-lg shadow-cyan-500/20",
                      isPending && "border-zinc-700 bg-zinc-900 text-zinc-600",
                      isStgFailed && "border-red-500 bg-red-500/20 text-red-400"
                    )}
                  >
                    {isComplete ? (
                      <Check className="h-4 w-4" />
                    ) : isStgFailed ? (
                      <X className="h-4 w-4" />
                    ) : isCurrent ? (
                      <Circle className="h-3 w-3 fill-current" />
                    ) : (
                      <Circle className="h-3 w-3" />
                    )}
                  </div>
                  <span
                    className={cn(
                      "mt-2 text-center text-[10px] leading-tight",
                      isComplete && "text-emerald-400",
                      isCurrent && "font-medium text-cyan-400",
                      isPending && "text-zinc-600",
                      isStgFailed && "text-red-400"
                    )}
                  >
                    {stage.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile/Tablet: Vertical stepper */}
      <div className="lg:hidden">
        <div className="relative">
          {stages.map((stage, index) => {
            const isComplete = stage.state === "completed";
            const isCurrent = stage.state === "current";
            const isPending = stage.state === "pending";
            const isStgFailed = stage.state === "failed";
            const isLast = index === stages.length - 1;

            return (
              <div key={stage.key} className="relative flex items-start pb-6">
                {/* Vertical line */}
                {!isLast && (
                  <div
                    className={cn(
                      "absolute left-4 top-8 h-full w-0.5 -translate-x-1/2",
                      isComplete ? "bg-emerald-500/50" : "bg-zinc-800"
                    )}
                  />
                )}

                {/* Icon */}
                <div
                  className={cn(
                    "relative z-10 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all",
                    isComplete &&
                      "border-emerald-500 bg-emerald-500/20 text-emerald-400",
                    isCurrent &&
                      "border-cyan-500 bg-cyan-500/20 text-cyan-400 shadow-lg shadow-cyan-500/20",
                    isPending && "border-zinc-700 bg-zinc-900 text-zinc-600",
                    isStgFailed && "border-red-500 bg-red-500/20 text-red-400"
                  )}
                >
                  {isComplete ? (
                    <Check className="h-4 w-4" />
                  ) : isStgFailed ? (
                    <X className="h-4 w-4" />
                  ) : isCurrent ? (
                    <Circle className="h-3 w-3 fill-current" />
                  ) : (
                    <Circle className="h-3 w-3" />
                  )}
                </div>

                {/* Label */}
                <span
                  className={cn(
                    "ml-3 pt-1 text-sm",
                    isComplete && "text-emerald-400",
                    isCurrent && "font-medium text-cyan-400",
                    isPending && "text-zinc-600",
                    isStgFailed && "text-red-400"
                  )}
                >
                  {stage.displayLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Current Status Display */}
      <div className="mt-6 pt-4 border-t border-zinc-800">
        <div className="flex justify-between text-xs">
          <span className="text-zinc-500">Current Status:</span>
          <span className="text-zinc-300">{status}</span>
        </div>
        {videoStatus && (
          <div className="flex justify-between text-xs mt-1">
            <span className="text-zinc-500">Video Status:</span>
            <span className="text-zinc-300">{videoStatus}</span>
          </div>
        )}
      </div>
    </div>
  );
}
