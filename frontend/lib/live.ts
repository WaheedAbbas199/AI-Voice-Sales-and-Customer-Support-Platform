"use client";
import { useEffect, useRef } from "react";
import { wsUrl } from "./api";

/** Subscribes to the organization's live call events. Reconnects with backoff; callers should also poll as a fallback. */
export function useLiveEvents(onEvent: (e: any) => void, enabled = true) {
  const cb = useRef(onEvent); cb.current = onEvent;
  useEffect(() => {
    if (!enabled) return;
    let ws: WebSocket | null = null; let stop = false; let delay = 1000; let timer: any;
    const open = () => {
      ws = new WebSocket(wsUrl());
      ws.onmessage = (m) => { try { cb.current(JSON.parse(m.data)); } catch {} };
      ws.onopen = () => { delay = 1000; };
      ws.onclose = () => { if (!stop) { timer = setTimeout(open, delay); delay = Math.min(delay * 2, 15000); } };
    };
    open();
    return () => { stop = true; clearTimeout(timer); ws?.close(); };
  }, [enabled]);
}
