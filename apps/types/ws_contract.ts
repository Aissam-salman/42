/*
 * Contract ws
  client -> server
 * event        |  data          |  resp or dest
 * room:join    | ( room, name ) | ack ( ok, users ) or ( ok: false, error )
 * message:send | ( text )       | ack ( ok )
  server -> client
 * message:new  | ( id, name, text, at ) | room with sender
 * room:user-joined | ( name ) | room without sender
 * room:user-left  | ( name ) | room whitout sender
 * */

 // PLAYLOADS
export interface SuccessJoinState {
  ok: true;
  users: string[];
}

export interface ErrorState {
  ok: false;
  error: string;
}

export type JoinState = SuccessJoinState | ErrorState

export type SendState = { ok: true } | ErrorState

//EVENTS

// server listens
export interface ClientToServerEvents {
  'room:join': ( room: string, name: string, ack: (res: JoinState)=> void) => void
  'message:send': (text: string, ack: (res: SendState) => void) => void
}

// server  emits
export interface ServerToClientEvents {
  'message:new': (id: number, name: string, text: string, at: number) => void
  'room:user-joined': (name: string) => void
  'room:user-left': (name: string) => void
}

export type InterServerEvents = Record<string, never>

export interface SocketData {
  name?: string
  room?: string
}
