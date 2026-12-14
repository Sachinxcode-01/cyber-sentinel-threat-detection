'use client';

import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/utils';

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export function TooltipContent({
  className,
  sideOffset = 6,
  ...props
}: ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        sideOffset={sideOffset}
        className={cn(
          'cs-popover-enter z-50 rounded-md border border-[#1E3133] bg-[#0B1214] px-2.5 py-1.5 text-[11px] font-medium text-[#EBF0F0] shadow-[0_8px_24px_rgba(0,0,0,0.75)]',
          className,
        )}
        {...props}
      />
    </TooltipPrimitive.Portal>
  );
}
