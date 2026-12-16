"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";

// 简单的Blog类型定义
type BlogType = {
  title: string;
  description?: string;
  cover_url?: string;
  slug?: string;
};

export default function Blog({ blog }: { blog: BlogType }) {
  return (
    <div className="group cursor-pointer">
      {blog.cover_url && (
        <div className="relative aspect-video overflow-hidden rounded-lg">
          <Image
            src={blog.cover_url}
            alt={blog.title}
            fill
            className="object-cover transition-transform group-hover:scale-105"
          />
        </div>
      )}
      <h3 className="mt-4 text-lg font-semibold">{blog.title}</h3>
      {blog.description && (
        <p className="mt-2 text-sm text-muted-foreground">{blog.description}</p>
      )}
      <div className="mt-3 flex items-center text-sm text-primary">
        Read more <ArrowRight className="ml-1 h-4 w-4" />
      </div>
    </div>
  );
}

