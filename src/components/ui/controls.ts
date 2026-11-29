/**
 * Form control classes, shared by every text input, select and textarea in the product.
 * Built from the design tokens only. Field (src/components/ui/Field.tsx) uses the same classes.
 */
export const CONTROL =
  'w-full min-h-(--control-h) min-w-0 px-[18px] font-sans text-(length:--fs-body) font-normal text-ink bg-white border border-line-strong rounded-(--radius-field) outline-none appearance-none transition-[border-color,box-shadow] duration-200 ease-[var(--ease-out)] placeholder:text-ink-3 hover:border-[rgba(11,11,12,0.4)] focus:border-ink focus:shadow-(--ring-focus) [textarea&]:min-h-[104px] [textarea&]:resize-y [textarea&]:py-4 [textarea&]:leading-[1.5]';

export const SELECT = `${CONTROL} cursor-pointer pr-12 bg-(image:--icon-chevron) bg-no-repeat bg-position-[right_18px_center]`;

export const TEXTAREA = `${CONTROL} min-h-[104px] resize-y px-[18px] py-3.5`;
