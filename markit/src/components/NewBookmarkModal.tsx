import { t } from "../lib/i18n";
import Modal from "./Modal";
import { useState, useEffect } from "react";
import Button from "./Button";
import { bookmarksService } from "../services/bookmarks";
import { collectionsService } from "../services/collections";
import { emitBookmarkAdded } from "../lib/events";
import { toast } from "sonner";
import { TextField } from "./TextField";
import { OrbitalLoader } from "./OrbitalLoader";
import { Select, SelectItem } from "./Select";
import type { Collection, ScrapeResult } from "../types";
import { normalizeUrl } from "../lib/url";

const NO_COLLECTION = "none";

export default function NewBookmarkModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<"url" | "details">("url");
  const [url, setUrl] = useState("");
  const [scrapeResult, setScrapeResult] = useState<ScrapeResult | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [collectionId, setCollectionId] = useState<number | "">("");
  const [collections, setCollections] = useState<Collection[]>([]);
  const [scraping, setScraping] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    collectionsService.list().then(setCollections).catch(() => {});
  }, []);

  async function handleScrape(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError(t("Please enter a URL"));
      return;
    }
    setScraping(true);
    setError("");
    try {
      const result = await bookmarksService.scrape(normalizeUrl(trimmed));
      setScrapeResult(result);
      setTitle(result.title ?? t("New bookmark"));
      setDescription(result.description ?? "");
      setStep("details");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to fetch URL"));
    } finally {
      setScraping(false);
    }
  }

  async function handleSave() {
    if (!scrapeResult) return;
    setSaving(true);
    try {
      const bookmark = await bookmarksService.create({
        ...scrapeResult,
        title: title || null,
        description: description || null,
        collection_id: collectionId === "" ? null : collectionId,
      });
      emitBookmarkAdded(bookmark);
      toast.success(t("Bookmark saved"));
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Failed to save bookmark"));
      setSaving(false);
    }
  }

  return (
    <Modal onClose={onClose} title={t("Add new bookmark")}>
      {step === "url" ? (
        scraping ? (
          <div className="flex flex-col justify-center gap-4">
            <OrbitalLoader label={t("Fetching...")} />
          </div>
        ) : (
          <form onSubmit={handleScrape} noValidate className="flex flex-col gap-6 px-2 pb-2" id="addBookmarkForm">
            <TextField
              type="url"
              value={url}
              onChange={(v) => { setUrl(v); setError(""); }}
              autoFocus
              label={t("Paste or type the link you want to bookmark")}
              errorMessage={error}
            />
            <div className="flex justify-end gap-3">
              <Button form="addBookmarkForm" type="submit" loading={scraping} className="flex-1 justify-center">
                {t("Next")}
              </Button>
            </div>
          </form>
        )
      ) : (
        saving ? (
          <div className="flex flex-col justify-center gap-4">
            <OrbitalLoader label={t("Saving...")} />
          </div>
        ) : (
          <div className="flex flex-col gap-6 px-2 pb-2">
            {scrapeResult?.title && (
              <TextField
                label={t("Title")}
                value={title}
                onChange={setTitle}
              />
            )}
            <TextField
              label={t("Description")}
              multiline
              value={description}
              onChange={setDescription}
              rows={3}
              description={t("Optional")}
            />
            <Select
              label={t("Collection")}
              value={collectionId === "" ? NO_COLLECTION : String(collectionId)}
              onChange={(key) => setCollectionId(String(key) === NO_COLLECTION ? "" : Number(key))}
            >
              <SelectItem id={NO_COLLECTION}>{t("None")}</SelectItem>
              {collections.map((c) => (
                <SelectItem key={c.id} id={String(c.id)}>{c.name}</SelectItem>
              ))}
            </Select>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                className="flex-1 justify-center"
                onClick={() => setStep("url")}
                disabled={saving}
              >
                {t("Back")}
              </Button>
              <Button className="flex-1 justify-center" onClick={handleSave} loading={saving}>
                {t("Save")}
              </Button>
            </div>
          </div>
        )
      )}
    </Modal>
  );
}
