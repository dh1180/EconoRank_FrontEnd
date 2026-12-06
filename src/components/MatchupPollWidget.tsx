"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { dictionary, type Locale } from "@/lib/i18n";
import CountryFlag from "@/components/CountryFlag";

type PollComment = {
  id: string;
  body: string;
  language: string;
  createdAt: string;
  author: string;
  countryCode?: string | null;
  anonymous: boolean;
};

type PollData = {
  topicKey: string;
  counts: Record<string, number>;
  totalVotes: number;
  myChoice: string | null;
  comments: PollComment[];
};

async function csrfHeader(): Promise<Record<string, string>> {
  const res = await fetch("/api/auth/csrf", { cache: "no-store" });
  if (!res.ok) return {};
  const d = (await res.json()) as { token: string; headerName: string };
  return { [d.headerName]: d.token };
}

const COMMUNITY_ENABLED = process.env.NEXT_PUBLIC_COMMUNITY_ENABLED === "true";

export default function MatchupPollWidget({
  topicKey,
  question,
  options,
  lang,
}: {
  topicKey: string;
  question?: string;
  options: { code: string; label: string; flagCode?: string }[];
  lang: Locale;
}) {
  const t = dictionary(lang);
  const [data, setData] = useState<PollData | null>(null);
  const [busy, setBusy] = useState(false);
  const [commentBody, setCommentBody] = useState("");
  const [posting, setPosting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/matchups/${encodeURIComponent(topicKey)}`, {
        cache: "no-store",
      });
      if (res.ok) setData((await res.json()) as PollData);
    } catch {}
  }, [topicKey]);

  useEffect(() => {
    load();
  }, [load]);

  async function castVote(choice: string) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/matchups/${encodeURIComponent(topicKey)}/vote`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(await csrfHeader()),
        },
        body: JSON.stringify({ choice }),
      });
      if (res.ok) setData((await res.json()) as PollData);
    } finally {
      setBusy(false);
    }
  }

  async function submitComment(e: FormEvent) {
    e.preventDefault();
    const trimmed = commentBody.trim();
    if (!trimmed || posting) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/matchups/${encodeURIComponent(topicKey)}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(await csrfHeader()),
        },
        body: JSON.stringify({ body: trimmed, language: lang }),
      });
      if (res.ok) {
        setData((await res.json()) as PollData);
        setCommentBody("");
      }
    } finally {
      setPosting(false);
    }
  }

  const total = data?.totalVotes ?? 0;

  return (
    <section className="panel matchup-poll-panel">
      <div className="section-head">
        <div>
          <p className="eyebrow">LIVE PREDICTION POLL</p>
          <h2>{question || t.pollQuestion}</h2>
        </div>
        <span className="unit-badge mono">
          {total.toLocaleString()} {lang === "ko" ? "명 참여" : lang === "ja" ? "票" : "votes"}
        </span>
      </div>

      <div className="poll-options-grid">
        {options.map((opt, idx) => {
          const count = data?.counts?.[opt.code] ?? 0;
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          const selected = data?.myChoice === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              className={`poll-option-btn ${selected ? "selected" : ""} ${idx === 1 ? "alt" : ""}`}
              disabled={busy}
              onClick={() => castVote(opt.code)}
            >
              <span
                className="poll-option-bar"
                style={{ width: `${total > 0 ? Math.max(4, pct) : 0}%` }}
                aria-hidden="true"
              />
              <span className="poll-option-content">
                <span className="poll-option-left">
                  {opt.flagCode && <CountryFlag code={opt.flagCode} size="sm" />}
                  <strong>{opt.label}</strong>
                  {selected && <span className="poll-check">✓</span>}
                </span>
                <span className="poll-option-pct mono">
                  {total > 0 ? `${pct}% (${count})` : lang === "ko" ? "투표하기" : "Vote"}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {COMMUNITY_ENABLED && (
        <div className="poll-comments-wrap">
          <form className="poll-comment-form" onSubmit={submitComment}>
            <input
              type="text"
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              maxLength={300}
              placeholder={t.pollCommentPlaceholder}
            />
            <button type="submit" className="btn primary" disabled={posting || !commentBody.trim()}>
              {t.pollSubmitComment}
            </button>
          </form>

          {data && data.comments.length > 0 && (
            <ul className="poll-comment-list">
              {data.comments.map((c) => (
                <li key={c.id} className="poll-comment-item">
                  <span className="poll-comment-author">
                    {c.countryCode && <CountryFlag code={c.countryCode} size="sm" />}
                    <strong>{c.author}</strong>
                  </span>
                  <span className="poll-comment-body">{c.body}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
