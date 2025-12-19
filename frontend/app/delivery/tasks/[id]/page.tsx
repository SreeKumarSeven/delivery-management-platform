'use client';

import { useTask } from '@/hooks/useDelivery';
import { useParams, useRouter } from 'next/navigation';
import { TaskDrawer } from '@/components/delivery/TaskDrawer';
import { useEffect, useState } from 'react';

export default function TaskDetailPage() {
  const params = useParams();
  const router = useRouter();
  const taskId = params.id as string;
  const [drawerOpen, setDrawerOpen] = useState(true);

  useEffect(() => {
    setDrawerOpen(true);
  }, [taskId]);

  const handleDrawerClose = () => {
    setDrawerOpen(false);
    // Navigate back to previous page or project
    router.back();
  };

  return (
    <div>
      <TaskDrawer
        taskId={taskId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />
    </div>
  );
}
