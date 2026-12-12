"use client";
import { Sheet } from "@/components/ui";
import { ProfileForm } from "@/components/profile-form";

/** Edit profile, opened as a sheet from Settings, your profile page and Dashboard. */
export function EditProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Edit profile" detent="large">
      {open && <div className="pt-1"><ProfileForm onSaved={onClose} /></div>}
    </Sheet>
  );
}
