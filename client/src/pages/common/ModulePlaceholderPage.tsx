import { Wrench } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export interface ModulePlaceholderPageProps {
  title: string;
  moduleOwner: string;
  handbookSection: string;
  description: string;
}

export function ModulePlaceholderPage({
  title,
  moduleOwner,
  handbookSection,
  description,
}: ModulePlaceholderPageProps) {
  return (
    <div>
      <PageHeader title={title} subtitle={description} />
      <Card>
        <CardBody className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-3 rounded-full bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
            <Wrench className="h-6 w-6" />
          </div>
          <Badge variant="info" className="mb-3">
            {moduleOwner}
          </Badge>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Khung định tuyến Foundation đã sẵn sàng
          </h2>
          <p className="mt-1 max-w-lg text-sm text-slate-500 dark:text-slate-400">
            Màn hình này thuộc phạm vi triển khai của <strong>{moduleOwner}</strong> theo đặc tả{' '}
            <strong>{handbookSection}</strong> trong <code>docs/PROJECT_HANDBOOK_V1.1.1.md</code>.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
