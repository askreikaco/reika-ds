import type { ComponentType } from 'react';
import { AppShellPage } from './pages/AppShellPage';
import { CardPage } from './pages/CardPage';
import { ChartCardPage } from './pages/ChartCardPage';
import { ChoiceControlPage } from './pages/ChoiceControlPage';
import { DataGridPage } from './pages/DataGridPage';
import { DataTablePage } from './pages/DataTablePage';
import { FieldPage } from './pages/FieldPage';
import { FormsPage } from './pages/FormsPage';
import { LabelValuePage } from './pages/LabelValuePage';
import { NumCellPage } from './pages/NumCellPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsGroupPage } from './pages/SettingsGroupPage';
import { ThumbPage } from './pages/ThumbPage';
import { IconSquarePage } from './pages/IconSquarePage';
import { TipPage } from './pages/TipPage';
import { ListRowPage } from './pages/ListRowPage';
import { PageHeaderPage } from './pages/PageHeaderPage';
import { StatPage } from './pages/StatPage';
import { StateBlockPage } from './pages/StateBlockPage';
import { SheetPage } from './pages/SheetPage';
import { StatusTagPage } from './pages/StatusTagPage';
import { ToolbarPage } from './pages/ToolbarPage';
import { MoreListPage } from './pages/MoreListPage';
import { CarbonPartsPage } from './pages/CarbonPartsPage';
import { MenuPage, PublicFramePage, RecordHeaderPage, StatesPage } from './pages/Shell2Pages';
import { DisplayKitPage } from './pages/DisplayKitPage';
import { ButtonsPage } from './pages/ButtonsPage';
import { PersonHeaderPage } from './pages/PersonHeaderPage';
import { FormatPage } from './pages/FormatPage';
import { ListPatternPage } from './pages/ListPatternPage';
import { TeamPatternPage } from './pages/TeamPatternPage';
import { ListPagePage } from './pages/ListPagePage';
import { DetailPagePage } from './pages/DetailPagePage';
import { PromotedPatternsPage } from './pages/PromotedPatternsPage';

export interface Route {
  slug: string;
  title: string;
  Page: ComponentType;
}

export const routes: Route[] = [
  { slug: 'status-tag', title: 'StatusTag', Page: StatusTagPage },
  { slug: 'state-block', title: 'StateBlock', Page: StateBlockPage },
  { slug: 'card', title: 'Card', Page: CardPage },
  { slug: 'stat', title: 'Stat', Page: StatPage },
  { slug: 'list-row', title: 'ListRow', Page: ListRowPage },
  { slug: 'page-header', title: 'PageHeader', Page: PageHeaderPage },
  { slug: 'app-shell', title: 'AppShell', Page: AppShellPage },
  { slug: 'toolbar', title: 'Toolbar', Page: ToolbarPage },
  { slug: 'list-pattern', title: 'List pattern (start here)', Page: ListPatternPage },
  { slug: 'team-pattern', title: 'Team pattern', Page: TeamPatternPage },
  { slug: 'more-list', title: 'MoreList', Page: MoreListPage },
  { slug: 'sheet', title: 'Sheet', Page: SheetPage },
  { slug: 'data-grid', title: 'DataGrid', Page: DataGridPage },
  { slug: 'data-table', title: 'DataTable', Page: DataTablePage },
  { slug: 'choice-control', title: 'ChoiceControl', Page: ChoiceControlPage },
  { slug: 'field', title: 'Field', Page: FieldPage },
  { slug: 'forms', title: 'Forms kit', Page: FormsPage },
  { slug: 'label-value', title: 'LabelValue', Page: LabelValuePage },
  { slug: 'settings-group', title: 'SettingsGroup', Page: SettingsGroupPage },
  { slug: 'tip', title: 'Tip', Page: TipPage },
  { slug: 'progress', title: 'Progress', Page: ProgressPage },
  { slug: 'format', title: 'Amounts, dates, status', Page: FormatPage },
  { slug: 'num-cell', title: 'NumCell', Page: NumCellPage },
  { slug: 'thumb', title: 'Thumb', Page: ThumbPage },
  { slug: 'icon-square', title: 'IconSquare', Page: IconSquarePage },
  { slug: 'chart-card', title: 'ChartCard', Page: ChartCardPage },
  { slug: 'menu', title: 'Menu and tooltip', Page: MenuPage },
  { slug: 'record-header', title: 'RecordHeader and toolbar filters', Page: RecordHeaderPage },
  { slug: 'public-frame', title: 'PublicFrame, theme, language', Page: PublicFramePage },
  { slug: 'states', title: 'States and sync', Page: StatesPage },
  { slug: 'carbon-parts', title: 'Carbon parts', Page: CarbonPartsPage },
  { slug: 'display-kit', title: 'Display kit', Page: DisplayKitPage },
  { slug: 'buttons', title: 'Buttons', Page: ButtonsPage },
  { slug: 'person-header', title: 'PersonHeader', Page: PersonHeaderPage },
  { slug: 'list-page', title: 'ListPage', Page: ListPagePage },
  { slug: 'detail-page', title: 'DetailPage', Page: DetailPagePage },
  { slug: 'promoted-patterns', title: 'Charts, calendar, inline edit, completion, chips', Page: PromotedPatternsPage },
];

// Hash routes: #/<slug>. Unknown or empty hash shows the first page.
export function routeFor(hash: string): Route {
  const slug = hash.replace(/^#\/?/, '');
  return routes.find((route) => route.slug === slug) ?? routes[0];
}
