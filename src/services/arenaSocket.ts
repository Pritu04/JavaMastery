import { Client } from '@stomp/stompjs';

export type ArenaEventHandler = (payload: Record<string, any>) => void;

export interface ArenaConnection {
  close: () => void;
}

/**
 * Connects to Spring Boot STOMP broker if VITE_WS_URL is configured,
 * or to the built-in WebSocket /ws/arena room server in preview mode.
 */
export function connectArenaSocket(
  competitionId: number,
  token: string | null,
  onEvent: ArenaEventHandler,
  onStatusChange?: (connected: boolean) => void
): ArenaConnection {
  const springWsUrl = ((import.meta.env?.VITE_WS_URL as string | undefined) ?? '').trim();
  const hasValidSpringWsUrl = /^wss?:\/\/[^/\s]+/i.test(springWsUrl);

  if (hasValidSpringWsUrl) {
    const stompClient = new Client({
      brokerURL: springWsUrl,
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 2500,
      onConnect: () => {
        onStatusChange?.(true);
        stompClient.subscribe(`/topic/competitions/${competitionId}`, (msg) => {
          try {
            onEvent(JSON.parse(msg.body));
          } catch {
            // ignore malformed frame
          }
        });
        stompClient.subscribe(`/topic/competitions/${competitionId}/leaderboard`, (msg) => {
          try {
            onEvent({ event: 'LEADERBOARD_UPDATE', leaderboard: JSON.parse(msg.body) });
          } catch {
            // ignore
          }
        });
      },
      onDisconnect: () => onStatusChange?.(false),
      onWebSocketClose: () => onStatusChange?.(false),
    });
    stompClient.activate();
    return {
      close: () => {
        stompClient.deactivate();
      },
    };
  }

  let closedByCaller = false;
  let hasEverOpened = false;
  let failedInitialAttempts = 0;
  let socket: WebSocket | null = null;
  let reconnectTimer: number | null = null;

  const connect = () => {
    if (closedByCaller) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const tokenParam = token ? `&token=${encodeURIComponent(token)}` : '';
    const wsUrl = `${proto}//${window.location.host}/ws/arena?competitionId=${competitionId}${tokenParam}`;

    try {
      socket = new WebSocket(wsUrl);
    } catch {
      onStatusChange?.(false);
      return;
    }

    socket.onopen = () => {
      hasEverOpened = true;
      failedInitialAttempts = 0;
      onStatusChange?.(true);
      if (token) {
        socket?.send(JSON.stringify({ type: 'IDENTIFY', token }));
      }
    };

    socket.onmessage = (evt) => {
      try {
        onEvent(JSON.parse(evt.data));
      } catch {
        // ignore invalid message
      }
    };

    socket.onclose = () => {
      onStatusChange?.(false);
      if (!hasEverOpened) {
        failedInitialAttempts += 1;
      }
      if (!closedByCaller && (hasEverOpened || failedInitialAttempts < 2)) {
        reconnectTimer = window.setTimeout(connect, 2000);
      }
    };
  };

  connect();

  return {
    close: () => {
      closedByCaller = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      socket?.close();
    },
  };
}
