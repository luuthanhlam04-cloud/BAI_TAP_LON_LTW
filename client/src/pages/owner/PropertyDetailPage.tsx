import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loading } from '../../components/common/Loading';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { propertyService, type Property } from '../../services/propertyService';
import { getApiErrorMessage } from '../../utils/format';

export default function PropertyDetailPage() {
  const { id } = useParams();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) {
      setError('Không tìm thấy mã nhà trọ.');
      setLoading(false);
      return;
    }
    propertyService.getById(id)
      .then(setProperty)
      .catch((requestError: unknown) => setError(getApiErrorMessage(requestError, 'Không thể tải thông tin nhà trọ.')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loading />;
  if (error || !property) return <Alert variant="danger">{error || 'Không tìm thấy nhà trọ.'}</Alert>;

  const propertyId = property.id || property._id || '';
  return (
    <div>
      <PageHeader
        title={property.name}
        subtitle="Thông tin nhà trọ và trạng thái hoạt động."
        backTo="/owner/properties"
        backLabel="Danh sách nhà trọ"
        action={<Link to={`/owner/properties/${propertyId}/edit`}><Button>Chỉnh sửa</Button></Link>}
      />
      <Card>
        <CardBody className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Thông tin</h2>
            <Badge variant={property.isActive ? 'success' : 'neutral'} dot>
              {property.isActive ? 'Đang hoạt động' : 'Đã ngừng'}
            </Badge>
          </div>
          <p><span className="text-zinc-500">Địa chỉ:</span> <span className="text-zinc-900 dark:text-zinc-100">{property.address}</span></p>
          {property.description && <p className="whitespace-pre-line text-zinc-600 dark:text-zinc-300">{property.description}</p>}
          {property.images.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {property.images.map((image) => (
                <img key={image} src={image} alt={`Hình ${property.name}`} className="h-48 w-full rounded-xl object-cover" />
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
