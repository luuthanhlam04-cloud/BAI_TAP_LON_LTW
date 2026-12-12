import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loading } from '../../components/common/Loading';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatusLabel } from '../../components/common/StatusLabel';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { roomService, type Room } from '../../services/roomService';
import { formatNumberVN, formatVnd, getApiErrorMessage } from '../../utils/format';

export default function RoomDetailPage() {
  const { id } = useParams();
  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) {
      setError('Không tìm thấy mã phòng.');
      setLoading(false);
      return;
    }
    roomService.getById(id)
      .then(setRoom)
      .catch((requestError: unknown) => setError(getApiErrorMessage(requestError, 'Không thể tải thông tin phòng.')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loading />;
  if (error || !room) return <Alert variant="danger">{error || 'Không tìm thấy phòng.'}</Alert>;

  const roomId = room.id || room._id || '';
  const propertyName = typeof room.propertyId === 'object' ? room.propertyId.name : '—';
  return (
    <div>
      <PageHeader
        title={room.name}
        subtitle={`Nhà trọ: ${propertyName}`}
        backTo="/owner/rooms"
        backLabel="Danh sách phòng"
        action={<Link to={`/owner/rooms/${roomId}/edit`}><Button>Chỉnh sửa</Button></Link>}
      />
      <Card>
        <CardBody className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Thông tin phòng</h2>
            <StatusLabel status={room.status} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <p><span className="text-zinc-500">Diện tích:</span> <strong>{formatNumberVN(room.area)} m²</strong></p>
            <p><span className="text-zinc-500">Giá thuê:</span> <strong>{formatVnd(room.rentPrice)}</strong></p>
            <p><span className="text-zinc-500">Giá điện:</span> <strong>{formatVnd(room.electricityUnitPrice)}/kWh</strong></p>
            <p><span className="text-zinc-500">Giá nước:</span> <strong>{formatVnd(room.waterUnitPrice)}/m³</strong></p>
            <p><span className="text-zinc-500">Phí dịch vụ:</span> <strong>{formatVnd(room.serviceFee)}</strong></p>
          </div>
          {room.description && <p className="whitespace-pre-line text-zinc-600 dark:text-zinc-300">{room.description}</p>}
          {room.images.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {room.images.map((image) => (
                <img key={image} src={image} alt={`Hình phòng ${room.name}`} className="h-48 w-full rounded-xl object-cover" />
              ))}
            </div>
          )}
          {typeof room.propertyId === 'object' && (
            <Link to={`/owner/properties/${room.propertyId.id || room.propertyId._id}`} className="inline-block text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
              Xem nhà trọ
            </Link>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
