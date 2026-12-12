import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { FormField } from '../../components/forms/FormField';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { PageHeader } from '../../components/layout/PageHeader';
import { propertyService } from '../../services/propertyService';
import type { UploadedImage } from '../../types/api';
import { getApiErrorMessage } from '../../utils/format';

const propertySchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên nhà trọ').max(150),
  address: z.string().trim().min(1, 'Vui lòng nhập địa chỉ').max(300),
  description: z.string().trim().max(2000, 'Mô tả tối đa 2000 ký tự'),
});

type PropertyFormValues = z.infer<typeof propertySchema>;

export default function PropertyFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [images, setImages] = useState<string[]>([]);
  const [newUploads, setNewUploads] = useState<UploadedImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEdit);
  const [pageError, setPageError] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PropertyFormValues>({
    resolver: zodResolver(propertySchema),
    defaultValues: { name: '', address: '', description: '' },
  });

  useEffect(() => {
    if (!id) return;
    propertyService.getById(id)
      .then((property) => {
        reset({
          name: property.name,
          address: property.address,
          description: property.description ?? '',
        });
        setImages(property.images ?? []);
      })
      .catch((error: unknown) => setPageError(getApiErrorMessage(error, 'Không thể tải thông tin nhà trọ.')))
      .finally(() => setInitialLoading(false));
  }, [id, reset]);

  const cleanupNewUploads = async (assets: UploadedImage[]) => {
    const ids = assets.map((asset) => asset.publicId);
    if (ids.length > 0) await propertyService.cleanupImages(ids);
  };

  const onSubmit = handleSubmit(async (values) => {
    setPageError('');
    setLoading(true);
    try {
      const payload = {
        ...values,
        images,
      };
      if (id) await propertyService.update(id, payload);
      else await propertyService.create(payload);

      setNewUploads([]);
      navigate('/owner/properties');
    } catch (error) {
      let cleanupMessage = '';
      try {
        await cleanupNewUploads(newUploads);
        setNewUploads([]);
      } catch (cleanupError) {
        cleanupMessage = ` Ảnh tải lên chưa được dọn sạch: ${getApiErrorMessage(cleanupError)}.`;
      }
      setPageError(`${getApiErrorMessage(error, 'Không thể lưu nhà trọ. Vui lòng thử lại.')}${cleanupMessage}`);
    } finally {
      setLoading(false);
    }
  });

  const handleImageUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (selected.length + images.length > 5) {
      setPageError('Tổng số hình ảnh tối đa là 5.');
      return;
    }
    setUploading(true);
    setPageError('');
    try {
      const uploaded = await propertyService.uploadImages(selected);
      setImages((current) => [...current, ...uploaded.map((asset) => asset.url)]);
      setNewUploads((current) => [...current, ...uploaded]);
    } catch (error) {
      setPageError(getApiErrorMessage(error, 'Không thể tải hình ảnh lên.'));
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (url: string) => {
    setImages((current) => current.filter((image) => image !== url));
  };

  if (initialLoading) return <p className="py-12 text-center text-sm text-zinc-500">Đang tải dữ liệu...</p>;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={isEdit ? 'Chỉnh sửa nhà trọ' : 'Thêm nhà trọ'}
        subtitle="Cập nhật thông tin nhà trọ và hình ảnh."
        backTo="/owner/properties"
        backLabel="Danh sách nhà trọ"
      />
      {pageError && <Alert variant="danger" className="mb-5">{pageError}</Alert>}
      <form onSubmit={onSubmit} noValidate>
        <Card>
          <CardBody className="space-y-5">
            <FormField label="Tên nhà trọ" htmlFor="property-name" required error={errors.name?.message}>
              <Input id="property-name" {...register('name')} hasError={Boolean(errors.name)} />
            </FormField>
            <FormField label="Địa chỉ" htmlFor="property-address" required error={errors.address?.message}>
              <Input id="property-address" {...register('address')} hasError={Boolean(errors.address)} />
            </FormField>
            <FormField label="Mô tả" htmlFor="property-description" error={errors.description?.message}>
              <Textarea id="property-description" rows={4} {...register('description')} hasError={Boolean(errors.description)} />
            </FormField>
            <FormField label="Hình ảnh" htmlFor="property-images" helperText="JPG, PNG hoặc WebP; tối đa 5 ảnh, 5 MB mỗi ảnh.">
              <Input
                id="property-images"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading || images.length >= 5}
                onChange={(event) => {
                  void handleImageUpload(event.target.files);
                  event.target.value = '';
                }}
              />
              {uploading && <p className="text-xs text-zinc-500">Đang tải ảnh lên...</p>}
            </FormField>
            {images.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {images.map((url) => (
                  <div key={url} className="w-28">
                    <img src={url} alt="Ảnh nhà trọ" className="h-20 w-28 rounded-lg object-cover" />
                    <Button type="button" variant="ghost" size="sm" onClick={() => removeImage(url)}>Xóa ảnh</Button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-3 border-t border-stone-200 pt-5 dark:border-zinc-800">
              <Button type="button" variant="outline" onClick={() => navigate('/owner/properties')}>Hủy</Button>
              <Button type="submit" isLoading={loading} disabled={uploading}>Lưu nhà trọ</Button>
            </div>
          </CardBody>
        </Card>
      </form>
    </div>
  );
}
