import { locale, t } from "../lib/i18n";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, EditPencil, Globe, Trash, Xmark } from "iconoir-react";
import { toast } from "sonner";
import type { Bookmark, Collection } from "../types";
import Button from "./Button";
import { TextField } from "./TextField";
import { Select, SelectItem } from "./Select";
import { bookmarksService } from "../services/bookmarks";
import { collectionsService } from "../services/collections";
import { emitBookmarkUpdated } from "../lib/events";
import { normalizeUrl, safeHref } from "../lib/url";

const CLOSE_DURATION_MS = 180;
// Key for "no collection" in the picker; collection ids are numeric, so it can't collide.
const NO_COLLECTION = "none";

type BookmarkDrawerProps = {
  bookmark: Bookmark;
  onClose: () => void;
};

type EditableFields = {
  title: string;
  description: string;
  url: string;
  collectionId: number | null;
};

function toEditable(b: Bookmark): EditableFields {
  return {
    title: b.title ?? "",
    description: b.description ?? "",
    url: b.url,
    collectionId: b.collection_id,
  };
}

function formatSavedDate(iso: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function BookmarkDrawer({ bookmark, onClose }: BookmarkDrawerProps) {
  const titleId = useId();
  const collectionFieldId = useId();

  const [currentBookmark, setCurrentBookmark] = useState(bookmark);
  const [fields, setFields] = useState<EditableFields>(() => toEditable(bookmark));
  const [collections, setCollections] = useState<Collection[]>([]);

  const [isClosing, setIsClosing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const dialogRef = useRef<HTMLElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const isDirty = useMemo(() => {
    const original = toEditable(currentBookmark);
    return (
      fields.title !== original.title ||
      fields.description !== original.description ||
      fields.url !== original.url ||
      fields.collectionId !== original.collectionId
    );
  }, [fields, currentBookmark]);

  useEffect(() => {
    collectionsService.list().then(setCollections).catch(() => {});
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    return () => {
      previouslyFocusedRef.current?.focus?.();
    };
  }, []);

  const handleClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(onClose, CLOSE_DURATION_MS);
  }, [isClosing, onClose]);

  const handleCancelEdit = useCallback(() => {
    setFields(toEditable(currentBookmark));
    setIsEditing(false);
  }, [currentBookmark]);

  const handleSave = useCallback(async () => {
    if (!isDirty) {
      setIsEditing(false);
      return;
    }
    if (!fields.url.trim()) {
      toast.error(t("URL can't be empty"));
      return;
    }
    setSaving(true);
    try {
      const updated = await bookmarksService.update(currentBookmark.id, {
        title: fields.title,
        description: fields.description,
        url: normalizeUrl(fields.url),
        collection_id: fields.collectionId,
      });
      setCurrentBookmark(updated);
      setFields(toEditable(updated));
      emitBookmarkUpdated(updated);
      toast.success(t("Bookmark updated"));
      setIsEditing(false);
    } catch {
      toast.error(t("Failed to update bookmark"));
    } finally {
      setSaving(false);
    }
  }, [currentBookmark.id, fields, isDirty]);

  const handleDelete = useCallback(async () => {
    try {
      await bookmarksService.remove(currentBookmark.id);
      toast.success(t("Bookmark deleted"));
      handleClose();
    } catch {
      toast.error(t("Failed to delete bookmark"));
    }
  }, [currentBookmark.id, handleClose]);

  const handleBackdropClick = useCallback(() => {
    if (isEditing) handleCancelEdit();
    else handleClose();
  }, [isEditing, handleCancelEdit, handleClose]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isEditing) handleCancelEdit();
        else handleClose();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && isEditing) {
        e.preventDefault();
        handleSave();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isEditing, handleCancelEdit, handleClose, handleSave]);

  const copyUrl = useCallback(() => {
    navigator.clipboard.writeText(currentBookmark.url);
    toast.success(t("Link copied"));
  }, [currentBookmark.url]);

  const currentCollectionName =
    collections.find((c) => c.id === fields.collectionId)?.name ?? t("None");

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/10 backdrop-blur-xs ${
        isClosing ? "modal-backdrop-out" : "modal-backdrop-in"
      }`}
    >
      <button
        type="button"
        aria-label={t("Close drawer")}
        onClick={handleBackdropClick}
        className="absolute inset-0"
      />
      <aside
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`fixed overflow-x-hidden overflow-y-auto h-dvh right-0 top-0 shadow-lg bg-white z-60 focus:outline-none w-full sm:w-[90%] md:w-[60%] lg:w-[45%] xl:w-[40%] sm:max-w-[640px] md:max-w-none md:min-w-2xl rounded-none sm:rounded-l-4xl ${
          isClosing ? "drawer-out" : "drawer-in"
        }`}
      >
        <DrawerMedia bookmark={currentBookmark} />

        <article className="flex flex-col p-5 sm:p-8 gap-6 sm:gap-8 pt-16 sm:pt-8">
          {isEditing ? (
            <EditFields
              fields={fields}
              onChange={setFields}
              onSubmit={handleSave}
            />
          ) : (
            <ReadView
              titleId={titleId}
              bookmark={currentBookmark}
              onCopyUrl={copyUrl}
            />
          )}

          <div className="flex flex-col gap-4">
            {isEditing ? (
              <Select
                label={t("Collection")}
                size="lg"
                value={fields.collectionId === null ? NO_COLLECTION : String(fields.collectionId)}
                onChange={(key) =>
                  setFields((f) => ({
                    ...f,
                    collectionId: String(key) === NO_COLLECTION ? null : Number(key),
                  }))
                }
              >
                <SelectItem id={NO_COLLECTION}>{t("None")}</SelectItem>
                {collections.map((c) => (
                  <SelectItem key={c.id} id={String(c.id)}>
                    {c.name}
                  </SelectItem>
                ))}
              </Select>
            ) : (
              <>
                <label htmlFor={collectionFieldId} className="text-stone-600 text-sm">
                  {t("Collection")}
                </label>
                <span
                  id={collectionFieldId}
                  className="text rounded-2xl px-4 py-3 bg-stone-100 -mx-3"
                >
                  {currentCollectionName}
                </span>
              </>
            )}
          </div>

          {!isEditing && (
            <div className="flex flex-wrap gap-3">
              <Button asChild className="flex-1 min-w-0 justify-center">
                <a
                  href={safeHref(currentBookmark.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ArrowUpRight aria-hidden="true" />
                  {t("Open link")}
                </a>
              </Button>
              {confirmDelete ? (
                <div className="flex gap-3 w-full sm:w-auto" role="group" aria-label={t("Confirm delete")}>
                  <Button
                    variant="secondary"
                    className="flex-1 justify-center"
                    onClick={() => setConfirmDelete(false)}
                  >
                    {t("Cancel")}
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex-1 justify-center text-red-600!"
                    onClick={handleDelete}
                  >
                    <Trash aria-hidden="true" />
                    {t("Confirm")}
                  </Button>
                </div>
              ) : (
                <Button
                  variant="secondary"
                  className="justify-center"
                  onClick={() => setConfirmDelete(true)}
                  aria-label={t("Delete bookmark")}
                >
                  <Trash aria-hidden="true" />
                </Button>
              )}
            </div>
          )}
        </article>

        <Button
          onClick={handleClose}
          variant="secondary"
          className="absolute top-3 left-3 shadow-lg"
          aria-label={t("Close drawer")}
        >
          <Xmark width={18} height={18} strokeWidth={2} aria-hidden="true" />
        </Button>

        <div className="absolute top-3 right-3 flex gap-2">
          {isEditing && (
            <Button
              size="sm"
              className="shadow-lg"
              variant="secondary"
              onClick={handleCancelEdit}
            >
              {t("Cancel")}
            </Button>
          )}
          <Button
            onClick={() => (isEditing ? handleSave() : setIsEditing(true))}
            variant={isEditing ? "primary" : "secondary"}
            loading={saving}
            disabled={isEditing && !isDirty}
            title={isEditing ? t("Save (⌘Enter)") : t("Edit bookmark")}
            aria-label={isEditing ? t("Save changes") : t("Edit bookmark")}
            className="shadow-lg"
          >
            {isEditing ? (
              <Check width={18} height={18} strokeWidth={2} aria-hidden="true" />
            ) : (
              <EditPencil aria-hidden="true" />
            )}
          </Button>
        </div>
      </aside>
    </div>
  );
}

function DrawerMedia({ bookmark }: { bookmark: Bookmark }) {
  if (bookmark.thumbnail) {
    return (
      <img
        src={bookmark.thumbnail}
        alt=""
        role="presentation"
        className="w-full h-44 sm:h-64 object-cover"
      />
    );
  }
  return (
    <div
      role="presentation"
      className="w-full h-24 sm:h-32 bg-stone-100 flex items-center justify-center"
    >
      {bookmark.favicon ? (
        <img src={bookmark.favicon} alt="" className="w-8 h-8" />
      ) : (
        <Globe width={28} height={28} className="text-stone-300" aria-hidden="true" />
      )}
    </div>
  );
}

function ReadView({
  titleId,
  bookmark,
  onCopyUrl,
}: {
  titleId: string;
  bookmark: Bookmark;
  onCopyUrl: () => void;
}) {
  return (
    <>
      <header className="flex flex-col gap-2">
        <h2 id={titleId} className="text-2xl sm:text-3xl font-bold break-words">
          {bookmark.title}
        </h2>
        <p className="text-sm text-stone-600">
          {t("Saved at")}{" "}
          <time dateTime={bookmark.created_at}>
            {formatSavedDate(bookmark.created_at)}
          </time>
        </p>
      </header>

      <div className="flex items-center gap-3 sm:gap-5 min-w-0">
        <a
          className="hover:underline! bg-teal-50 text-teal-800! flex px-4 py-3 rounded-2xl w-full min-w-0 truncate -mx-3 sm:-mx-3"
          href={safeHref(bookmark.url)}
          target="_blank"
          rel="noopener noreferrer"
          title={bookmark.url}
        >
          <span className="truncate">{bookmark.url}</span>
        </a>
        <Button variant="ghost" onClick={onCopyUrl} aria-label={t("Copy link")} className="shrink-0">
          <Copy aria-hidden="true" />
        </Button>
      </div>

      <section className="flex flex-col gap-4" aria-label={t("Description")}>
        <h3 className="text-stone-600 text-sm">{t("Description")}</h3>
        {bookmark.description ? (
          <p>{bookmark.description}</p>
        ) : (
          <p className="text-stone-400 italic">
            {t("Insert a description for the bookmark.")}
          </p>
        )}
      </section>
    </>
  );
}

function EditFields({
  fields,
  onChange,
  onSubmit,
}: {
  fields: EditableFields;
  onChange: (updater: (f: EditableFields) => EditableFields) => void;
  onSubmit: () => void;
}) {
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <TextField
        label={t("Title")}
        value={fields.title}
        onChange={(v) => onChange((f) => ({ ...f, title: v }))}
        autoFocus
      />
      <TextField
        label={t("URL")}
        type="text"
        inputMode="url"
        value={fields.url}
        onChange={(v) => onChange((f) => ({ ...f, url: v }))}
      />
      <TextField
        label={t("Description")}
        multiline
        value={fields.description}
        onChange={(v) => onChange((f) => ({ ...f, description: v }))}
        rows={4}
      />
      <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
    </form>
  );
}
