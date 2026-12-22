"use client";

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";

export interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
}

export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogBackdrop className="fixed inset-0 bg-scrim transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
      <AlertDialogContent className="fixed top-1/2 left-1/2 m-0 flex w-[calc(100vw-32px)] max-w-[360px] -translate-x-1/2 -translate-y-1/2 flex-col gap-6 rounded-dialog border border-hairline-strong bg-canvas max-h-[calc(100dvh-32px)] overflow-y-auto p-5 text-ink outline-none sm:p-7 transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 motion-reduce:transition-none">
        <div className="flex flex-col gap-2">
          <AlertDialogTitle className="text-[18px] font-bold tracking-[-0.02em] text-ink">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-[14px] leading-[1.5] text-ink-secondary">
            {description}
          </AlertDialogDescription>
        </div>
        <div className="flex items-center justify-end gap-3">
          <AlertDialogClose className="inline-flex h-10 cursor-pointer items-center justify-center rounded-control border-0 bg-transparent px-4 text-[14px] font-medium text-ink-secondary transition-colors hover:bg-tint hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            Cancel
          </AlertDialogClose>
          <AlertDialogClose
            value="confirm"
            onClick={onConfirm}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-control border-0 bg-destructive-solid px-5 text-[14px] font-medium text-destructive-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive"
          >
            {confirmLabel}
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
