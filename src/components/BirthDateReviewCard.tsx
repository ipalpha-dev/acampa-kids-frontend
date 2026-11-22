import { useCallback, useEffect, useState } from "react";
import { confirmBirthDate, fetchBirthDateReviews, type BirthDateReviewItem } from "../api/birthDateReview";
import { useI18n } from "../i18n";
import styles from "./BirthDateReviewCard.module.scss";

interface KidName {
  /** the child's IPAlpha person id */
  personId: string;
  name: string;
}

interface BirthDateReviewCardProps {
  /** the family's session (its own responsável role token answers in IPAlpha) */
  token: string;
  kids: KidName[];
}

/** YYYY-MM-DD as the day, month and year a parent reads */
function shown(date: string): string {
  const parts = date.split("-");
  if (parts.length !== 3) return date;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

interface QuestionProps {
  item: BirthDateReviewItem;
  name: string;
  busy: boolean;
  failed: boolean;
  onAnswer: (birthDate: string) => void;
}

/** One child: the date the church holds, the other date it has seen, or another one the family types. */
function Question({ item, name, busy, failed, onAnswer }: QuestionProps) {
  const { tx } = useI18n();
  const [another, setAnother] = useState(false);
  const [typed, setTyped] = useState("");
  const dates = [item.birthDate, item.otherDate].filter((date, index, all): date is string => date !== null && all.indexOf(date) === index);
  const title = tx("Qual é a data de nascimento de {name}?", { name });
  return (
    <section className={`detail-section ${styles.step}`} aria-label={title}>
      <h2 className="detail-h2">{title}</h2>
      <div className={`detail-card ${styles.card}`}>
        <div className={styles.dates}>
          {dates.map((date) => (
            <button key={date} type="button" className={`button button--secondary ${styles.date}`} disabled={busy} onClick={() => onAnswer(date)}>
              {shown(date)}
            </button>
          ))}
          <button type="button" className="button button--secondary" disabled={busy} aria-expanded={another} onClick={() => setAnother(!another)}>
            {tx("Outra data")}
          </button>
        </div>
        <div className={`${styles.reveal} ${another ? styles.revealOpen : ""}`} aria-hidden={another ? undefined : true} inert={!another}>
          <div className={`${styles.other} ${styles.revealInner}`}>
            <label className={styles.otherField}>
              <span className="cat-hint">{tx("Data de nascimento")}</span>
              <input className="cat-input" type="date" value={typed} max={today()} disabled={busy} onChange={(e) => setTyped(e.target.value)} />
            </label>
            <button type="button" className="button button--primary" disabled={busy || typed === ""} onClick={() => onAnswer(typed)}>
              {busy ? tx("Confirmando…") : tx("Confirmar")}
            </button>
          </div>
        </div>
        <div className={`${styles.reveal} ${failed ? styles.revealOpen : ""}`} role="alert">
          <p className={`message message--error ${styles.revealInner}`}>{failed ? tx("Não foi possível confirmar agora. Tente de novo.") : ""}</p>
        </div>
      </div>
    </section>
  );
}

/**
 * The church has seen two birth dates for a child and asks the family which one is right. One question per child, shown
 * until a responsável answers; the answer goes to IPAlpha with the family's own session and the question goes away.
 */
export default function BirthDateReviewCard({ token, kids }: BirthDateReviewCardProps) {
  const [items, setItems] = useState<BirthDateReviewItem[]>([]);
  const [busyKid, setBusyKid] = useState<string | null>(null);
  const [failedKid, setFailedKid] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const fresh = await fetchBirthDateReviews(token);
      setItems(fresh);
    } catch {
      // nothing to ask right now — the questions simply stay away
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function answer(kidId: string, birthDate: string) {
    if (busyKid !== null) return;
    setBusyKid(kidId);
    setFailedKid(null);
    try {
      await confirmBirthDate(token, kidId, birthDate);
      setItems((current) => current.filter((item) => item.kidId !== kidId));
    } catch {
      setFailedKid(kidId);
    } finally {
      setBusyKid(null);
    }
  }

  const named = items.filter((item) => kids.some((kid) => kid.personId === item.kidId));
  return (
    <>
      {named.map((item) => {
        const name = kids.find((kid) => kid.personId === item.kidId)!.name;
        return <Question key={item.kidId} item={item} name={name} busy={busyKid === item.kidId} failed={failedKid === item.kidId} onAnswer={(birthDate) => void answer(item.kidId, birthDate)} />;
      })}
    </>
  );
}
