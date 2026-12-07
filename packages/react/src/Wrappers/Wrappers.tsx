// Thin @reika-ds/react wrappers over Carbon parts that apps use most. Same props as Carbon (typed passthrough),
// one extra rds-<name> class for the DS hooks, and no new visuals: styling stays Carbon's or the rds- layer's.
// Apps import these instead of @carbon/react for the parts listed in the README Carbon -> DS table.
import type { ComponentProps } from 'react';
import {
  Accordion as CarbonAccordion,
  ActionableNotification,
  AccordionItem as CarbonAccordionItem,
  Column as CarbonColumn,
  FormLabel as CarbonFormLabel,
  Grid as CarbonGrid,
  IconButton as CarbonIconButton,
  InlineNotification as CarbonInlineNotification,
  Modal as CarbonModal,
  Search as CarbonSearch,
  Select as CarbonSelect,
  SelectItem as CarbonSelectItem,
  SkeletonText as CarbonSkeletonText,
  Stack as CarbonStack,
  Tag as CarbonTag,
  Tile as CarbonTile,
  TextInput as CarbonTextInput,
  Toggle as CarbonToggle,
} from '@carbon/react';

function cx(base: string, className?: string): string {
  return className ? `${base} ${className}` : base;
}

export type GridProps = ComponentProps<typeof CarbonGrid>;
export function Grid({ className, ...rest }: GridProps) {
  return <CarbonGrid {...rest} className={cx('rds-grid', className)} />;
}

export type ColumnProps = ComponentProps<typeof CarbonColumn>;
export function Column({ className, ...rest }: ColumnProps) {
  return <CarbonColumn {...rest} className={cx('rds-column', className)} />;
}

export type SearchProps = ComponentProps<typeof CarbonSearch>;
export function Search({ className, ...rest }: SearchProps) {
  return <CarbonSearch {...rest} className={cx('rds-search', className)} />;
}

export type FormLabelProps = ComponentProps<typeof CarbonFormLabel>;
export function FormLabel({ className, ...rest }: FormLabelProps) {
  return <CarbonFormLabel {...rest} className={cx('rds-form-label', className)} />;
}

export type StackProps = ComponentProps<typeof CarbonStack>;
export function Stack({ className, ...rest }: StackProps) {
  return <CarbonStack {...rest} className={cx('rds-stack', className)} />;
}

export type TagProps = ComponentProps<typeof CarbonTag>;
export function Tag({ className, ...rest }: TagProps) {
  return <CarbonTag {...rest} className={cx('rds-tag', className)} />;
}

export type InlineNotificationKind = 'info' | 'success' | 'warning' | 'error';
export interface InlineNotificationProps extends Omit<ComponentProps<typeof CarbonInlineNotification>, 'kind' | 'subtitle' | 'role'> {
  /** info and success announce as status; warning and error as alert. */
  kind?: InlineNotificationKind;
  /** Body text under the title. */
  text?: string;
  /** Optional action button after the text (label and handler). */
  action?: { label: string; onClick: () => void };
  /** Full-width variant: no 46rem cap, for page-wide banners. */
  wide?: boolean;
}
export function InlineNotification({ className, kind = 'info', text, action, wide = false, children, ...rest }: InlineNotificationProps) {
  const role = kind === 'warning' || kind === 'error' ? 'alert' : 'status';
  const classes = ['rds-inline-notification', wide ? 'rds-inline-notification--wide' : '', className].filter(Boolean).join(' ');
  // Carbon's InlineNotification takes no interactive children, so an action uses ActionableNotification (inline).
  if (action) {
    return (
      <ActionableNotification
        {...(rest as Record<string, unknown>)}
        kind={kind}
        role={role}
        inline
        subtitle={text}
        actionButtonLabel={action.label}
        onActionButtonClick={action.onClick}
        className={classes}
      >
        {children}
      </ActionableNotification>
    );
  }
  return (
    <CarbonInlineNotification {...rest} kind={kind} role={role} subtitle={text} className={classes}>
      {children}
    </CarbonInlineNotification>
  );
}

export type ModalProps = ComponentProps<typeof CarbonModal>;
export function Modal({ className, ...rest }: ModalProps) {
  return <CarbonModal {...rest} className={cx('rds-modal', className)} />;
}

export type SkeletonTextProps = ComponentProps<typeof CarbonSkeletonText>;
export function SkeletonText({ className, ...rest }: SkeletonTextProps) {
  return <CarbonSkeletonText {...rest} className={cx('rds-skeleton-text', className)} />;
}

export type TextInputProps = ComponentProps<typeof CarbonTextInput>;
export function TextInput({ className, ...rest }: TextInputProps) {
  return <CarbonTextInput {...rest} className={cx('rds-text-input', className)} />;
}

export type SelectProps = ComponentProps<typeof CarbonSelect>;
export function Select({ className, ...rest }: SelectProps) {
  return <CarbonSelect {...rest} className={cx('rds-select', className)} />;
}

export type SelectItemProps = ComponentProps<typeof CarbonSelectItem>;
export function SelectItem({ className, ...rest }: SelectItemProps) {
  return <CarbonSelectItem {...rest} className={cx('rds-select-item', className)} />;
}

export type TileProps = ComponentProps<typeof CarbonTile>;
export function Tile({ className, ...rest }: TileProps) {
  return <CarbonTile {...rest} className={cx('rds-tile', className)} />;
}

export type ToggleProps = ComponentProps<typeof CarbonToggle>;
export function Toggle({ className, ...rest }: ToggleProps) {
  return <CarbonToggle {...rest} className={cx('rds-toggle', className)} />;
}

export type AccordionProps = ComponentProps<typeof CarbonAccordion>;
export function Accordion({ className, ...rest }: AccordionProps) {
  return <CarbonAccordion {...rest} className={cx('rds-accordion', className)} />;
}

export type AccordionItemProps = ComponentProps<typeof CarbonAccordionItem>;
export function AccordionItem({ className, ...rest }: AccordionItemProps) {
  return <CarbonAccordionItem {...rest} className={cx('rds-accordion-item', className)} />;
}

export type IconButtonProps = ComponentProps<typeof CarbonIconButton>;
export function IconButton({ className, ...rest }: IconButtonProps) {
  return <CarbonIconButton {...rest} className={cx('rds-icon-button', className)} />;
}
