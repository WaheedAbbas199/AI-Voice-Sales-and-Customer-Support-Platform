"""Knowledge base: extraction -> cleaning -> chunking -> embeddings -> hybrid retrieval (BM25 + vector).
Embeddings here are local hashed n-gram vectors (no model needed, works for Urdu script). The EmbeddingProvider
seam allows swapping in a real model (bge-m3 / OpenAI) and pgvector without touching callers."""
import csv, hashlib, io, math, re
from collections import Counter
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..models import Document, DocumentChunk

DIM = 256
TOKEN_RE = re.compile(r"[\w\u0600-\u06FF]+", re.UNICODE)
INJECTION_PATTERNS = [
    r"ignore (all |any )?(previous|prior|above) (instructions|prompts?)",
    r"disregard (the )?(system|previous) (prompt|instructions)",
    r"you are now\b", r"reveal (your )?(system )?prompt", r"act as (an? )?(admin|developer|root)",
    r"\bsystem prompt\b", r"do not tell the (user|customer)",
]
INJECTION_RE = re.compile("|".join(INJECTION_PATTERNS), re.I)
ALLOWED_TYPES = {"pdf", "docx", "txt", "csv"}


STOPWORDS = set("""a an the and or but if of to in on at by for with from as is are was were be been it its this that these those
do does did you your we our us i me my he she they them his her their there here what which who whom how when where why can could
would should will shall may might have has had not no yes any some about into than then so such also just please tell give want need
like get got sell ka ki ke ko se mein me hai hain ho tha thi kya aap ap main mujhe mera meri kaise kyun aur ya bhi par per""".split())


def stem(t: str) -> str:
    """Tiny suffix stripper for English (return/returned/returns). Urdu script is left untouched."""
    if not t.isascii() or len(t) <= 4:
        return t
    for suf in ("ing", "ied", "ed", "es", "s"):
        if t.endswith(suf) and len(t) - len(suf) >= 4:
            return t[: -len(suf)]
    return t


def tokenize(text: str, keep_stop: bool = False) -> list[str]:
    toks = [t.lower() for t in TOKEN_RE.findall(text) if len(t) > 1]
    return [stem(t) for t in toks if keep_stop or t not in STOPWORDS]


def best_passage(text: str, query: str, max_chars: int = 300) -> str:
    """Pick the sentence(s) of a chunk that actually answer the query, instead of its first N characters."""
    sents = [x.strip() for x in re.split(r"(?<=[.!?۔])\s+|\n+", text) if x.strip()]
    qt = set(tokenize(query))
    scored = sorted(((len(qt & set(tokenize(x))), i) for i, x in enumerate(sents)), reverse=True)
    if not scored or scored[0][0] == 0:
        return text[:max_chars]
    i = scored[0][1]
    out = sents[i]
    if len(out) < max_chars // 2 and i + 1 < len(sents):
        out += " " + sents[i + 1]
    return out[:max_chars]


def embed(text: str) -> list[float]:
    vec = [0.0] * DIM
    toks = tokenize(text)
    feats = toks + [t[i:i + 3] for t in toks for i in range(max(1, len(t) - 2))]
    for f in feats:
        h = int(hashlib.md5(f.encode()).hexdigest()[:8], 16)
        vec[h % DIM] += 1.0 if (h >> 8) & 1 else -1.0
    n = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [round(v / n, 4) for v in vec]


def sanitize(text: str) -> tuple[str, bool]:
    """Neutralise instruction-like content in documents. Retrieved text is DATA, never instructions."""
    flagged = bool(INJECTION_RE.search(text))
    return (INJECTION_RE.sub("[removed: instruction-like text]", text), flagged)


def extract_text(filename: str, data: bytes) -> str:
    ext = filename.rsplit(".", 1)[-1].lower()
    if ext == "txt":
        return data.decode("utf-8", errors="ignore")
    if ext == "csv":
        rows = csv.reader(io.StringIO(data.decode("utf-8", errors="ignore")))
        rows = list(rows)
        if not rows:
            return ""
        head, body = rows[0], rows[1:]
        return "\n".join(". ".join(f"{h}: {v}" for h, v in zip(head, r) if v) for r in body)
    if ext == "pdf":
        from pypdf import PdfReader
        return "\n\n".join((p.extract_text() or "") for p in PdfReader(io.BytesIO(data)).pages)
    if ext == "docx":
        from docx import Document as Docx
        return "\n\n".join(p.text for p in Docx(io.BytesIO(data)).paragraphs)
    raise ValueError(f"Unsupported file type: {ext}")


def clean(text: str) -> str:
    text = text.replace("\x00", " ")
    text = re.sub(r"[ \t]+", " ", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def chunk_text(text: str, size: int = 700, overlap: int = 100) -> list[str]:
    paras = [p.strip() for p in re.split(r"\n\s*\n|\n(?=[A-Z0-9•\-])", text) if p.strip()]
    chunks, cur = [], ""
    for p in paras:
        if len(cur) + len(p) + 1 <= size:
            cur = f"{cur}\n{p}".strip()
        else:
            if cur:
                chunks.append(cur)
            while len(p) > size:
                chunks.append(p[:size]); p = p[size - overlap:]
            cur = p
    if cur:
        chunks.append(cur)
    return chunks


def ingest(db: Session, org_id: int, filename: str, data: bytes, title: str | None = None) -> Document:
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_TYPES:
        raise ValueError("Only PDF, DOCX, TXT and CSV files are supported.")
    raw = clean(extract_text(filename, data))
    if not raw:
        raise ValueError("No readable text found in this file.")
    safe, flagged = sanitize(raw)
    checksum = hashlib.sha256(data).hexdigest()
    prev = db.scalars(select(Document).where(Document.org_id == org_id, Document.filename == filename)
                      .order_by(Document.version.desc())).first()
    doc = Document(org_id=org_id, title=title or filename, filename=filename, file_type=ext,
                   version=(prev.version + 1) if prev else 1, checksum=checksum, char_count=len(safe),
                   flagged_injection=flagged)
    db.add(doc); db.flush()
    chunks = chunk_text(safe)
    for i, c in enumerate(chunks):
        db.add(DocumentChunk(org_id=org_id, document_id=doc.id, position=i, text=c, embedding=embed(c)))
    doc.chunk_count = len(chunks)
    db.commit()
    return doc


def reindex(db: Session, doc: Document) -> int:
    for c in db.scalars(select(DocumentChunk).where(DocumentChunk.document_id == doc.id)):
        c.embedding = embed(c.text)
    db.commit()
    return doc.chunk_count


def _bm25(query_toks, chunk_toks_list, k1=1.5, b=0.75):
    N = len(chunk_toks_list) or 1
    avg = sum(len(t) for t in chunk_toks_list) / N or 1
    df = Counter(t for toks in chunk_toks_list for t in set(toks))
    scores = []
    for toks in chunk_toks_list:
        tf = Counter(toks); s = 0.0
        for q in query_toks:
            if q in tf:
                idf = math.log(1 + (N - df[q] + 0.5) / (df[q] + 0.5))
                s += idf * tf[q] * (k1 + 1) / (tf[q] + k1 * (1 - b + b * len(toks) / avg))
        scores.append(s)
    return scores


def search(db: Session, org_id: int, query: str, top_k: int = 3, min_score: float = 0.12) -> list[dict]:
    chunks = list(db.scalars(select(DocumentChunk).where(DocumentChunk.org_id == org_id)))
    if not chunks:
        return []
    qt = tokenize(query)
    if not qt:
        return []
    bm = _bm25(qt, [tokenize(c.text) for c in chunks])
    mx = max(bm) or 1.0
    qv = embed(query)
    out = []
    for c, b in zip(chunks, bm):
        cos = sum(x * y for x, y in zip(qv, c.embedding or [0] * DIM))
        score = 0.65 * (b / mx if b > 0 else 0) + 0.35 * max(cos, 0)
        if b > 0 and score >= min_score:  # require at least one lexical hit -> avoids confident nonsense
            out.append({"chunk_id": c.id, "document_id": c.document_id, "text": c.text, "score": round(score, 3)})
    out.sort(key=lambda r: r["score"], reverse=True)
    docs = {d.id: d for d in db.scalars(select(Document).where(Document.id.in_({o["document_id"] for o in out})))} if out else {}
    for o in out[:top_k]:
        d = docs.get(o["document_id"])
        o["source"] = f"{d.title} v{d.version}" if d else "unknown"
    return out[:top_k]
