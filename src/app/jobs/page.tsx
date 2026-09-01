import { Suspense } from "react";
import Jobs from "@/pages/Jobs";

const JobsPage = () => {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    }>
      <Jobs />
    </Suspense>
  );
};

export default JobsPage;
