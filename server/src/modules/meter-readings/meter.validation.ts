import { z } from 'zod';

const kyGhi = z.string('Kỳ ghi chỉ số phải là chuỗi').regex(
  /^\d{4}-(0[1-9]|1[0-2])$/,
  'Kỳ ghi chỉ số phải có định dạng YYYY-MM',
);
const chiSoHienTai = z.number('Chỉ số phải là số hữu hạn')
  .finite('Chỉ số phải là số hữu hạn')
  .nonnegative('Chỉ số không được âm');

// Mỗi dòng chỉ nhận mã phòng và chỉ số mới. Chỉ số trước do máy chủ tra cứu.
export const luocDoDongChiSoCongTo = z.strictObject({
  roomId: z.string('Mã phòng phải là chuỗi').regex(/^[0-9a-f]{24}$/i, 'Mã phòng không hợp lệ'),
  electricityCurrent: chiSoHienTai,
  waterCurrent: chiSoHienTai,
}, {
  error: (loi) => loi.code === 'unrecognized_keys'
    ? 'Dữ liệu ghi chỉ số có trường không được phép'
    : 'Dữ liệu ghi chỉ số phải là một đối tượng',
});

export const luocDoTaoChiSoCongTo = luocDoDongChiSoCongTo.extend({ period: kyGhi });

// Giữ từng dòng ở dạng chưa kiểm tra để một dòng sai không làm hỏng cả lô.
export const luocDoTaoNhieuChiSoCongTo = z.strictObject({
  period: kyGhi,
  readings: z.array(z.unknown(), 'Danh sách ghi chỉ số phải là một mảng'),
}, {
  error: (loi) => loi.code === 'unrecognized_keys'
    ? 'Dữ liệu ghi chỉ số hàng loạt có trường không được phép'
    : 'Dữ liệu ghi chỉ số hàng loạt phải là một đối tượng',
});
