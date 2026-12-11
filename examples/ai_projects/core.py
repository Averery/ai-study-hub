from __future__ import annotations

import hashlib
import json
import math
import sqlite3
import time
from collections import Counter
from typing import Callable, Iterable


def sse(text: str, event: str = 'token') -> str:
    return 'event: ' + event + '\n' + ''.join('data: ' + line + '\n' for line in text.split('\n')) + '\n'


def stream_reply(chunks: Iterable[str], max_characters: int = 16000) -> Iterable[str]:
    """Deterministic adapter contract; finally closes cancelled upstream iterators."""
    total = 0
    try:
        for chunk in chunks:
            total += len(chunk)
            if total > max_characters:
                yield sse(json.dumps({'code': 'OUTPUT_LIMIT'}), 'error')
                return
            yield sse(chunk)
        yield sse('{}', 'done')
    finally:
        close = getattr(chunks, 'close', None)
        if close:
            close()


def terms(text: str) -> list[str]:
    import re
    tokens = re.findall(r'[a-z0-9_]+|[\u4e00-\u9fff]', text.lower())
    return tokens


class EvidenceStore:
    """SQLite lexical baseline with tenant/version isolation; not a vector engine."""
    def __init__(self, path: str = ':memory:'):
        self.db = sqlite3.connect(path)
        self.db.execute('CREATE TABLE IF NOT EXISTS chunks(tenant TEXT, doc TEXT, version TEXT, idx INTEGER, body TEXT, PRIMARY KEY(tenant,doc,idx))')

    def ingest(self, tenant: str, doc: str, body: str, size: int = 400) -> str:
        if not tenant or not doc or size < 1:
            raise ValueError('invalid ingestion parameters')
        version = hashlib.sha256(body.encode()).hexdigest()[:16]
        # Replacing a document is atomic: no mixed old/new chunks are visible.
        with self.db:
            self.db.execute('DELETE FROM chunks WHERE tenant=? AND doc=?', (tenant, doc))
            self.db.executemany('INSERT INTO chunks VALUES(?,?,?,?,?)', [(tenant, doc, version, i//size, body[i:i+size]) for i in range(0, len(body), size)])
        return version

    def delete(self, tenant: str, doc: str) -> None:
        with self.db:
            self.db.execute('DELETE FROM chunks WHERE tenant=? AND doc=?', (tenant, doc))

    def search(self, tenant: str, query: str, k: int = 5) -> list[dict]:
        if not 1 <= k <= 50:
            raise ValueError('k outside budget')
        candidates = self.db.execute('SELECT doc,version,idx,body FROM chunks WHERE tenant=?', (tenant,)).fetchall()
        query_terms = set(terms(query))
        results = []
        for doc, version, index, body in candidates:
            bag = Counter(terms(body))
            score = sum(min(bag[t], 3) for t in query_terms) / math.sqrt(max(1, sum(bag.values())))
            if score:
                results.append({'doc':doc,'version':version,'chunk':index,'body':body,'score':score})
        return sorted(results, key=lambda row:(-row['score'], row['doc'], row['chunk']))[:k]

    def close(self) -> None:
        self.db.close()


class ToolExecutor:
    def __init__(self, database: str = ':memory:'):
        self.db = sqlite3.connect(database)
        self.db.execute('CREATE TABLE IF NOT EXISTS receipts(tenant TEXT, operation TEXT, fingerprint TEXT, result TEXT, PRIMARY KEY(tenant,operation))')
        self.handlers: dict[str, Callable] = {}

    def register(self, name: str, handler: Callable) -> None:
        self.handlers[name] = handler

    def execute(self, tenant: str, allowed: set[str], operation: str, name: str, arguments: dict) -> dict:
        if name not in allowed or name not in self.handlers:
            raise PermissionError('tool not allowed')
        if not operation or arguments.get('tenant') != tenant:
            raise PermissionError('tenant/operation required')
        fingerprint = hashlib.sha256(json.dumps([name, arguments], sort_keys=True).encode()).hexdigest()
        with self.db:
            prior = self.db.execute('SELECT fingerprint,result FROM receipts WHERE tenant=? AND operation=?', (tenant, operation)).fetchone()
            if prior:
                if prior[0] != fingerprint:
                    raise ValueError("idempotency key reused with different request")
                return json.loads(prior[1])
            result = self.handlers[name](arguments)
            self.db.execute('INSERT INTO receipts VALUES(?,?,?,?)', (tenant, operation, fingerprint, json.dumps(result)))
        return result

    def close(self) -> None:
        self.db.close()


class DurableWorkflow:
    """Checkpointed deterministic graph, with explicit approval gate and step budget."""
    def __init__(self, path: str = ':memory:'):
        self.db = sqlite3.connect(path)
        self.db.execute('CREATE TABLE IF NOT EXISTS runs(tenant TEXT, run_id TEXT, state TEXT, PRIMARY KEY(tenant,run_id))')

    def save(self, tenant: str, run_id: str, state: dict) -> None:
        with self.db:
            self.db.execute('INSERT OR REPLACE INTO runs VALUES(?,?,?)', (tenant, run_id, json.dumps(state)))

    def advance(self, tenant: str, run_id: str, approved: bool = False) -> dict:
        prior = self.db.execute('SELECT state FROM runs WHERE tenant=? AND run_id=?', (tenant, run_id)).fetchone()
        state = json.loads(prior[0]) if prior else {'stage':'research','steps':0,'approved':False}
        if state['stage'] == 'done':
            return state
        if state['steps'] >= 4:
            raise RuntimeError('step budget')
        stage = state['stage']
        if stage == 'research':
            state.update(stage='review', evidence=['source-1'], steps=state['steps']+1)
        elif stage == 'review':
            state.update(stage='approval', draft='Review evidence before delivery', steps=state['steps']+1)
        elif stage == 'approval' and approved:
            state.update(stage='done', approved=True, steps=state['steps']+1)
        self.save(tenant, run_id, state)
        return state

    def close(self) -> None:
        self.db.close()


class Metrics:
    def __init__(self):
        self.events: list[dict] = []

    def record(self, request_id: str, stage: str, seconds: float, ok: bool, tokens: int = 0) -> None:
        if seconds < 0 or tokens < 0:
            raise ValueError('negative metric')
        self.events.append({'request_id':request_id,'stage':stage,'seconds':seconds,'ok':ok,'tokens':tokens})

    def report(self) -> dict:
        durations = sorted(x['seconds'] for x in self.events)
        return {'count':len(durations),'errors':sum(not x['ok'] for x in self.events),'p95_stage_seconds':durations[max(0, math.ceil(.95*len(durations))-1)] if durations else None,'tokens':sum(x['tokens'] for x in self.events)}
