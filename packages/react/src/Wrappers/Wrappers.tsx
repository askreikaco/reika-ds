// Thin @reika-ds/react wrappers over Carbon parts that apps use most. Same props as Carbon (typed passthrough),
// one extra rds-<name> class for the DS hooks, and no new visuals: styling stays Carbon's or the rds- layer's.
// Apps import these instead of @carbon/react for the parts listed in the README Carbon -> DS table.
import type { ComponentProps } from 'react';
import {
  Accordion as CarbonAccordion,
  AccordionItem as CarbonAccordionItem,
  Button as CarbonButton,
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

export type ButtonProps = ComponentProps<typeof CarbonButton>;
export function Button({ className, ...rest }: ButtonProps) {
  return <CarbonButton {...rest} className={cx('rds-button', className)} />;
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

export type InlineNotificationProps = ComponentProps<typeof CarbonInlineNotification>;
export function InlineNotification({ className, ...rest }: InlineNotificationProps) {
  return <CarbonInlineNotification {...rest} className={cx('rds-inline-notification', className)} />;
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
