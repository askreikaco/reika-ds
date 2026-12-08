import { useState } from 'react';
import { ContainedList } from '@carbon/react';
import {
  Avatar,
  Badge,
  CardGrid,
  Card,
  CodeSnippet,
  DataTable,
  InlineLoading,
  ListRow,
  ListRowGroupHeader,
  LogView,
  MoneyStat,
  Progress,
  Skeleton,
  Stat,
  StatGrid,
  StatGroup,
  StatusTag,
  Sparkline,
  BarChart,
  LineChart,
  DonutChart,
} from '@reika-ds/react';
import type { DataTableRow } from '@reika-ds/react';
import { Section } from './shared';

// One page with every data display part, long Vietnamese strings included (wrap test).
const LONG = 'Nguyễn Thị Hương Giang đã hoàn tất hồ sơ đăng ký tham gia chương trình hỗ trợ cộng đồng năm 2026';

const rows: DataTableRow[] = [
  { id: 'a', name: LONG, amount: '12.500.000', status: 'Đã duyệt', active: true },
  { id: 'b', name: 'Trần Văn Bình', amount: '350.000', status: 'Chờ xử lý', active: false },
  { id: 'c', name: 'Lê Thị Cúc', amount: '9.000', status: 'Từ chối', active: true },
];
const columns = [
  { key: 'name', header: 'Họ và tên', sortable: true },
  { key: 'amount', header: 'Số tiền', numeric: true, sortable: true },
  { key: 'status', header: 'Trạng thái' },
  { key: 'active', header: 'Hiện', toggle: true },
];

const logRows = [
  { id: '1', time: '09:41:02', level: 'info' as const, message: 'Đồng bộ dữ liệu bắt đầu cho toàn bộ danh sách thành viên' },
  { id: '2', time: '09:41:09', level: 'warn' as const, message: 'Một bản ghi thiếu số điện thoại, đã bỏ qua' },
  { id: '3', time: '09:42:30', level: 'error' as const, message: 'Không kết nối được máy chủ lưu trữ ảnh' },
];

export function DisplayKitPage() {
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>({ key: 'amount', dir: 'desc' });
  const [selected, setSelected] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [toggles, setToggles] = useState<Record<string, boolean>>({});
  const [selectedRow, setSelectedRow] = useState(false);

  const sorted = [...rows].sort((x, y) => {
    const a = Number(String(x.amount).replace(/\./g, ''));
    const b = Number(String(y.amount).replace(/\./g, ''));
    return sort?.dir === 'asc' ? a - b : b - a;
  });

  return (
    <>
      <Section title="DataTable: sort, select, links, row menu, toggle, column picker, pagination">
        <DataTable
          caption="Danh sách hồ sơ và số tiền"
          columns={columns}
          rows={sorted.map((r) => ({ ...r, active: toggles[r.id] ?? r.active }))}
          sort={sort}
          onSort={(key) => setSort({ key, dir: sort?.key === key && sort.dir === 'desc' ? 'asc' : 'desc' })}
          selectable
          selected={selected}
          onSelect={setSelected}
          bulkActions={[{ id: 'export', label: 'Xuất', onClick: () => {} }]}
          rowHref={(row) => `#/data-table?row=${row.id}`}
          rowMenu={() => [
            { id: 'edit', label: 'Sửa hồ sơ', onClick: () => {} },
            { id: 'del', label: 'Xóa hồ sơ', onClick: () => {}, danger: true },
          ]}
          onToggle={(id, _key, checked) => setToggles((t) => ({ ...t, [id]: checked }))}
          columnVisibility={{ hidden, onChange: setHidden }}
          stickyHeader
          pagination={{ page, pageSize: 10, total: 42, pageBase: 0, onChange: (s) => setPage(s.page) }}
        />
      </Section>

      <Section title="DataTable: empty, loading, error">
        <DataTable columns={columns} rows={[]} />
        <DataTable columns={columns} rows={[]} loading />
        <DataTable columns={columns} rows={[]} error="Không tải được danh sách hồ sơ" onRetry={() => {}} />
      </Section>

      <Section title="DataTable: phone cards (below md)">
        <DataTable columns={columns} rows={rows} phoneCards rowHref={(r) => `#/data-table?row=${r.id}`} rowMenu={() => [{ id: 'x', label: 'Mở', onClick: () => {} }]} />
      </Section>

      <Section title="ListRow: leading, badge, end, menu, action, dense, danger, ghost, details, group">
        <ContainedList label="Example list">
          <ListRow title={LONG} meta="Ghi chú: thành viên mới" leading={<Avatar name="Nguyễn Hương" shape="circle" />} badge={<StatusTag tone="ok">Đã duyệt</StatusTag>} end="12.500.000" chevron href="#/list-row" />
          <ListRow title="Lớp học buổi tối" tile leading={<Avatar name="Lớp Học" shape="crest" size="lg" />} meta="Thứ Hai, 19:00" action={{ label: 'Xem', onClick: () => {} }} />
          <ListRow title="Chọn để xuất" selectable selected={selectedRow} onSelectChange={setSelectedRow} selectLabel="Chọn để xuất" meta="Có thể chọn nhiều dòng" />
          <ListRow title="Mục ghi chú nhỏ" variant="dense" meta="Dense" menu={[{ id: 'a', label: 'Mở', onClick: () => {} }]} />
          <ListRow title="Thanh toán thất bại" variant="danger" meta="Cần xử lý" />
          <ListRow title="Xem thêm" variant="ghost" titleHref="#/list-row" />
          <ListRow title="Chi tiết hồ sơ" details={<span>{LONG}</span>} />
          <ListRowGroupHeader title="Nhóm: Tháng 12" count={2} expanded onToggle={() => {}} controls="display-kit-group" />
        </ContainedList>
      </Section>

      <Section title="Tags, badges, avatars">
        <div className="catalog__row">
          <StatusTag tone="ok">Đã duyệt</StatusTag>
          <StatusTag tone="warn">Chờ xử lý</StatusTag>
          <StatusTag tone="err">Từ chối</StatusTag>
          <StatusTag tone="info">Thông tin</StatusTag>
          <StatusTag tone="grey">Nháp</StatusTag>
          <StatusTag tone="caution">Cần xem lại trước hạn nộp</StatusTag>
          <StatusTag tone="ok" onClose={() => {}}>Có thể gỡ</StatusTag>
          <StatusTag person={{ name: 'Nguyễn Hương Giang' }} tone="info">Nguyễn Hương Giang</StatusTag>
        </div>
        <div className="catalog__row">
          <Badge count={3} label="3 thông báo mới"><button type="button" aria-label="Thông báo">!</button></Badge>
          <Badge count={120} max={99} />
          <Avatar name="Văn An Nguyễn" size="lg" />
          <Avatar name="Lê Cúc" shape="crest" />
        </div>
      </Section>

      <Section title="Stat, KPI, MoneyStat, StatGroup">
        <StatGrid cols={3}>
          <Stat label={LONG} value="1.234" sub="Đơn vị: hồ sơ" />
          <Stat label="Tổng thu" value="98,4%" variant="kpi" trend={{ dir: 'up', text: 'so với tháng trước' }} tone="success" />
          <Stat label="Quá hạn" value="7" trend={{ dir: 'down', text: 'giảm 2' }} tone="error" />
        </StatGrid>
        <MoneyStat label="Số dư quỹ hỗ trợ" amount={1234000} source="Nguồn: sổ quỹ tháng 11, đã đối chiếu" asOf="2026-12-01 09:00 (UTC+7)" />
        <StatGroup label="Ba con số tháng 11">
          <MoneyStat label="Thu" amount={9800000} source="Sổ thu" asOf="2026-12-01 09:00 (UTC+7)" />
          <MoneyStat label="Chi" amount={4300000} source="Sổ chi" asOf="2026-12-01 09:00 (UTC+7)" />
          <MoneyStat label="Tồn" amount={5500000} source="Tính từ sổ" asOf="2026-12-01 09:00 (UTC+7)" />
        </StatGroup>
      </Section>

      <Section title="Progress: meter and segmented bar">
        <Progress kind="meter" label="Hồ sơ đã hoàn tất" value={3} max={5} showCount helper={LONG} />
        <Progress kind="segments" label="Phiếu xác nhận" segments={[{ label: 'Có', value: 6, tone: 'yes' }, { label: 'Chờ', value: 3, tone: 'pending' }, { label: 'Không', value: 1, tone: 'no' }]} />
      </Section>

      <Section title="Loading: skeleton and inline loading">
        <Skeleton variant="lines" lines={3} />
        <Skeleton variant="block" height="lg" />
        <InlineLoading text="Đang lưu thay đổi" />
      </Section>

      <Section title="CardGrid and Card (clickable)">
        <CardGrid cols={4} label="Dự án">
          <Card title={LONG} href="#/card" meta="Mở hồ sơ" />
          <Card title="Dự án hai" meta="Đang chạy">Nội dung ngắn.</Card>
          <Card title="Dự án ba" meta="Đã xong" footer="Cập nhật 01/12" />
          <Card title="Dự án bốn">Nội dung.</Card>
        </CardGrid>
      </Section>

      <Section title="CodeSnippet and LogView">
        <CodeSnippet label="Lệnh ví dụ" code={'npm run build && npm test -- --run'} />
        <LogView label="Nhật ký đồng bộ" rows={logRows} />
      </Section>

      <Section title="Sparkline and charts (SVG, table fallback)">
        <div className="catalog__row">
          <Sparkline label="Xu hướng 7 ngày" values={[3, 5, 4, 6, 8, 7, 9]} />
        </div>
        <Card title="Example sparkline, fill">
          <Sparkline fill label="Example trend, full width" values={[3, 5, 4, 6, 8, 7, 9]} />
        </Card>
        <BarChart label="Số hồ sơ theo tháng" data={[{ label: 'Tháng 9', value: 12 }, { label: 'Tháng 10', value: 18 }, { label: 'Tháng 11', value: 9 }]} />
        <LineChart label="Thu và chi" xLabels={['T9', 'T10', 'T11']} series={[{ name: 'Thu', values: [4, 6, 5] }, { name: 'Chi', values: [3, 4, 6] }]} />
        <DonutChart label="Trạng thái hồ sơ" data={[{ label: 'Đã duyệt', value: 60 }, { label: 'Chờ', value: 30 }, { label: 'Từ chối', value: 10 }]} center="100" />
      </Section>

    </>
  );
}
