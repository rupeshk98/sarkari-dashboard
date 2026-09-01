import { Suspense } from "react";
import Syllabus from "@/views/Syllabus";

const SyllabusPage = () => {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    }>
      <Syllabus />
    </Suspense>
  );
};

export default SyllabusPage;