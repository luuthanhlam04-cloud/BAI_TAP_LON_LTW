import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { z } from 'zod';
import { FormField } from '../../components/forms/FormField';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { publicRoomService, type PublicRoom } from '../../services/publicRoomService';
import { contactRequestService } from '../../services/contactRequestService';
import { formatVnd, getApiErrorMessage } from '../../utils/format';

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập họ tên').max(120),
  phone: z.string()
    .trim()
    .min(7, 'Số điện thoại chưa hợp lệ')
    .max(30, 'Số điện thoại chưa hợp lệ')
    .regex(/^[+\d\s().-]+$/, 'Số điện thoại chưa hợp lệ')
    .refine((value) => value.replace(/\D/g, '').length >= 7, 'Số điện thoại cần ít nhất 7 chữ số'),
  email: z.union([z.string().trim().email('Email chưa hợp lệ').max(254), z.literal('')]),
  message: z.string().trim().min(1, 'Vui lòng nhập nội dung liên hệ').max(2000),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export default function PublicRoomDetailPage() {
  const { id } = useParams();
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', phone: '', email: '', message: '' },
  });

  useEffect(() => {
    if (!id) {
      setError('Không tìm thấy mã phòng.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setRoom(null);
    publicRoomService.getById(id)
      .then(setRoom)
      .catch((requestError: unknown) => setError(getApiErrorMessage(requestError, 'Không tìm thấy phòng trống này.')))
      .finally(() => setLoading(false));
  }, [id]);

  const onSubmit = handleSubmit(async (values) => {
    if (!id) return;
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await contactRequestService.create({
        roomId: id,
        name: values.name,
        phone: values.phone,
        ...(values.email ? { email: values.email } : {}),
        message: values.message,
      });
      reset();
      setSuccess('Đã gửi yêu cầu liên hệ. Chủ nhà sẽ sớm phản hồi.');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể gửi yêu cầu liên hệ.'));
    } finally {
      setSubmitting(false);
    }
  });

  if (loading) return <p className="py-12 text-center text-sm text-zinc-500">Đang tải dữ liệu...</p>;
  if (!room) {
    return (
      <div className="space-y-4">
        <Alert variant="danger">{error || 'Không tìm thấy phòng.'}</Alert>
        <Link to="/rooms" className="font-medium text-teal-700 hover:underline dark:text-teal-400">Quay lại danh sách phòng</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/rooms" className="text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">← Danh sách phòng trống</Link>
      <Card>
        <CardBody>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{room.name}</h1>
          <p className="mt-1 text-zinc-500 dark:text-zinc-400">{room.propertyId.name} — {room.propertyId.address}</p>
          {room.images.length > 0 && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {room.images.map((url) => (
                <img key={url} src={url} alt={`Hình phòng ${room.name}`} className="h-56 w-full rounded-xl object-cover" />
              ))}
            </div>
          )}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <p><span className="text-zinc-500">Diện tích:</span> <strong>{room.area} m²</strong></p>
            <p><span className="text-zinc-500">Giá thuê:</span> <strong>{formatVnd(room.rentPrice)}/tháng</strong></p>
            <p><span className="text-zinc-500">Phí dịch vụ:</span> <strong>{formatVnd(room.serviceFee)}</strong></p>
          </div>
          {room.description && <p className="mt-6 whitespace-pre-line text-zinc-600 dark:text-zinc-300">{room.description}</p>}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Gửi yêu cầu liên hệ" subtitle="Để lại thông tin, chủ nhà sẽ liên hệ với bạn." />
        <CardBody>
          {error && <Alert variant="danger" className="mb-4">{error}</Alert>}
          {success && <Alert variant="success" className="mb-4">{success}</Alert>}
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Họ tên" htmlFor="contact-name" required error={errors.name?.message}>
                <Input id="contact-name" autoComplete="name" {...register('name')} hasError={Boolean(errors.name)} />
              </FormField>
              <FormField label="Số điện thoại" htmlFor="contact-phone" required error={errors.phone?.message}>
                <Input id="contact-phone" type="tel" autoComplete="tel" {...register('phone')} hasError={Boolean(errors.phone)} />
              </FormField>
            </div>
            <FormField label="Email" htmlFor="contact-email" error={errors.email?.message}>
              <Input id="contact-email" type="email" autoComplete="email" {...register('email')} hasError={Boolean(errors.email)} />
            </FormField>
            <FormField label="Nội dung" htmlFor="contact-message" required error={errors.message?.message}>
              <Textarea id="contact-message" rows={4} {...register('message')} hasError={Boolean(errors.message)} />
            </FormField>
            <Button type="submit" isLoading={submitting}>Gửi yêu cầu</Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
