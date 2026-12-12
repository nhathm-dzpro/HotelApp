import React from 'react';

interface PlaceholderPageProps {
  title: string;
  description: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold tracking-tight text-[#172033]">{title}</h1>
      <p className="mt-1 text-sm text-[#5B677D]">{description}</p>

      <div className="mt-6 rounded-2xl border border-[#E4E9F2] bg-white p-10 text-center shadow-subtle">
        <p className="text-sm font-medium text-[#172033]">
          Phân hệ {title} sẽ được hoàn thiện chi tiết ở bước tiếp theo.
        </p>
        <p className="mt-1 text-xs text-[#8994A8]">
          Layout khung, điều hướng và phân quyền Admin đã sẵn sàng.
        </p>
      </div>
    </div>
  );
}
