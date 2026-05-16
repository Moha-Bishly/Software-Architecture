import { ChangeEvent, FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { X, Camera, Loader2, Check } from 'lucide-react';
import { profileApi, type Profile } from '@/api/profile';
import { ErrorBanner } from './ErrorBanner';

interface Props {
  onClose: () => void;
}

const ROLE_LABELS: Record<string, string> = {
  Admin: 'Admin',
  PM: 'Project Manager',
  TeamMember: 'Team Member',
};

const ROLE_BADGE: Record<string, string> = {
  Admin: 'badge-admin',
  PM: 'badge-pm',
  TeamMember: 'badge-member',
};

export function ProfileModal({ onClose }: Props) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const p = await profileApi.get();
      setProfile(p);
      setName(p.name);
      setSurname(p.surname ?? '');
      setAvatar(p.avatar ?? null);
      setPreview(p.avatar ?? null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load profile');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setErr('Image must be under 2 MB'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUri = reader.result as string;
      setAvatar(dataUri);
      setPreview(dataUri);
    };
    reader.readAsDataURL(file);
  }

  function removeAvatar() {
    setAvatar('');
    setPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null); setSaving(true); setSaved(false);
    try {
      const updated = await profileApi.update({
        name: name.trim() || undefined,
        surname: surname.trim() || undefined,
        avatar: avatar !== profile?.avatar ? (avatar ?? '') : undefined,
      });
      setProfile(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  function onBackdrop(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose();
  }

  const initials = profile
    ? (profile.name[0] ?? '?').toUpperCase()
    : '?';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in"
      onClick={onBackdrop}
    >
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-dropdown animate-scale-in mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">My profile</h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          <ErrorBanner message={err} />

          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              {preview ? (
                <img src={preview} alt="Profile" className="h-20 w-20 rounded-full object-cover ring-2 ring-brand-100" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 text-2xl font-bold text-brand-700 select-none">
                  {initials}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full
                           bg-brand-600 text-white shadow-sm hover:bg-brand-700 transition-colors"
                aria-label="Change picture"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
            <div className="flex gap-3 text-xs">
              <button type="button" onClick={() => fileRef.current?.click()} className="text-brand-600 hover:underline">
                Upload photo
              </button>
              {preview && (
                <>
                  <span className="text-slate-300">·</span>
                  <button type="button" onClick={removeAvatar} className="text-rose-500 hover:underline">Remove</button>
                </>
              )}
            </div>
          </div>

          {/* Role / email info */}
          {profile && (
            <div className="rounded-xl bg-slate-50 px-4 py-3 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Email</span>
                <span className="font-medium text-slate-800">{profile.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Role</span>
                <span className={ROLE_BADGE[profile.role] ?? 'badge'}>{ROLE_LABELS[profile.role] ?? profile.role}</span>
              </div>
            </div>
          )}

          {/* Edit form */}
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="p-name">First name</label>
              <input id="p-name" type="text" required className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="p-surname">Surname</label>
              <input id="p-surname" type="text" className="input" placeholder="Optional" value={surname} onChange={(e) => setSurname(e.target.value)} />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={saving}>
              {saving ? (
                <><Loader2 className="h-4 w-4 animate-spin" />Saving…</>
              ) : saved ? (
                <><Check className="h-4 w-4" />Saved</>
              ) : (
                'Save changes'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
