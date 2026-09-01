import { Suspense } from "react";
import Blogs from "@/views/Blogs";

const BlogsPage = () => {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    }>
      <Blogs />
    </Suspense>
  );
};

export default BlogsPage;
