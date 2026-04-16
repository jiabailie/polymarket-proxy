import { useEffect, useRef, useCallback } from 'react';

type WSMessage = {
  type: string;
  payload: unknown;
};

type WSOptions = {
  onMessage: (msg: WSMessage) => void;
};

export function useWebSocket({ onMessage }: WSOptions) {
  const ws = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);
  const subscriptionsRef = useRef<Set<string>>(new Set());
  onMessageRef.current = onMessage;

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}/ws`);
    ws.current = socket;

    socket.onopen = () => {
      subscriptionsRef.current.forEach((tokenID) => {
        socket.send(JSON.stringify({ action: 'subscribe', token_id: tokenID }));
      });
    };

    socket.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data) as WSMessage;
        onMessageRef.current(data);
      } catch {}
    };

    socket.onerror = (e) => console.error('WS error', e);

    return () => socket.close();
  }, []);

  const subscribe = useCallback((tokenID: string) => {
    subscriptionsRef.current.add(tokenID);
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ action: 'subscribe', token_id: tokenID }));
    }
  }, []);

  const unsubscribe = useCallback((tokenID: string) => {
    subscriptionsRef.current.delete(tokenID);
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ action: 'unsubscribe', token_id: tokenID }));
    }
  }, []);

  return { subscribe, unsubscribe };
}
