import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

const chiSoKhongAm = {
  type: Number,
  required: [true, 'Thiếu chỉ số công tơ'] satisfies [true, string],
  min: [0, 'Chỉ số công tơ không được âm'],
  cast: 'Chỉ số công tơ phải là số',
  validate: { validator: Number.isFinite, message: 'Chỉ số công tơ phải là số hữu hạn' },
} as const;

const luocDoChiSoCongTo = new Schema(
  {
    roomId: {
      type: Schema.Types.ObjectId,
      ref: 'Room',
      required: [true, 'Thiếu mã phòng'],
      cast: 'Mã phòng không hợp lệ',
    },
    contractId: {
      type: Schema.Types.ObjectId,
      ref: 'Contract',
      required: [true, 'Thiếu mã hợp đồng'],
      cast: 'Mã hợp đồng không hợp lệ',
    },
    readingType: {
      type: String,
      enum: { values: ['BASELINE', 'MONTHLY'], message: 'Loại bản ghi chỉ số phải là BASELINE hoặc MONTHLY' },
      required: [true, 'Thiếu loại bản ghi chỉ số'],
      cast: 'Loại bản ghi chỉ số phải là chuỗi',
    },
    period: { type: String, required: [true, 'Thiếu kỳ ghi chỉ số'], cast: 'Kỳ ghi chỉ số phải là chuỗi' },
    electricityPrevious: chiSoKhongAm,
    electricityCurrent: chiSoKhongAm,
    waterPrevious: chiSoKhongAm,
    waterCurrent: chiSoKhongAm,
    recordedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Thiếu mã người ghi chỉ số'],
      cast: 'Mã người ghi chỉ số không hợp lệ',
    },
    recordedAt: {
      type: Date,
      required: [true, 'Thiếu thời điểm ghi chỉ số'],
      default: Date.now,
      cast: 'Thời điểm ghi chỉ số không hợp lệ',
    },
  },
  { collection: 'meterreadings', timestamps: true },
);

type TaiLieuChiSoCongTo = HydratedDocument<InferSchemaType<typeof luocDoChiSoCongTo>>;

// Dùng kỳ BASELINE cho chỉ số gốc và kỳ YYYY-MM cho chỉ số tháng.
luocDoChiSoCongTo.path('period').validate(function (this: TaiLieuChiSoCongTo, kyGhi: string) {
  return this.readingType === 'BASELINE' ? kyGhi === 'BASELINE' : /^\d{4}-(0[1-9]|1[0-2])$/.test(kyGhi);
}, 'Kỳ ghi phải là BASELINE đối với chỉ số gốc hoặc có định dạng YYYY-MM đối với chỉ số tháng');

// Chỉ số gốc có giá trị kỳ trước bằng 0 vì hợp đồng chưa có kỳ ghi nào.
luocDoChiSoCongTo.path('electricityPrevious').validate(function (this: TaiLieuChiSoCongTo, giaTri: number) {
  return this.readingType !== 'BASELINE' || giaTri === 0;
}, 'Chỉ số điện kỳ trước phải bằng 0 khi lưu chỉ số gốc');

luocDoChiSoCongTo.path('waterPrevious').validate(function (this: TaiLieuChiSoCongTo, giaTri: number) {
  return this.readingType !== 'BASELINE' || giaTri === 0;
}, 'Chỉ số nước kỳ trước phải bằng 0 khi lưu chỉ số gốc');

// So sánh hai chỉ số của cùng công tơ để tránh lưu mức tiêu thụ âm.
luocDoChiSoCongTo.path('electricityCurrent').validate(function (this: TaiLieuChiSoCongTo, giaTri: number) {
  return giaTri >= this.electricityPrevious;
}, 'Chỉ số điện hiện tại phải lớn hơn hoặc bằng chỉ số kỳ trước');

luocDoChiSoCongTo.path('waterCurrent').validate(function (this: TaiLieuChiSoCongTo, giaTri: number) {
  return giaTri >= this.waterPrevious;
}, 'Chỉ số nước hiện tại phải lớn hơn hoặc bằng chỉ số kỳ trước');

// Mỗi hợp đồng có tối đa một bản ghi cho từng kỳ, kể cả kỳ gốc.
luocDoChiSoCongTo.index({ contractId: 1, period: 1 }, { unique: true });

export const MeterReading = model('MeterReading', luocDoChiSoCongTo);
