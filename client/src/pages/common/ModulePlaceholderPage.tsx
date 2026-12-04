import { Wrench } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Card, CardBody } from '../../components/ui/Card';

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
          <div className="mb-3 rounded-lg border border-stone-200 bg-stone-50 p-2.5 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-400">
            <Wrench className="h-5 w-5" />
          </div>
          <Badge variant="info" className="mb-3">
            {moduleOwner}
          </Badge>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Tính năng đang được triển khai
          </h2>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
            Khu vực này thuộc phạm vi <strong>{moduleOwner}</strong> ({handbookSection}).
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
