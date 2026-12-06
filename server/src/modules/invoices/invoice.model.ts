import { Schema, model } from 'mongoose';

const chiSoKhongAm = {
  type: Number,
  required: [true, 'Thiếu chỉ số hoặc mức sử dụng'] satisfies [true, string],
  min: [0, 'Chỉ số và mức sử dụng không được âm'],
  cast: 'Chỉ số và mức sử dụng phải là số',
  validate: { validator: Number.isFinite, message: 'Chỉ số và mức sử dụng phải là số hữu hạn' },
  immutable: true,
} as const;

const soTienDong = {
  type: Number,
  required: [true, 'Thiếu số tiền hoặc đơn giá'] satisfies [true, string],
  min: [0, 'Tiền và đơn giá không được âm'],
  cast: 'Tiền và đơn giá phải là số',
  validate: { validator: Number.isSafeInteger, message: 'Tiền và đơn giá phải là số nguyên trong phạm vi an toàn' },
  immutable: true,
} as const;

// Điện và nước lưu cả chỉ số, đơn giá và thành tiền tại lúc phát hành.
const luocDoKhoanTieuThu = new Schema({
  previous: chiSoKhongAm,
  current: chiSoKhongAm,
  usage: chiSoKhongAm,
  unitPrice: soTienDong,
  amount: soTienDong,
}, { _id: false });

const luocDoHoaDon = new Schema({
  roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: [true, 'Thiếu mã phòng'], cast: 'Mã phòng không hợp lệ' },
  contractId: { type: Schema.Types.ObjectId, ref: 'Contract', required: [true, 'Thiếu mã hợp đồng'], cast: 'Mã hợp đồng không hợp lệ' },
  tenantId: { type: Schema.Types.ObjectId, ref: 'User', required: [true, 'Thiếu mã người thuê'], cast: 'Mã người thuê không hợp lệ' },
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: [true, 'Thiếu mã chủ nhà'], cast: 'Mã chủ nhà không hợp lệ' },
  period: {
    type: String,
    required: [true, 'Thiếu kỳ hóa đơn'],
    cast: 'Kỳ hóa đơn phải là chuỗi',
    match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Kỳ hóa đơn phải có định dạng YYYY-MM'],
  },
  dueDate: { type: Date, required: [true, 'Thiếu hạn thanh toán'], cast: 'Hạn thanh toán không hợp lệ' },
  rentAmount: soTienDong,
  electricity: { type: luocDoKhoanTieuThu, required: [true, 'Thiếu dữ liệu tiền điện'], immutable: true },
  water: { type: luocDoKhoanTieuThu, required: [true, 'Thiếu dữ liệu tiền nước'], immutable: true },
  serviceFee: soTienDong,
  totalAmount: soTienDong,
  status: {
    type: String,
    enum: { values: ['UNPAID', 'PAID'], message: 'Trạng thái hóa đơn phải là UNPAID hoặc PAID' },
    required: [true, 'Thiếu trạng thái hóa đơn'],
    cast: 'Trạng thái hóa đơn phải là chuỗi',
    default: 'UNPAID',
  },
  issuedAt: { type: Date, required: [true, 'Thiếu thời điểm phát hành'], cast: 'Thời điểm phát hành không hợp lệ', default: Date.now },
}, { collection: 'invoices', timestamps: true });

// Chặn hóa đơn trùng phòng và kỳ, đồng thời hỗ trợ tra cứu theo chủ nhà và người thuê.
luocDoHoaDon.index({ roomId: 1, period: 1 }, { unique: true });
luocDoHoaDon.index({ tenantId: 1, status: 1 });
luocDoHoaDon.index({ ownerId: 1, period: 1 });
luocDoHoaDon.index({ ownerId: 1, status: 1, dueDate: 1 });

export const Invoice = model('Invoice', luocDoHoaDon);
