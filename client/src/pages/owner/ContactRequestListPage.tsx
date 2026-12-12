import { useCallback, useEffect, useState } from 'react';
import { Pagination } from '../../components/common/Pagination';
import { Table, type TableColumn } from '../../components/common/Table';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Card, CardBody } from '../../components/ui/Card';
import { contactRequestService, type ContactRequest } from '../../services/contactRequestService';
import type { PaginationMeta } from '../../types/api';
import { formatDateTimeVN, getApiErrorMessage } from '../../utils/format';

const EMPTY_META: PaginationMeta = { page: 1, limit: 10, total: 0, totalPages: 0 };

export default function ContactRequestListPage() {
  const [requests, setRequests] = useState<ContactRequest[]>([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const result = await contactRequestService.getPage({ page, limit: 10 });
      setRequests(result.items);
      if (result.meta) setMeta(result.meta);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể tải yêu cầu liên hệ.'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const columns: TableColumn<ContactRequest>[] = [
    { key: 'name', header: 'Khách hàng', render: (item) => <span className="font-medium">{item.name}</span> },
    { key: 'phone', header: 'Điện thoại', render: (item) => <a className="text-teal-700 hover:underline dark:text-teal-400" href={`tel:${item.phone}`}>{item.phone}</a> },
    { key: 'email', header: 'Email', render: (item) => item.email ?? '—' },
    { key: 'room', header: 'Phòng', render: (item) => item.roomId?.name ?? '—' },
    { key: 'property', header: 'Nhà trọ', render: (item) => item.propertyId?.name ?? '—' },
    { key: 'message', header: 'Nội dung', render: (item) => <span className="block max-w-xs truncate" title={item.message}>{item.message}</span> },
    { key: 'created', header: 'Thời gian', render: (item) => formatDateTimeVN(item.createdAt) },
  ];

  return (
    <div>
      <PageHeader title="Yêu cầu liên hệ" subtitle="Thông tin khách quan tâm đến phòng trọ của bạn." />
      {error && <Alert variant="danger" className="mb-5">{error}</Alert>}
      <Card>
        <CardBody>
          <Table
            columns={columns}
            data={requests}
            rowKey={(item) => item._id}
            isLoading={loading}
            emptyTitle="Chưa có yêu cầu liên hệ"
            emptyDescription="Yêu cầu từ khách hàng sẽ xuất hiện ở đây."
          />
          {!loading && requests.length > 0 && <Pagination meta={meta} onPageChange={setPage} />}
        </CardBody>
      </Card>
    </div>
  );
}
