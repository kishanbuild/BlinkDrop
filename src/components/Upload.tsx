"use client";

import React from "react";
import { FileUpload } from "@/components/ui/file-upload";

export default function FileUploadPanel() {
  return (
    <div className="w-full max-w-4xl mx-auto border border-blue-400/35 rounded-2xl bg-neutral-950/60 backdrop-blur-md z-20 relative">
      <FileUpload />
    </div>
  );
}
