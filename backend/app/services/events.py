"""In-memory pub/sub for live dashboards (WebSocket). Single process; swap for Redis pub/sub when scaling out."""
import asyncio
from collections import defaultdict


class Hub:
    def __init__(self):
        self.subs: dict[int, set[asyncio.Queue]] = defaultdict(set)

    def subscribe(self, org_id: int) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue(maxsize=200)
        self.subs[org_id].add(q)
        return q

    def unsubscribe(self, org_id: int, q) -> None:
        self.subs[org_id].discard(q)

    def publish(self, org_id: int, event: dict) -> None:
        for q in list(self.subs.get(org_id, ())):
            try:
                q.put_nowait(event)
            except asyncio.QueueFull:
                pass


hub = Hub()
