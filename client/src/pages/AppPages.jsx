import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheck, Download, Eye, FileAudio, FileImage, FileVideo, Info, Inbox, Play, Plus, Search, Send, Trash2, UploadCloud, Users, ShieldAlert } from 'lucide-react';
import { audioService } from '../services/audioService';
import { shareService } from '../services/shareService';
import { userService } from '../services/userService';
import { authService } from '../services/authService';
import { http } from '../api/http';
import { Avatar, Button, Card, ConfirmDialog, EmptyState, Input, PasswordInput, Select, Skeleton } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

function SeenTick({ viewed }) {
  return <CheckCheck className={`h-4 w-4 shrink-0 ${viewed ? 'text-blue-600' : 'text-slate-400'}`} title={viewed ? 'Seen' : 'Received'} />;
}

function personLabel(user) {
  if (!user) return 'Unknown user';
  return `${user.fullName || 'Unnamed user'} (${user.email})`;
}

function mediaKind(file) {
  const mimeType = file?.mimeType || '';
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  return 'file';
}

function mediaLabel(file) {
  const labels = { image: 'Image', video: 'Video', audio: 'Audio', file: 'File' };
  return labels[mediaKind(file)];
}

function primaryAction(file) {
  return mediaKind(file) === 'image'
    ? { label: 'Show', Icon: Eye, ready: 'Ready to show', viewing: 'Showing' }
    : { label: 'Play', Icon: Play, ready: 'Ready to play', viewing: 'Playing' };
}

function permissionLabel(permission) {
  return permission === 'download' ? 'View/play, download, and re-share' : 'View/play only';
}

function MediaFileIcon({ file }) {
  const kind = mediaKind(file);
  const Icon = kind === 'image' ? FileImage : kind === 'video' ? FileVideo : FileAudio;
  return <Icon className="h-5 w-5" />;
}

function MediaPreview({ url, file }) {
  if (!url || !file) return null;
  const kind = mediaKind(file);
  if (kind === 'image') {
    return <img className="max-h-[70vh] w-full rounded-md object-contain" src={url} alt={file.originalName} />;
  }
  if (kind === 'video') {
    return <video controls className="max-h-[70vh] w-full rounded-md bg-black" src={url} />;
  }
  return <audio controls className="w-full" src={url} />;
}

function ReceiverListDialog({ open, shares, onClose, onDelete, onPermission }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/50 p-3 sm:p-4">
      <Card className="w-full max-w-lg bg-white dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold dark:text-white">Receivers</h2>
          <Button size="sm" variant="ghost" onClick={onClose}>Close</Button>
        </div>
        <div className="grid max-h-80 gap-2 overflow-auto pr-1">
          {shares.map((share) => (
            <div key={share.id} className="grid min-w-0 gap-3 rounded-md border border-slate-200 p-3 dark:border-slate-700">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
                <p className="min-w-0 truncate text-sm font-medium dark:text-white" title={personLabel(share.receiver)}>{personLabel(share.receiver)}</p>
                <span className="flex shrink-0 items-center gap-1 text-xs text-slate-500"><SeenTick viewed={share.viewed} />{share.viewed ? 'Seen' : 'Received'}</span>
              </div>
              <div className="grid gap-2 sm:flex sm:flex-wrap">
                {onPermission && (
                  <Select label="Rule" value={share.permission} onChange={(e) => onPermission(share.id, e.target.value)}>
                    <option value="download">{permissionLabel('download')}</option>
                    <option value="listen">{permissionLabel('listen')}</option>
                  </Select>
                )}
              </div>
              {onDelete && (
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
                  <Button size="sm" variant="ghost" className="w-full sm:w-auto" onClick={() => onDelete(share.id, 'me')}>Delete for me</Button>
                  <Button size="sm" variant="danger" className="w-full sm:w-auto" onClick={() => onDelete(share.id, 'everyone')}>Revoke access</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function FileCard({ audio, actions, meta, viewed }) {
  return (
    <Card className="flex w-full flex-col gap-3 p-4">
      <div className="flex items-start gap-3 min-w-0">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
          <MediaFileIcon file={audio} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Link
              to={`/app/audio/${audio.id}`}
              title={audio.originalName}
              className="min-w-0 flex-1 truncate font-semibold dark:text-white"
            >
              {audio.originalName}
            </Link>

            {viewed !== undefined && <SeenTick viewed={viewed} />}
          </div>

          <p
            className="truncate text-sm text-slate-500"
            title={meta || `${(audio.size / 1024 / 1024).toFixed(2)} MB`}
          >
            {meta || `${(audio.size / 1024 / 1024).toFixed(2)} MB`}
          </p>
          <p className="mt-1 text-xs text-slate-400">{mediaLabel(audio)} file</p>
        </div>
      </div>

      {actions && (
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 w-full">
          {actions}
        </div>
      )}
    </Card>
  );
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function RecipientPicker({ selected, onChange }) {
  const [term, setTerm] = useState('');
  const search = useQuery({
    queryKey: ['user-search', term],
    queryFn: () => userService.search(term),
    enabled: term.trim().length >= 2
  });
  const selectedIds = new Set(selected.map((user) => user.id));
  const options = (search.data?.users || []).filter((user) => !selectedIds.has(user.id));

  function add(user) {
    onChange([...selected, user]);
    setTerm('');
  }

  return (
    <div className="grid gap-2">
      <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
        Recipients
        <input className="focus-ring h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-slate-950 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search name or email" />
      </label>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((user) => (
            <button key={user.id} type="button" className="max-w-full truncate rounded-full bg-teal-100 px-3 py-1 text-sm text-teal-800 dark:bg-teal-950 dark:text-teal-200" onClick={() => onChange(selected.filter((item) => item.id !== user.id))}>
              {user.email} x
            </button>
          ))}
        </div>
      )}
      {term.trim().length >= 2 && (
        <div className="max-h-56 overflow-auto rounded-md border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
          {search.isLoading && <p className="px-3 py-2 text-sm text-slate-500">Searching...</p>}
          {!search.isLoading && options.map((user) => (
            <button key={user.id} type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => add(user)}>
              <Avatar src={user.profileImage} name={user.fullName} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium dark:text-white" title={user.fullName}>{user.fullName}</span>
                <span className="block truncate text-slate-500" title={user.email}>{user.email}</span>
              </span>
            </button>
          ))}
          {!search.isLoading && options.length === 0 && <p className="px-3 py-2 text-sm text-slate-500">No users found. List ended.</p>}
        </div>
      )}
    </div>
  );
}

function ExistingReceivers({ shares, onPermission, onRevoke, onApplyAll, onStopSharing, applying }) {
  const [allPermission, setAllPermission] = useState('download');

  if (!shares.length) {
    return (
      <div className="rounded-md border border-slate-200 p-3 text-sm text-slate-500 dark:border-slate-700">
        No existing recipients.
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-lg border border-slate-200 p-3 sm:p-4 dark:border-slate-700">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h3 className="font-semibold dark:text-white">People with access</h3>
          <p className="text-sm text-slate-500">
            {shares.length} receiver{shares.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-end gap-2 w-full lg:w-auto">
          <div className="w-full sm:w-auto sm:min-w-[200px] flex-1">
            <Select
              label="Apply to all"
              value={allPermission}
              onChange={(e) => setAllPermission(e.target.value)}
            >
              <option value="download">{permissionLabel('download')}</option>
              <option value="listen">{permissionLabel('listen')}</option>
            </Select>
          </div>

          <Button
            variant="secondary"
            className="w-full sm:w-auto sm:min-w-[100px]"
            loading={applying}
            onClick={() => onApplyAll(allPermission)}
          >
            Apply
          </Button>

          <Button
            variant="danger"
            className="w-full sm:w-auto sm:min-w-[130px]"
            onClick={onStopSharing}
          >
            Stop sharing
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {shares.map((share) => (
          <div
            key={share.id}
            className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:p-4 dark:border-slate-700 dark:bg-slate-900/70 grid-cols-1 lg:grid-cols-[3fr_2fr_auto] lg:items-center"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Avatar
                src={share.receiver?.profileImage}
                name={share.receiver?.fullName}
                size="sm"
              />

              <div className="min-w-0 flex-1">
                <p
                  className="truncate font-medium dark:text-white"
                  title={personLabel(share.receiver)}
                >
                  {personLabel(share.receiver)}
                </p>

                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <SeenTick viewed={share.viewed} />
                  {share.viewed ? "Seen" : "Received"}
                </p>
              </div>
            </div>

            <Select
              label="Rule"
              value={share.permission}
              onChange={(e) => onPermission(share.id, e.target.value)}
            >
              <option value="download">{permissionLabel('download')}</option>
              <option value="listen">{permissionLabel('listen')}</option>
            </Select>

            <Button
              variant="danger"
              className="w-full lg:w-auto whitespace-nowrap"
              onClick={() => onRevoke(share.id)}
            >
              Revoke access
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Dashboard() {
  const audio = useQuery({ queryKey: ['audio'], queryFn: () => audioService.list({ limit: 6 }) });
  const received = useQuery({ queryKey: ['received'], queryFn: shareService.received });
  const sent = useQuery({ queryKey: ['sent'], queryFn: shareService.sent });
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold dark:text-white">Dashboard</h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">Recent encrypted media activity and sharing status.</p>
      </div>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
        <Card><p className="text-sm text-slate-500">Uploaded</p><p className="text-2xl sm:text-3xl font-bold dark:text-white">{audio.data?.total || 0}</p></Card>
        <Card><p className="text-sm text-slate-500">Received</p><p className="text-2xl sm:text-3xl font-bold dark:text-white">{received.data?.shares?.length || 0}</p></Card>
        <Card><p className="text-sm text-slate-500">Sent</p><p className="text-2xl sm:text-3xl font-bold dark:text-white">{sent.data?.shares?.length || 0}</p></Card>
      </div>
      <section className="grid gap-3">
        <h2 className="text-lg sm:text-xl font-semibold dark:text-white">Recent files</h2>
        {audio.isLoading ? <Skeleton className="h-32" /> : audio.data?.items?.length ? <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">{audio.data.items.map((item) => <FileCard key={item.id} audio={item} />)}</div> : <EmptyState icon={UploadCloud} title="No files yet" body="Upload an audio, image, or video file to encrypt it for storage." action={<Button onClick={() => location.assign('/app/upload')}>Upload media</Button>} />}
      </section>
    </div>
  );
}

export function MyUploads() {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('newest');
  const audio = useQuery({ queryKey: ['my-uploads', q, sort], queryFn: () => audioService.list({ q, sort, limit: 100 }) });
  const sent = useQuery({ queryKey: ['sent'], queryFn: shareService.sent });
  const sharedAudioIds = new Set((sent.data?.shares || []).map((share) => share.audio?.id));
  const items = audio.data?.items || [];
  const sharedCount = items.filter((item) => sharedAudioIds.has(item.id)).length;
  const unsharedCount = items.length - sharedCount;

  return (
    <div className="grid gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold dark:text-white">My uploads</h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">All files you uploaded, including files that are not shared with anyone yet.</p>
        </div>
        <Button className="w-full sm:w-auto shrink-0" onClick={() => location.assign('/app/upload')}><UploadCloud className="h-4 w-4" />Upload media</Button>
      </div>
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
        <Card><p className="text-sm text-slate-500">Total uploads</p><p className="text-2xl sm:text-3xl font-bold dark:text-white">{items.length}</p></Card>
        <Card><p className="text-sm text-slate-500">Shared</p><p className="text-2xl sm:text-3xl font-bold dark:text-white">{sharedCount}</p></Card>
        <Card><p className="text-sm text-slate-500">Unshared</p><p className="text-2xl sm:text-3xl font-bold dark:text-white">{unsharedCount}</p></Card>
      </div>
      <Card className="grid gap-3 grid-cols-1 md:grid-cols-[1fr_220px]">
        <Input label="Search uploads" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search by file name" />
        <Select label="Sort" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name</option>
          <option value="size">Size</option>
        </Select>
      </Card>
      {audio.isLoading || sent.isLoading ? <Skeleton className="h-40" /> : items.length ? (
        <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const isShared = sharedAudioIds.has(item.id);
            return (
              <FileCard
                key={item.id}
                audio={item}
                meta={`${isShared ? 'Shared' : 'Unshared'} - ${(item.size / 1024 / 1024).toFixed(2)} MB`}
                actions={
                  <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full">
                    <Button className="w-full sm:w-auto" variant="secondary" onClick={() => location.assign(`/app/audio/${item.id}`)}>{isShared ? 'Manage access' : 'Share'}</Button>
                  </div>
                }
              />
            );
          })}
        </div>
      ) : <EmptyState icon={UploadCloud} title="No uploads yet" body="Uploaded and unshared files will appear here." action={<Button onClick={() => location.assign('/app/upload')}>Upload media</Button>} />}
    </div>
  );
}

export function Upload() {
  const [files, setFiles] = useState([]);
  const [progress, setProgress] = useState(0);
  const [uploadedAudios, setUploadedAudios] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [permission, setPermission] = useState('download');
  const inputRef = useRef(null);
  const { show } = useToast();
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => audioService.upload(files, (event) => setProgress(Math.round((event.loaded * 100) / event.total))),
    onSuccess: (data) => {
      const items = data.items || (data.audio ? [data.audio] : []);
      show('Uploads encrypted', `${items.length} file${items.length === 1 ? '' : 's'} ready to share.`);
      setUploadedAudios(items);
      setFiles([]);
      setProgress(0);
      qc.invalidateQueries({ queryKey: ['audio'] });
    }
  });
  const shareMutation = useMutation({
    mutationFn: () => Promise.all(uploadedAudios.flatMap((audio) => (
      recipients.map((recipient) => shareService.create({ audioId: audio.id, receiverEmail: recipient.email, permission }))
    ))),
    onSuccess: () => {
      show('Shared', `${uploadedAudios.length} file${uploadedAudios.length === 1 ? '' : 's'} shared with ${recipients.length} recipient${recipients.length === 1 ? '' : 's'}.`);
      setRecipients([]);
      qc.invalidateQueries({ queryKey: ['sent'] });
    }
  });
  const selectedTotalSize = files.reduce((total, item) => total + item.size, 0);

  function fileKey(file) {
    return `${file.name}-${file.size}-${file.lastModified}`;
  }

  function addSelectedFiles(fileList) {
    const pickedFiles = Array.from(fileList || []);
    if (!pickedFiles.length) return;
    setFiles((current) => {
      const existingKeys = new Set(current.map(fileKey));
      const nextFiles = pickedFiles.filter((file) => !existingKeys.has(fileKey(file)));
      return [...current, ...nextFiles];
    });
    setProgress(0);
  }

  function removeSelectedFile(file) {
    const key = fileKey(file);
    setFiles((current) => current.filter((item) => fileKey(item) !== key));
    setProgress(0);
  }

  function clearSelectedFiles() {
    setFiles([]);
    setProgress(0);
  }

  return (
    <div className="grid gap-5">
      <h1 className="text-2xl sm:text-3xl font-bold dark:text-white">Upload</h1>
      <Card>
        <div onDrop={(e) => { e.preventDefault(); addSelectedFiles(e.dataTransfer.files); }} onDragOver={(e) => e.preventDefault()} className="grid cursor-pointer place-items-center rounded-lg border-2 border-dashed border-teal-300 p-6 sm:p-10 text-center" onClick={() => inputRef.current.click()}>
          <UploadCloud className="mb-3 h-10 w-10 sm:h-12 sm:w-12 text-teal-600" />
          <p className="font-semibold text-sm sm:text-base dark:text-white break-all sm:break-normal">{files.length ? `${files.length} file${files.length === 1 ? '' : 's'} selected` : 'Drop audio, image, or video files here or browse'}</p>
          <p className="text-xs sm:text-sm text-slate-500">Select multiple files at once, or add them one by one. </p>
          <input ref={inputRef} hidden multiple type="file" accept="audio/*,image/*,video/*" onChange={(e) => { addSelectedFiles(e.target.files); e.target.value = ''; }} />
        </div>
        {files.length > 0 && (
          <div className="mt-4 grid gap-2 rounded-md border border-slate-200 p-3 text-sm dark:border-slate-700">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-medium dark:text-white">Selected files</p>
              <p className="text-slate-500">{(selectedTotalSize / 1024 / 1024).toFixed(2)} MB total</p>
            </div>
            <div className="grid max-h-44 gap-2 overflow-auto pr-1">
              {files.map((item) => (
                <div key={fileKey(item)} className="flex min-w-0 items-center gap-2 rounded-md bg-slate-50 px-3 py-2 dark:bg-slate-900/70">
                  <MediaFileIcon file={{ mimeType: item.type }} />
                  <span className="min-w-0 flex-1 truncate" title={item.name}>{item.name}</span>
                  <span className="shrink-0 text-xs text-slate-500">{(item.size / 1024 / 1024).toFixed(2)} MB</span>
                  <button type="button" aria-label={`Remove ${item.name}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-rose-600 dark:hover:bg-slate-800" onClick={() => removeSelectedFile(item)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={() => inputRef.current.click()}><Plus className="h-4 w-4" />Add more files</Button>
              <Button type="button" variant="ghost" className="w-full sm:w-auto" onClick={clearSelectedFiles}>Clear selection</Button>
            </div>
          </div>
        )}
        {progress > 0 && <div className="mt-4 h-2 rounded bg-slate-200"><div className="h-full rounded bg-teal-600" style={{ width: `${progress}%` }} /></div>}
        <Button className="mt-4 w-full sm:w-auto" disabled={!files.length} loading={mutation.isPending} onClick={() => mutation.mutate()}>Encrypt and upload</Button>
      </Card>
      {uploadedAudios.length > 0 && (
        <Card className="grid gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold dark:text-white">Share uploaded files</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{uploadedAudios.length} encrypted file{uploadedAudios.length === 1 ? '' : 's'} ready</p>
          </div>
          <div className="grid gap-2">
            {uploadedAudios.map((audio) => (
              <FileCard
                key={audio.id}
                audio={audio}
                actions={<Button className="w-full sm:w-auto" variant="secondary" onClick={() => location.assign(`/app/audio/${audio.id}`)}>Open details</Button>}
              />
            ))}
          </div>
          <RecipientPicker selected={recipients} onChange={setRecipients} />
          <Select label="Permission" value={permission} onChange={(e) => setPermission(e.target.value)}>
            <option value="download">{permissionLabel('download')}</option>
            <option value="listen">{permissionLabel('listen')}</option>
          </Select>
          <div className="flex flex-col sm:flex-row flex-wrap gap-2">
            <Button className="w-full sm:w-auto" disabled={recipients.length === 0} loading={shareMutation.isPending} onClick={() => shareMutation.mutate()}>Share all now</Button>
          </div>
        </Card>
      )}
    </div>
  );
}

export function SharedWithMe() {
  const { show } = useToast();
  const [password, setPassword] = useState('');
  const [preview, setPreview] = useState(null);
  const query = useQuery({ queryKey: ['received'], queryFn: shareService.received });
  const qc = useQueryClient();
  const removeShare = useMutation({
    mutationFn: (shareId) => shareService.remove(shareId, 'me'),
    onSuccess: () => {
      show('Removed', 'This share was deleted for you.');
      qc.invalidateQueries({ queryKey: ['received'] });
    }
  });

  async function decrypt(share, mode = 'download') {
    const blob = await audioService.decrypt({ shareId: share.id, password });
    if (mode === 'view') {
      if (preview?.url) URL.revokeObjectURL(preview.url);
      setPreview({ url: URL.createObjectURL(blob), file: share.audio });
      show(primaryAction(share.audio).ready, share.audio.originalName);
      return;
    }
    saveBlob(blob, share.audio.originalName);
    show('Decrypted download ready', share.audio.originalName);
  }

  if (query.isLoading) return <Skeleton className="h-40" />;
  return (
    <div className="grid gap-5">
      <h1 className="text-2xl sm:text-3xl font-bold dark:text-white">Shared with me</h1>
      <Input label="Password for private key unlock" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {preview && <Card><p className="mb-2 text-sm font-medium dark:text-white truncate" title={preview.file.originalName}>{primaryAction(preview.file).viewing} {preview.file.originalName}</p><MediaPreview url={preview.url} file={preview.file} /></Card>}
      {query.data?.shares?.length ? (
        // <div className="flex-row sm:flex-col ">
        <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xxl:grid-cols-3">
          {
            query.data.shares.map((share) => {
              const action = primaryAction(share.audio);
              return (
                <FileCard key={share.id} audio={share.audio} viewed={undefined} meta={`From ${share.sender?.fullName || share.sender?.email || 'Unknown sender'}`} actions={
                  <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full">
                    <Button
                      className={`w-full sm:w-auto sm:flex-1 min-w-0 `}
                      disabled={!password}
                      onClick={() => {
                        decrypt(share, "view")
                        show(`Loading ${mediaLabel(share.audio).toLowerCase()}`, share.audio.originalName)
                      }}
                    >
                      <action.Icon className="h-4 w-4 shrink-0" />
                      {action.label}
                    </Button>

                    <Button
                      variant="secondary"
                      className="w-full sm:w-auto sm:flex-1 min-w-0"
                      disabled={!password || share.permission !== "download"}
                      onClick={() => decrypt(share)}
                    >
                      <Download className="h-4 w-4 shrink-0" />
                      Download
                    </Button>

                    <Button
                      variant="danger"
                      className="w-full sm:w-auto sm:flex-1 min-w-0 whitespace-nowrap"
                      onClick={() => removeShare.mutate(share.id)}
                    >
                      <Trash2 className="h-4 w-4 shrink-0" />
                      Delete for me
                    </Button>
                  </div>
                }
                />
              );
            })
          }
        </div>
      ) : <EmptyState icon={Inbox} title="Nothing received" body="Shared files from other registered users appear here." />
      }
    </div >
  );
}

export function SharedByMe() {
  const query = useQuery({ queryKey: ['sent'], queryFn: shareService.sent });
  const qc = useQueryClient();
  const { show } = useToast();
  const [infoShares, setInfoShares] = useState(null);
  const removeShare = useMutation({
    mutationFn: ({ id, scope }) => shareService.remove(id, scope),
    onSuccess: (_data, vars) => {
      show(vars.scope === 'everyone' ? 'Deleted for everyone' : 'Deleted for you');
      qc.invalidateQueries({ queryKey: ['sent'] });
    }
  });
  const updatePermission = useMutation({
    mutationFn: ({ id, permission }) => shareService.updatePermission(id, permission),
    onSuccess: () => {
      show('Rule updated', 'Receiver access was changed.');
      qc.invalidateQueries({ queryKey: ['sent'] });
    }
  });
  if (query.isLoading) return <Skeleton className="h-40" />;
  const grouped = Object.values((query.data?.shares || []).reduce((acc, share) => {
    const key = share.audio.id;
    if (!acc[key]) acc[key] = { audio: share.audio, shares: [] };
    acc[key].shares.push(share);
    return acc;
  }, {}));
  return (
    <div className="grid gap-5">
      <h1 className="text-2xl sm:text-3xl font-bold dark:text-white">Shared by me</h1>
      {grouped.length ? (
        <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xxl:grid-cols-3">
          {grouped.map((group) => {
            const first = group.shares[0];
            const meta = group.shares.length === 1
              ? `Receiver: ${personLabel(first.receiver)}`
              : `Receivers: ${personLabel(first.receiver)} +${group.shares.length - 1} more`;
            return (
              <FileCard
                key={group.audio.id}
                audio={group.audio}
                viewed={group.shares.every((share) => share.viewed)}
                meta={meta}
                actions={
                  <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full">
                    {group.shares.length > 1 && (
                      <Button
                        variant="secondary"
                        className="w-full sm:w-auto sm:flex-1 min-w-0"
                        onClick={() => setInfoShares(group.shares)}
                      >
                        <Info className="h-4 w-4 shrink-0" />
                        Info
                      </Button>
                    )}

                    {group.shares.length === 1 && (
                      <Button
                        variant="ghost"
                        className="w-full sm:w-auto sm:flex-1 min-w-0"
                        onClick={() => removeShare.mutate({ id: first.id, scope: "me" })}
                      >
                        Delete for me
                      </Button>
                    )}

                    {group.shares.length === 1 && (
                      <Button
                        variant="danger"
                        className="w-full sm:w-auto sm:flex-1 min-w-0"
                        onClick={() =>
                          removeShare.mutate({ id: first.id, scope: "everyone" })
                        }
                      >
                        Delete for everyone
                      </Button>
                    )}
                  </div>
                }

              />

            );
          })}
        </div>
      ) : <EmptyState icon={Send} title="No sent shares" body="Share an uploaded file with a registered recipient." />}
      <ReceiverListDialog
        open={Boolean(infoShares)}
        shares={infoShares || []}
        onClose={() => setInfoShares(null)}
        onDelete={(id, scope) => removeShare.mutate({ id, scope })}
        onPermission={(id, nextPermission) => {
          setInfoShares((shares) => shares?.map((share) => share.id === id ? { ...share, permission: nextPermission } : share));
          updatePermission.mutate({ id, permission: nextPermission });
        }}
      />
    </div>
  );
}

export function AudioDetails() {
  const { id } = useParams();
  const [recipients, setRecipients] = useState([]);
  const [permission, setPermission] = useState('download');
  const [password, setPassword] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [confirm, setConfirm] = useState(false);
  const { show } = useToast();
  const { user } = useAuth();
  const qc = useQueryClient();
  const audio = useQuery({ queryKey: ['audio', id], queryFn: () => audioService.get(id) });
  const isOwner = audio.data?.audio?.owner?.id === user?.id;
  const share = useMutation({
    mutationFn: () => Promise.all(recipients.map((recipient) => shareService.create({ audioId: id, receiverEmail: recipient.email, permission, password: isOwner ? undefined : password }))),
    onSuccess: () => {
      show('Share created', `Shared with ${recipients.length} recipient${recipients.length === 1 ? '' : 's'}.`);
      setRecipients([]);
      qc.invalidateQueries({ queryKey: ['sent'] });
    }
  });
  const remove = useMutation({ mutationFn: () => audioService.remove(id), onSuccess: () => { show('Deleted', 'Encrypted file removed.'); location.assign('/app'); } });
  const updateReceiverPermission = useMutation({
    mutationFn: ({ shareId, nextPermission }) => shareService.updatePermission(shareId, nextPermission),
    onSuccess: () => {
      show('Rule updated', 'Receiver access was changed.');
      audio.refetch();
      qc.invalidateQueries({ queryKey: ['sent'] });
    }
  });
  const revokeReceiver = useMutation({
    mutationFn: (shareId) => shareService.remove(shareId, 'everyone'),
    onSuccess: () => {
      show('Access revoked', 'The receiver can no longer access this file.');
      audio.refetch();
      qc.invalidateQueries({ queryKey: ['sent'] });
    }
  });
  const applyAll = useMutation({
    mutationFn: (nextPermission) => shareService.applyPermissionToAudio(id, nextPermission),
    onSuccess: (data) => {
      show('Applied to all', data.message);
      audio.refetch();
      qc.invalidateQueries({ queryKey: ['sent'] });
    }
  });
  const stopSharing = useMutation({
    mutationFn: () => shareService.stopSharingAudio(id),
    onSuccess: (data) => {
      show('Sharing stopped', data.message);
      audio.refetch();
      qc.invalidateQueries({ queryKey: ['sent'] });
    }
  });

  async function decrypt(mode = 'download') {
    const blob = await audioService.decrypt({ audioId: id, password });
    if (mode === 'view') {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(blob));
      show(primaryAction(audio.data.audio).ready, audio.data.audio.originalName);
      return;
    }
    saveBlob(blob, audio.data.audio.originalName);
  }

  if (audio.isLoading) return <Skeleton className="h-40" />;
  const detailReceivers = isOwner ? audio.data.receivers || [] : audio.data.share ? [audio.data.share] : [];
  const action = primaryAction(audio.data.audio);
  return (
    <div className="grid gap-5">
      <h1 className="text-2xl sm:text-3xl font-bold dark:text-white break-all sm:break-normal">{audio.data.audio.originalName}</h1>
      <Card className="grid gap-4">
        <div className="grid gap-1 text-sm text-slate-600 dark:text-slate-300 min-w-0">
          <p className="truncate" title={audio.data.audio.originalName}>File: {audio.data.audio.originalName}</p>
          <p className="truncate" title={personLabel(audio.data.audio.owner)}>Original owner: {personLabel(audio.data.audio.owner)}</p>
          {audio.data.share?.sender && <p className="truncate" title={personLabel(audio.data.share.sender)}>Shared by: {personLabel(audio.data.share.sender)}</p>}
          {detailReceivers.length === 1 && <p className="truncate" title={personLabel(detailReceivers[0].receiver)}>Receiver: {personLabel(detailReceivers[0].receiver)}</p>}
          {detailReceivers.length > 1 && <p className="truncate" title={detailReceivers.map((share) => personLabel(share.receiver)).join(', ')}>Receiver: {personLabel(detailReceivers[0].receiver)} +{detailReceivers.length - 1} more</p>}
          {audio.data.share && <p className="flex items-center gap-2">Status: <SeenTick viewed={audio.data.share.viewed} /> {audio.data.share.viewed ? 'Seen' : 'Received'}</p>}
          <p>Type: {mediaLabel(audio.data.audio)}</p>
          <p>Stored encrypted at {new Date(audio.data.audio.uploadDate).toLocaleString()}</p>
        </div>
        {!isOwner && <Input label="Your password for view, download, or re-share" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        {previewUrl && <MediaPreview url={previewUrl} file={audio.data.audio} />}
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
          <Button className="w-full sm:w-auto" disabled={!isOwner && !password} onClick={() => decrypt('view')}><action.Icon className="h-4 w-4" />{action.label}</Button>
          <Button className="w-full sm:w-auto" variant="secondary" disabled={!isOwner && !password} onClick={() => decrypt()}><Download className="h-4 w-4" />Download</Button>
          {isOwner && <Button className="w-full sm:w-auto" variant="danger" onClick={() => setConfirm(true)}><Trash2 className="h-4 w-4" />Delete</Button>}
        </div>
        <RecipientPicker selected={recipients} onChange={setRecipients} />
        <Select label="Permission" value={permission} onChange={(e) => setPermission(e.target.value)}>
          <option value="download">{permissionLabel('download')}</option>
          <option value="listen">{permissionLabel('listen')}</option>
        </Select>
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
          <Button className="w-full sm:w-auto" disabled={recipients.length === 0 || (!isOwner && !password)} onClick={() => share.mutate()} loading={share.isPending}>Share</Button>
        </div>
        {isOwner && (
          <ExistingReceivers
            shares={detailReceivers}
            applying={applyAll.isPending}
            onPermission={(shareId, nextPermission) => updateReceiverPermission.mutate({ shareId, nextPermission })}
            onRevoke={(shareId) => revokeReceiver.mutate(shareId)}
            onApplyAll={(nextPermission) => applyAll.mutate(nextPermission)}
            onStopSharing={() => stopSharing.mutate()}
          />
        )}
      </Card>
      <ConfirmDialog open={confirm} title="Delete encrypted file?" body="This removes the encrypted file and all shares." confirmLabel="Delete" onCancel={() => setConfirm(false)} onConfirm={() => remove.mutate()} />
    </div>
  );
}

export function Profile() {
  const { user, setUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [profileImage, setProfileImage] = useState(user?.profileImage || '');
  const [magicspell, setMagicspell] = useState('');
  const [spellCardFlipped, setSpellCardFlipped] = useState(false);
  const [mysteryAccess, setMysteryAccess] = useState(null);
  const [mysteryTab, setMysteryTab] = useState('videos');
  const [selectedMysteryVideo, setSelectedMysteryVideo] = useState(null);
  const [playerLoaded, setPlayerLoaded] = useState(false);
  const [spellLoading, setSpellLoading] = useState(false);
  const [spellError, setSpellError] = useState('');
  const [playerKey, setPlayerKey] = useState(0);
  const [revealMysteryCounter, setRevealMysteryCounter] = useState(0);
  const mysterySessionRef = useRef(null);
  const { show } = useToast();
  useEffect(() => {
    function closeMysterySpellOnPageExit() {
      const sessionId = mysterySessionRef.current;
      if (!sessionId) return;

      mysterySessionRef.current = null;
      const baseUrl = (http.defaults.baseURL || '').replace(/\/$/, '');
      const endpoint = `${baseUrl}/users/me/mystery-spell/close`;
      const body = new URLSearchParams({ sessionId });
      if (navigator.sendBeacon?.(endpoint, body)) return;

      fetch(endpoint, { method: 'POST', body, keepalive: true })
        .catch((error) => console.error('Could not close the mystery spell session on page exit', error));
    }

    window.addEventListener('pagehide', closeMysterySpellOnPageExit);
    return () => window.removeEventListener('pagehide', closeMysterySpellOnPageExit);
  }, []);
  useEffect(() => {
    function handleMysterySpellClosed() {
      mysterySessionRef.current = null;
      setMysteryAccess(null);
      setMysteryTab('player');
      setSelectedMysteryVideo(null);
      setPlayerLoaded(false);
      setSpellCardFlipped(false);
    }
    window.addEventListener('kryptostorage-mystery-spell-closed', handleMysterySpellClosed);
    return () => window.removeEventListener('kryptostorage-mystery-spell-closed', handleMysterySpellClosed);
  }, []);
  useEffect(() => {
    if (!mysteryAccess) return undefined;

    const remainingMs = Math.max(0, new Date(mysteryAccess.expiresAt).getTime() - Date.now());
    const timeout = window.setTimeout(() => {
      mysterySessionRef.current = null;
      setMysteryAccess(null);
      setMysteryTab('player');
      setSelectedMysteryVideo(null);
      setPlayerLoaded(false);
      setSpellCardFlipped(false);
      show('Mystery spell expired', 'The configured videos have returned to private.');
    }, remainingMs);
    return () => window.clearTimeout(timeout);
  }, [mysteryAccess, show]);

  const avatarOptions = [
    '',
    'https://api.dicebear.com/9.x/initials/svg?seed=Kryptostorage',
    'https://api.dicebear.com/9.x/identicon/svg?seed=Kryptostorage',
    'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=Kryptostorage'
  ];
  async function save() {
    const data = await userService.update({ fullName, profileImage });
    setUser(data.user);
    show('Profile updated');
  }

  async function revealMysteryPlaylist(event) {
    event.preventDefault();
    setSpellLoading(true);
    setSpellError('');
    try {
      const access = await userService.openMysterySpell(magicspell);
      mysterySessionRef.current = access.sessionId;
      setMysteryAccess(access);
      setMysteryTab('videos');
      setSelectedMysteryVideo(null);
      setPlayerLoaded(false);
      setMagicspell('');
      setSpellCardFlipped(true);
    } catch (error) {
      setSpellError(error.response?.data?.message || 'Could not verify the mystery spell.');
    } finally {
      setSpellLoading(false);
    }
  }

  async function hideMysteryPlaylist() {
    const sessionId = mysterySessionRef.current;
    if (!sessionId) return;
    setSpellLoading(true);
    setSpellError('');
    try {
      await userService.closeMysterySpell(sessionId);
      mysterySessionRef.current = null;
      setMysteryAccess(null);
      setMysteryTab('player');
      setSelectedMysteryVideo(null);
      setPlayerLoaded(false);
      setSpellCardFlipped(false);
    } catch (error) {
      setSpellError(error.response?.data?.message || 'Could not make the videos private.');
    } finally {
      setSpellLoading(false);
    }
  }

return (
  <div className="grid gap-5">
    <h1
      className="cursor-pointer select-none text-2xl font-bold dark:text-white sm:text-3xl"
      onClick={() => {
        setRevealMysteryCounter((prev) => prev + 1);
      }}
    >
      Profile
    </h1>

    <div
      className="relative transition-[min-height] duration-700"
      style={{
        perspective: '1200px',
        minHeight:
          revealMysteryCounter >= 5
            ? 'min(70vh, 700px)'
            : undefined,
      }}
    >
      <div
        className="relative h-full transition-transform duration-700"
        style={{
          transformStyle: 'preserve-3d',
          transform:
            revealMysteryCounter >= 5
              ? 'rotateY(180deg)'
              : 'rotateY(0deg)',
        }}
      >
        <div
          className="relative"
          style={{
            backfaceVisibility: 'hidden',
          }}
        >
          <Card className="grid gap-4">
            <div className="grid place-items-center gap-2">
              <Avatar
                src={profileImage}
                name={fullName}
                size="lg"
              />

              <p
                className="max-w-full truncate font-semibold dark:text-white"
                title={fullName}
              >
                {fullName || 'Your profile'}
              </p>
            </div>

            <Input
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <Select
              label="Profile image preset"
              value={
                avatarOptions.includes(profileImage)
                  ? profileImage
                  : ''
              }
              onChange={(e) => setProfileImage(e.target.value)}
            >
              <option value="">User icon</option>
              <option value={avatarOptions[1]}>
                Initials avatar
              </option>
              <option value={avatarOptions[2]}>
                Identicon avatar
              </option>
              <option value={avatarOptions[3]}>
                Bot avatar
              </option>
            </Select>

            <Input
              label="Custom profile image URL"
              value={profileImage}
              onChange={(e) => setProfileImage(e.target.value)}
            />

            <Button
              className="w-full justify-self-start sm:w-auto"
              onClick={save}
            >
              Save profile image
            </Button>
          </Card>
        </div>

        <div
          className="absolute inset-0"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <Card className="grid gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold dark:text-white">
                  Mystery playlist
                </h2>

                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Enter the mystery spell to unlock the playlist.
                </p>
              </div>

              <Button
                type="button"
                variant="secondary"
                className={"min-w-0 shrink-0 "}
                onClick={() => {
                  setRevealMysteryCounter(0);
                  setSpellError('');
                  setMagicspell('');
                }}
              >
                Turn back
              </Button>
            </div>

            <div className="min-h-0 flex-1">
              {mysteryAccess ? (
                <div className="flex h-full min-h-[320px] flex-col">
                  <div className="mb-4 flex flex-wrap p-3 gap-3">
                    <div>
                      <h3 className="font-semibold dark:text-white">
                        The playlist is unlocked
                      </h3>

                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        Videos return to private when this tab closes
                        or after one hour.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setPlayerLoaded(false);
                          setPlayerKey((k) => k + 1);
                        }}
                      >
                        Refresh player
                      </Button>

                      <Button
                        variant="secondary"
                        onClick={hideMysteryPlaylist}
                        loading={spellLoading}
                      >
                        Lock playlist
                      </Button>
                    </div>
                  </div>

                  <div className="mb-4 flex gap-2 border-b border-slate-200 dark:border-slate-700" role="tablist" aria-label="Mystery playlist">
                    <button
                      type="button"
                      role="tab"
                      id="mystery-player-tab"
                      aria-selected={mysteryTab === 'player'}
                      aria-controls="mystery-player-panel"
                      onClick={() => {
                        setPlayerLoaded(false);
                        setMysteryTab('player');
                      }}
                      className={`border-b-2 px-4 py-2 text-sm font-medium ${mysteryTab === 'player' ? 'border-teal-600 text-teal-700 dark:text-teal-300' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'}`}
                    >
                      YouTube player
                    </button>
                    <button
                      type="button"
                      role="tab"
                      id="mystery-videos-tab"
                      aria-selected={mysteryTab === 'videos'}
                      aria-controls="mystery-videos-panel"
                      onClick={() => setMysteryTab('videos')}
                      className={`border-b-2 px-4 py-2 text-sm font-medium ${mysteryTab === 'videos' ? 'border-teal-600 text-teal-700 dark:text-teal-300' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'}`}
                    >
                      Playlist videos ({mysteryAccess.playlistVideos.length})
                    </button>
                  </div>

                  {mysteryTab === 'player' ? (
                    <div
                      className="flex min-h-0 flex-1 items-center justify-center"
                      role="tabpanel"
                      id="mystery-player-panel"
                      aria-labelledby="mystery-player-tab"
                    >
                      <div className="relative w-full max-w-5xl">
                        {!playerLoaded && (
                          <div className="absolute inset-0 z-10 grid place-items-center rounded-xl bg-slate-950 text-sm text-white">
                            Loading YouTube player…
                          </div>
                        )}
                        <iframe
                          key={`${playerKey}-${selectedMysteryVideo || 'playlist'}`}
                          className="h-[min(60vh,520px)] w-full rounded-xl bg-black shadow-xl"
                          src={selectedMysteryVideo
                            ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(selectedMysteryVideo)}`
                            : `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(mysteryAccess.playlistId)}`}
                          title={selectedMysteryVideo
                            ? mysteryAccess.playlistVideos.find((video) => video.id === selectedMysteryVideo)?.title || 'Mystery playlist video'
                            : 'Mystery YouTube playlist'}
                          loading="lazy"
                          onLoad={() => setPlayerLoaded(true)}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allowFullScreen
                        />
                      </div>
                    </div>
                  ) : (
                    <div
                      className="grid max-h-[min(60vh,520px)] gap-3 overflow-y-auto pr-1 sm:grid-cols-2"
                      role="tabpanel"
                      id="mystery-videos-panel"
                      aria-labelledby="mystery-videos-tab"
                    >
                      {mysteryAccess.playlistVideos.map((video) => (
                        <button
                          key={video.id}
                          type="button"
                          onClick={() => {
                            setSelectedMysteryVideo(video.id);
                            setPlayerLoaded(false);
                            setMysteryTab('player');
                          }}
                          className="flex min-w-0 items-center gap-3 rounded-lg border border-slate-200 p-2 text-left transition hover:border-teal-500 hover:bg-teal-50 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          {video.thumbnail ? (
                            <img
                              className="h-16 w-28 shrink-0 rounded object-cover"
                              src={video.thumbnail}
                              alt=""
                              loading="lazy"
                            />
                          ) : (
                            <span className="grid h-16 w-28 shrink-0 place-items-center rounded bg-slate-200 dark:bg-slate-800">
                              <Play className="h-6 w-6 text-slate-500" />
                            </span>
                          )}
                          <span className="line-clamp-2 min-w-0 text-sm font-medium dark:text-white">
                            {video.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex min-h-[320px] items-start ">
                  <form
                    className="grid w-full max-w-xl gap-4 pt-6"
                    onSubmit={revealMysteryPlaylist}
                  >
                    <div>
                      <h3 className="text-lg font-semibold dark:text-white">
                        What is the mystery spell?
                      </h3>

                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        The playlist unlocks only after the server
                        verifies it.
                      </p>
                    </div>

                    <PasswordInput
                      label="Mystery spell"
                      value={magicspell}
                      onChange={(event) => setMagicspell(event.target.value)}
                      error={spellError}
                      required
                    />                   
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="submit"
                        loading={spellLoading}
                        disabled={!magicspell}
                      >
                        Reveal playlist
                      </Button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  </div>
);

}

export function Settings() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmChange, setConfirmChange] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const { show } = useToast();
  const { setUser } = useAuth();
  async function change() {
    if (newPassword !== confirmPassword) return show('Password mismatch', 'Confirm password must match the new password.', 'error');
    if (!confirmChange) return show('Confirm change', 'Check the confirmation box before changing password.', 'error');
    await authService.changePassword({ currentPassword, newPassword });
    show('Password changed');
    setUser(null);
    location.assign('/login');
  }
  async function logoutAllDevices() {
    await authService.logoutAll();
    setUser(null);
    location.assign('/login');
  }
  async function deleteAccount() {
    await authService.deleteAccount();
    setUser(null);
    location.assign('/');
  }
  return (
    <div className="grid gap-5">
      <h1 className="text-2xl sm:text-3xl font-bold dark:text-white">Settings</h1>
      <Card className="grid gap-4">
        <PasswordInput label="Current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        <PasswordInput label="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        <PasswordInput label="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
        <label className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" className="mt-1 shrink-0" checked={confirmChange} onChange={(e) => setConfirmChange(e.target.checked)} />I confirm I want to change my password.</label>
        <div className="flex flex-col sm:flex-row flex-wrap gap-2"><Button className="w-full sm:w-auto" onClick={change}>Change password</Button>
        </div>
      </Card>
      <Card className="grid gap-3"><h2 className="font-semibold dark:text-white">Danger zone</h2>
        <Button className="w-full sm:w-auto" variant="secondary" onClick={logoutAllDevices}>Logout all devices</Button>
        <Button className="w-full sm:w-auto" variant="danger" onClick={() => setConfirm(true)}><ShieldAlert className="h-4 w-4" />Delete account</Button>
      </Card>
      <ConfirmDialog open={confirm} title="Delete account?" body="All uploaded files, shares, and account data will be removed." confirmLabel="Delete account" onCancel={() => setConfirm(false)} onConfirm={deleteAccount} />
    </div>
  );
}

export function Admin() {
  const query = useQuery({ queryKey: ['admin'], queryFn: userService.adminStats });
  if (query.isLoading) return <Skeleton className="h-40" />;
  return <div className="grid gap-5"><h1 className="text-2xl sm:text-3xl font-bold dark:text-white">Admin</h1><div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3"><Card><Users />Users: {query.data.users}</Card><Card>Files: {query.data.files}</Card><Card>Shares: {query.data.shares}</Card></div></div>;
}

export function NotFound() {
  return <div className="grid min-h-screen place-items-center p-4"><EmptyState icon={Search} title="Page not found" body="The route you requested does not exist." action={<Button onClick={() => location.assign('/')}>Go home</Button>} /></div>;
}
