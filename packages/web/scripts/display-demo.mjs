// Web demo page for the data display kit: the same sections as the React catalog page (apps/catalog, "Display kit"),
// built only from the web helpers. Long Vietnamese strings test wrapping. A button switches light and dark
// (data-theme on <html>, tokens.css dark rules). Output: dist/display-demo.html, next to tokens.css and web.css.
import * as W from '../src/index.js';

const { raw } = W;
const LONG = 'Nguyễn Thị Hương Giang đã hoàn tất hồ sơ đăng ký tham gia chương trình hỗ trợ cộng đồng năm 2026';
const asOf = '2026-12-01 09:00 (UTC+7)';

function section(title, body) {
  return `<section class="demo-block"><h2 class="demo-h">${W.esc(title)}</h2><div class="demo-body">${body}</div></section>`;
}

const people = [
  { id: 'a', name: LONG, amount: '12.500.000', status: 'Đã duyệt', active: 'Có' },
  { id: 'b', name: 'Trần Văn Bình', amount: '350.000', status: 'Chờ xử lý', active: 'Không' },
  { id: 'c', name: 'Lê Thị Cúc', amount: '9.000', status: 'Từ chối', active: 'Có' },
];
const cols = [
  { key: 'name', header: 'Họ và tên', sortable: true, sort: 'desc', sortHref: '#sort-name', truncate: true },
  { key: 'amount', header: 'Số tiền', numeric: true, sortable: true, sortHref: '#sort-amount' },
  { key: 'status', header: 'Trạng thái' },
  { key: 'active', header: 'Hiện' },
];
const tableRows = people.map((p) => ({
  id: p.id,
  href: `#row-${p.id}`,
  cells: { name: { text: p.name, title: p.name }, amount: p.amount, status: raw(W.tag(p.status, { tone: p.status === 'Đã duyệt' ? 'ok' : p.status === 'Từ chối' ? 'err' : 'warn', size: 'sm' })), active: p.active },
  menu: [{ label: 'Sửa hồ sơ', value: 'edit' }, { label: 'Xóa hồ sơ', value: 'del', tone: 'danger' }],
  actions: '',
}));

function body() {
  const parts = [];
  parts.push(section('DataTable: sort, row link, row menu, sticky, server pagination (pageBase 0)',
    W.dataTable({
      id: 'demo-dt', label: 'Danh sách hồ sơ', caption: 'Danh sách hồ sơ và số tiền', columns: cols, rows: tableRows, sticky: true,
      rowMenuLabel: 'Hành động',
      pagination: { page: 0, pageSize: 10, total: 42, pageBase: 0, range: '1-10 / 42', prevHref: '#p0', nextHref: '#p1', label: 'Phân trang' },
    })));
  parts.push(section('DataTable: empty, loading, error',
    W.dataTable({ id: 'demo-e', label: 'Trống', columns: cols, rows: [], empty: { title: 'Chưa có hồ sơ', text: 'Thêm hồ sơ đầu tiên.' } }) +
    W.dataTable({ id: 'demo-l', label: 'Đang tải', columns: cols, rows: [], loading: 'Đang tải danh sách' }) +
    W.dataTable({ id: 'demo-x', label: 'Lỗi', columns: cols, rows: [], error: 'Không tải được danh sách hồ sơ' })));
  parts.push(section('Tags, badges, avatars',
    '<div class="demo-row">' + [W.tag('Đã duyệt', { tone: 'ok' }), W.tag('Chờ xử lý', { tone: 'warn' }), W.tag('Từ chối', { tone: 'err' }), W.tag('Thông tin', { tone: 'info' }),
      W.tag('Nháp', { tone: 'grey' }), W.tag('Cần xem lại trước hạn nộp', { tone: 'caution' }), W.tag('Có thể gỡ', { tone: 'ok', remove: { label: 'Gỡ Có thể gỡ' } }),
      W.tag('Nguyễn Hương Giang', { person: { name: 'Nguyễn Hương Giang' }, tone: 'info' })].join(' ') + '</div>' +
    '<div class="demo-row">' +
      W.badge(3, { label: '3 thông báo mới', children: raw( W.iconButton({ label: 'Thông báo', icon: 'flag' })) }) +
      W.badge(120, { max: 99 }) + W.avatar('Văn An Nguyễn', { size: 'lg' }) + W.avatar('Lê Cúc', { shape: 'crest' }) +
    '</div>'));
  parts.push(section('List rows: default, tile, dense, group, disclosure',
    W.list([
      { title: LONG, meta: 'Ghi chú: thành viên mới', leading: raw(W.avatar('Nguyễn Hương', {})), badges: raw(W.tag('Đã duyệt', { tone: 'ok', size: 'sm' })), trailing: '12.500.000', href: '#list-1', chevron: true },
      { title: 'Lớp học buổi tối', leadingTile: true, leading: raw(W.avatar('Lớp Học', { shape: 'crest', size: 'lg' })), meta: 'Thứ Hai, 19:00', trailing: raw(W.button('Xem', { variant: 'ghost' })), show: { chevron: false } },
      { title: 'Chọn để xuất', select: { id: 'sel-1', name: 'sel', label: 'Chọn để xuất', checked: true }, meta: 'Có thể chọn nhiều dòng', leading: '' },
      { title: 'Mục ghi chú nhỏ', density: 'dense', meta: 'Dense', action: { label: 'Tùy chọn cho Mục ghi chú nhỏ', icon: 'overflow-menu-vertical', haspopup: 'menu', controls: 'demo-menu' } },
      { title: 'Thanh toán thất bại', tone: 'danger', meta: 'Cần xử lý' },
      { title: 'Chi tiết hồ sơ', disclosure: LONG },
    ], { label: 'Danh sách mục' }) +
    W.itemGroup({ title: 'Nhóm: Tháng 12', count: 2, items: W.list([{ title: 'Mục trong nhóm một' }, { title: 'Mục trong nhóm hai' }]) })));
  parts.push(section('Stats, KPI, money, groups',
    W.statGrid([
      W.stat({ label: LONG, value: '1.234', sub: 'Đơn vị: hồ sơ' }),
      W.stat({ label: 'Tổng thu', value: '98,4%', variant: 'kpi', trend: { dir: 'up', text: 'so với tháng trước' }, tone: 'success' }),
      W.stat({ label: 'Quá hạn', value: '7', trend: { dir: 'down', text: 'giảm 2' }, tone: 'error' }),
    ], { cols: 3 }) +
    W.moneyStat({ label: 'Số dư quỹ hỗ trợ', amount: 1234000, source: 'Nguồn: sổ quỹ tháng 11, đã đối chiếu', asOf }) +
    W.statGroup([
      W.moneyStat({ label: 'Thu', amount: 9800000, source: 'Sổ thu', asOf }),
      W.moneyStat({ label: 'Chi', amount: 4300000, source: 'Sổ chi', asOf }),
      W.moneyStat({ label: 'Tồn', amount: 5500000, source: 'Tính từ sổ', asOf }),
    ], { label: 'Ba con số tháng 11' })));
  parts.push(section('Meter and segmented bar',
    W.meter({ value: 3, max: 5, label: 'Hồ sơ đã hoàn tất', showCount: true }) +
    W.segmentBar({ label: 'Phiếu xác nhận', segments: [{ label: 'Có', value: 6, tone: 'yes' }, { label: 'Chờ', value: 3, tone: 'pending' }, { label: 'Không', value: 1, tone: 'no' }] })));
  parts.push(section('Loading',
    W.skeleton({ variant: 'lines', lines: 3 }) + W.skeleton({ variant: 'block', height: 'lg' }) + W.inlineLoading('Đang lưu thay đổi')));
  parts.push(section('Cards and timeline',
    W.cardGrid([
      raw(W.clickableCard({ href: '#card-1', title: LONG, meta: 'Mở hồ sơ' })),
      raw(W.section({ title: 'Dự án hai', count: 'Đang chạy', body: 'Nội dung ngắn.' })),
      raw(W.section({ untitled: true, label: 'Khu vực không tiêu đề', body: 'Khối không có tiêu đề.' })),
      raw(W.section({ title: 'Dự án bốn', body: 'Nội dung.' })),
    ], { cols: 4, label: 'Dự án' }) +
    W.timeline([
      { date: '1952', title: 'Kết hôn với Thị Bình', kind: 'Gia đình', body: 'Ghi chú ngắn.' },
      { date: '1960', title: 'Thư riêng', redacted: true },
      { date: '1975', title: 'Đi học xa', variant: 'dot' },
    ], { label: 'Dòng thời gian' })));
  parts.push(section('Code and log',
    W.codeSnippet('npm run build && npm test -- --run', { label: 'Lệnh ví dụ' }) +
    W.logView([
      { time: '09:41:02', level: 'info', message: 'Đồng bộ dữ liệu bắt đầu cho toàn bộ danh sách thành viên' },
      { time: '09:41:09', level: 'warn', message: 'Một bản ghi thiếu số điện thoại, đã bỏ qua' },
      { time: '09:42:30', level: 'error', message: 'Không kết nối được máy chủ lưu trữ ảnh' },
    ], { label: 'Nhật ký đồng bộ' })));
  parts.push(section('Sparkline and charts (SVG, table fallback)',
    W.sparkline([3, 5, 4, 6, 8, 7, 9], { label: 'Xu hướng 7 ngày' }) +
    W.barChart({ label: 'Số hồ sơ theo tháng', data: [{ label: 'Tháng 9', value: 12 }, { label: 'Tháng 10', value: 18 }, { label: 'Tháng 11', value: 9 }] }) +
    W.lineChart({ label: 'Thu và chi', xLabels: ['T9', 'T10', 'T11'], series: [{ name: 'Thu', values: [4, 6, 5] }, { name: 'Chi', values: [3, 4, 6] }] }) +
    W.donutChart({ label: 'Trạng thái hồ sơ', data: [{ label: 'Đã duyệt', value: 60 }, { label: 'Chờ', value: 30 }, { label: 'Từ chối', value: 10 }], center: '100' })));
  return parts.join('');
}

export function renderDisplayDemo() {
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/png" href="brand/reika-logo-light.png">
<title>@reika-ds/web display kit demo</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="reika-ds.min.css">
<link rel="stylesheet" href="web.css">
<link rel="stylesheet" href="fonts/fonts.css">
<style>
body { margin: 0; background: var(--cds-background); color: var(--cds-text-primary); font-family: 'IBM Plex Sans', system-ui, sans-serif; font-size: var(--rk-fs-3); line-height: var(--rk-lh-3); }
.demo { max-inline-size: 72rem; margin-inline: auto; padding: var(--rk-sp-05); display: grid; gap: var(--rk-sp-07); }
.demo-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--rk-sp-03); }
.demo-title { margin: 0; font-size: var(--rk-fs-5); line-height: var(--rk-lh-5); font-weight: 400; }
.demo-theme { min-block-size: var(--rk-touch-min); padding-inline: var(--rk-sp-05); border: 1px solid var(--cds-border-strong-01); background: var(--cds-layer-01); color: var(--cds-text-primary); cursor: pointer; }
.demo-block { display: grid; gap: var(--rk-sp-04); min-inline-size: 0; }
.demo-h { margin: 0; color: var(--cds-text-secondary); font-size: var(--rk-fs-1); line-height: var(--rk-lh-1); font-weight: 400; }
.demo-body { display: grid; gap: var(--rk-sp-04); min-inline-size: 0; align-items: start; justify-items: start; }
.demo-body > * { min-inline-size: 0; justify-self: stretch; }
.demo-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--rk-sp-03); }
.demo-body .rds-list, .demo-body .rds-dt, .demo-body .rds-item-group { inline-size: 100%; }
</style>
</head>
<body>
<main class="demo">
<header class="demo-top"><h1 class="demo-title">@reika-ds/web · display kit</h1><button type="button" class="demo-theme" id="theme" aria-pressed="false">Dark (g100)</button></header>
${body()}
</main>
<script>
(function () {
  var btn = document.getElementById('theme');
  btn.addEventListener('click', function () {
    var dark = document.documentElement.getAttribute('data-theme') !== 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    btn.setAttribute('aria-pressed', String(dark));
    btn.textContent = dark ? 'Light (g10)' : 'Dark (g100)';
  });
}());
</script>
</body>
</html>
`;
}
