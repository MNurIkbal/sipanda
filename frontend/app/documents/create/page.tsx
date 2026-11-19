"use client";

import React, { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { DocumentUploadForm } from "@/features/documents/DocumentUploadForm";
import { useSipandu } from "@/context/SipanduContext";
import { useRouter, usePathname } from "next/navigation";

export default function CreateDocumentPage() {
  const { currentUser, createDocument, loading } = useSipandu();
  const router = useRouter();
  const pathname = usePathname();
  const [formKey, setFormKey] = useState(0);

  // Pastikan form selalu mendapatkan instance baru yang bersih setiap kali halaman ini dibuka
  useEffect(() => {
    setFormKey(Date.now());
  }, [pathname]);

  const handleFormSubmit = async (formData: FormData): Promise<boolean> => {
    const success = await createDocument(formData);
    if (success) {
      setFormKey(Date.now());
      router.push("/documents");
      return true;
    }
    return false;
  };

  const handleCancel = () => {
    setFormKey(Date.now());
    router.push("/documents");
  };

  return (
    <DashboardLayout>
      <DocumentUploadForm
        key={formKey}
        currentUser={currentUser}
        initialData={null}
        onSubmit={handleFormSubmit}
        onCancel={handleCancel}
        loading={loading}
      />
    </DashboardLayout>
  );
}
