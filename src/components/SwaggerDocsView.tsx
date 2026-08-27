import React from 'react';

export const SwaggerDocsView: React.FC = () => {
  return (
    <div className="w-screen h-screen bg-[#110e24] overflow-hidden">
      <iframe
        src="/"
        title="Yomori Manga API - Swagger Documentation"
        className="w-full h-full border-0"
      />
    </div>
  );
};
